const express = require('express');
const {
  DEFAULT_LEDGER_IDS,
  CUSTOM_LEDGER_TYPES,
  LEDGER_TYPE_DEFAULTS,
  VALID_ICON_KEYS,
  MAX_CUSTOM_LEDGERS
} = require('../lib/constants');
const { HttpError, withDb } = require('../lib/http');
const { reassignPendingLedgerOnDelete } = require('../lib/inboxDb');

const router = express.Router();
const HEX_COLOR_RE = /^#[0-9a-fA-F]{6}$/;

function normalizeLedgerName(name) {
  return String(name || '').replace(/\s+/g, '').toLowerCase();
}

function validateDescription(rawDesc) {
  const cleanDesc = rawDesc !== undefined && rawDesc !== null ? String(rawDesc).trim() : '';
  if (cleanDesc.length > 40) {
    throw new HttpError(400, '설명은 40자 이내로 입력해주세요.');
  }
  return cleanDesc;
}

function resolveIconKey(rawIcon, fallbackIcon) {
  const clean = rawIcon !== undefined && rawIcon !== null ? String(rawIcon).trim() : '';
  return VALID_ICON_KEYS.includes(clean) ? clean : fallbackIcon;
}

function resolveColor(rawColor, fallbackColor) {
  const clean = rawColor !== undefined && rawColor !== null ? String(rawColor).trim() : '';
  return HEX_COLOR_RE.test(clean) ? clean.toLowerCase() : fallbackColor;
}

// Create Custom Ledger
router.post(
  '/',
  withDb(
    ({ req, db }) => {
      const { name, description, type, iconKey, color } = req.body || {};

      const cleanName = name !== undefined && name !== null ? String(name).trim() : '';
      if (!cleanName || cleanName.length > 20) {
        throw new HttpError(400, '가계부 이름을 1~20자로 입력해주세요.');
      }

      const normalized = normalizeLedgerName(cleanName);
      if ((db.ledgers || []).some((l) => normalizeLedgerName(l.name) === normalized)) {
        throw new HttpError(400, '이미 같은 이름의 가계부가 존재합니다.');
      }

      const customCount = (db.ledgers || []).filter(
        (l) => !l.isDefault && !DEFAULT_LEDGER_IDS.includes(l.id)
      ).length;
      if (customCount >= MAX_CUSTOM_LEDGERS) {
        throw new HttpError(400, '커스텀 가계부는 최대 30개까지 만들 수 있습니다.');
      }

      const cleanDesc = validateDescription(description);
      const cleanType =
        type !== undefined && type !== null && String(type).trim() !== ''
          ? String(type).trim()
          : 'purpose';
      if (!CUSTOM_LEDGER_TYPES.includes(cleanType)) {
        throw new HttpError(400, '유효하지 않은 가계부 유형입니다.');
      }

      const typeDefaults = LEDGER_TYPE_DEFAULTS[cleanType] || LEDGER_TYPE_DEFAULTS.purpose;
      const cleanIconKey = resolveIconKey(iconKey, typeDefaults.iconKey);
      const cleanColor = resolveColor(color, typeDefaults.color);

      const newLedger = {
        id: ('ledger-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6)).toLowerCase(),
        name: cleanName,
        description: cleanDesc,
        type: cleanType,
        iconKey: cleanIconKey,
        color: cleanColor,
        isDefault: false,
        createdAt: new Date().toISOString()
      };

      if (!Array.isArray(db.ledgers)) db.ledgers = [];
      db.ledgers.push(newLedger);
      if (!db.profiles || typeof db.profiles !== 'object') db.profiles = {};
      db.profiles[newLedger.id] = { assets: [], expenses: [], incomes: [], budgets: {} };

      return { ledger: newLedger };
    },
    { status: 201 }
  )
);

// Update Ledger (Default: description/iconKey/color only; Custom: all editable fields)
router.put(
  '/:id',
  withDb(({ req, db }) => {
    const id = String(req.params.id || '').trim().toLowerCase();
    const { name, description, type, iconKey, color } = req.body || {};

    const ledger = (db.ledgers || []).find((l) => l.id === id);
    if (!ledger) {
      throw new HttpError(404, '가계부를 찾을 수 없습니다.');
    }

    const isDefault = Boolean(ledger.isDefault || DEFAULT_LEDGER_IDS.includes(id));

    if (isDefault) {
      if (name !== undefined && String(name).trim() !== ledger.name) {
        throw new HttpError(400, '기본 가계부의 이름은 변경할 수 없습니다.');
      }
      if (type !== undefined && String(type).trim() !== ledger.type) {
        throw new HttpError(400, '기본 가계부의 유형은 변경할 수 없습니다.');
      }

      const typeDefaults = LEDGER_TYPE_DEFAULTS[ledger.type] || LEDGER_TYPE_DEFAULTS.user;
      if (description !== undefined) {
        ledger.description = validateDescription(description);
      }
      if (iconKey !== undefined) {
        ledger.iconKey = resolveIconKey(iconKey, ledger.iconKey || typeDefaults.iconKey);
      }
      if (color !== undefined) {
        ledger.color = resolveColor(color, ledger.color || typeDefaults.color);
      }
      return { ledger };
    }

    if (name !== undefined) {
      const cleanName = name !== null ? String(name).trim() : '';
      if (!cleanName || cleanName.length > 20) {
        throw new HttpError(400, '가계부 이름을 1~20자로 입력해주세요.');
      }
      const normalized = normalizeLedgerName(cleanName);
      if ((db.ledgers || []).some((l) => l.id !== id && normalizeLedgerName(l.name) === normalized)) {
        throw new HttpError(400, '이미 같은 이름의 가계부가 존재합니다.');
      }
      ledger.name = cleanName;
    }

    if (description !== undefined) {
      ledger.description = validateDescription(description);
    }

    if (type !== undefined) {
      const cleanType = String(type || '').trim();
      if (!CUSTOM_LEDGER_TYPES.includes(cleanType)) {
        throw new HttpError(400, '유효하지 않은 가계부 유형입니다.');
      }
      ledger.type = cleanType;
    }

    const typeDefaults = LEDGER_TYPE_DEFAULTS[ledger.type] || LEDGER_TYPE_DEFAULTS.purpose;
    if (iconKey !== undefined) {
      ledger.iconKey = resolveIconKey(iconKey, ledger.iconKey || typeDefaults.iconKey);
    }
    if (color !== undefined) {
      ledger.color = resolveColor(color, ledger.color || typeDefaults.color);
    }

    return { ledger };
  })
);

// Delete Custom Ledger
router.delete(
  '/:id',
  withDb(({ req, db, viewerKey }) => {
    const id = String(req.params.id || '').trim().toLowerCase();
    const ledger = (db.ledgers || []).find((l) => l.id === id);
    if (!ledger) {
      throw new HttpError(404, '가계부를 찾을 수 없습니다.');
    }

    if (ledger.isDefault || DEFAULT_LEDGER_IDS.includes(id)) {
      throw new HttpError(400, '기본 가계부(희환, 우담, 공통)는 삭제할 수 없습니다.');
    }

    db.ledgers = db.ledgers.filter((l) => l.id !== id);
    if (db.profiles && db.profiles[id]) {
      delete db.profiles[id];
    }
    if (Array.isArray(db.cards)) {
      db.cards = db.cards.map((c) =>
        c && c.ownerLedgerId === id ? { ...c, ownerLedgerId: '' } : c
      );
    }
    reassignPendingLedgerOnDelete(id, 'heehwan');

    return {
      deletedId: id,
      fallbackUser: viewerKey === id ? 'heehwan' : viewerKey
    };
  })
);

module.exports = router;
