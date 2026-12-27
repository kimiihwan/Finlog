const express = require('express');
const { CARD_TYPES, MAX_CARDS } = require('../lib/constants');
const { getValidLedgerIds } = require('../lib/db');
const { HttpError, withDb } = require('../lib/http');
const { syncCardNameInInbox, clearCardReferencesInInbox } = require('../lib/inboxDb');

const router = express.Router();
const HEX_COLOR_RE = /^#[0-9a-fA-F]{6}$/;
const LAST4_RE = /^\d{4}$/;

function normalizeCardName(name) {
  return String(name || '').replace(/\s+/g, '').toLowerCase();
}

function validateCardName(raw, cards, excludeId = null) {
  const clean = raw !== undefined && raw !== null ? String(raw).trim() : '';
  if (!clean || clean.length > 30) {
    throw new HttpError(400, '카드 이름을 1~30자로 입력해주세요.');
  }
  const normalized = normalizeCardName(clean);
  if (cards.some((c) => c.id !== excludeId && normalizeCardName(c.name) === normalized)) {
    throw new HttpError(400, '이미 같은 이름의 카드가 존재합니다.');
  }
  return clean;
}

function validateIssuer(raw) {
  if (raw === undefined || raw === null) return '';
  const clean = String(raw).trim();
  if (clean.length > 20) {
    throw new HttpError(400, '카드사 이름은 20자 이내로 입력해주세요.');
  }
  return clean;
}

function validateCardType(raw) {
  if (raw === undefined || raw === null || String(raw).trim() === '') {
    return 'credit';
  }
  const clean = String(raw).trim();
  if (!CARD_TYPES.includes(clean)) {
    throw new HttpError(400, '카드 유형은 신용카드 또는 체크카드여야 합니다.');
  }
  return clean;
}

function validateColor(raw, fallback = '#4f46e5') {
  if (raw === undefined || raw === null || String(raw).trim() === '') {
    return fallback;
  }
  const clean = String(raw).trim();
  if (!HEX_COLOR_RE.test(clean)) {
    throw new HttpError(400, '유효한 색상 코드(#RRGGBB)를 입력해주세요.');
  }
  return clean.toLowerCase();
}

function validateOwnerLedgerId(raw, db) {
  if (raw === undefined || raw === null || String(raw).trim() === '') {
    return '';
  }
  const clean = String(raw).trim().toLowerCase();
  const validIds = getValidLedgerIds(db);
  if (!validIds.includes(clean)) {
    throw new HttpError(400, '유효한 소유 가계부를 선택해주세요.');
  }
  return clean;
}

function validateMonthlyTarget(raw) {
  if (raw === undefined || raw === null || raw === '') return 0;
  const num = Number(raw);
  if (!Number.isFinite(num) || num < 0) {
    throw new HttpError(400, '월 목표 금액은 0 이상의 숫자여야 합니다.');
  }
  return Math.round(num);
}

function validateLast4(raw) {
  if (raw === undefined || raw === null || String(raw).trim() === '') {
    return '';
  }
  const clean = String(raw).trim();
  if (!LAST4_RE.test(clean)) {
    throw new HttpError(400, '카드 끝 4자리는 숫자 4자리로 입력해주세요.');
  }
  return clean;
}

function validateMemo(raw) {
  if (raw === undefined || raw === null) return '';
  const clean = String(raw).trim();
  if (clean.length > 100) {
    throw new HttpError(400, '메모는 100자 이내로 입력해주세요.');
  }
  return clean;
}

// List Cards (shared)
router.get(
  '/',
  withDb(
    ({ db }) => ({
      cards: Array.isArray(db.cards) ? db.cards : []
    }),
    { mutate: false }
  )
);

// Create Card (shared)
router.post(
  '/',
  withDb(
    ({ req, db }) => {
      if (!Array.isArray(db.cards)) db.cards = [];
      if (db.cards.length >= MAX_CARDS) {
        throw new HttpError(400, `카드는 최대 ${MAX_CARDS}개까지 등록할 수 있습니다.`);
      }
      const body = req.body || {};
      const newCard = {
        id: 'card-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6),
        name: validateCardName(body.name, db.cards),
        issuer: validateIssuer(body.issuer),
        cardType: validateCardType(body.cardType),
        color: validateColor(body.color, '#4f46e5'),
        ownerLedgerId: validateOwnerLedgerId(body.ownerLedgerId, db),
        monthlyTarget: validateMonthlyTarget(body.monthlyTarget),
        last4: validateLast4(body.last4),
        memo: validateMemo(body.memo),
        createdAt: new Date().toISOString()
      };
      db.cards.push(newCard);
      return { card: newCard };
    },
    { status: 201 }
  )
);

// Update Card (shared; syncs cardName snapshot across all profiles on rename)
router.put(
  '/:id',
  withDb(({ req, db }) => {
    const { id } = req.params;
    if (!Array.isArray(db.cards)) db.cards = [];
    const idx = db.cards.findIndex((c) => c.id === id);
    if (idx === -1) {
      throw new HttpError(404, '카드를 찾을 수 없습니다.');
    }
    const prev = db.cards[idx];
    const body = req.body || {};

    const nextName =
      body.name !== undefined ? validateCardName(body.name, db.cards, id) : prev.name;
    const updated = {
      ...prev,
      name: nextName,
      issuer: body.issuer !== undefined ? validateIssuer(body.issuer) : (prev.issuer || ''),
      cardType: body.cardType !== undefined ? validateCardType(body.cardType) : (prev.cardType || 'credit'),
      color: body.color !== undefined ? validateColor(body.color, prev.color || '#4f46e5') : (prev.color || '#4f46e5'),
      ownerLedgerId:
        body.ownerLedgerId !== undefined
          ? validateOwnerLedgerId(body.ownerLedgerId, db)
          : (prev.ownerLedgerId || ''),
      monthlyTarget:
        body.monthlyTarget !== undefined
          ? validateMonthlyTarget(body.monthlyTarget)
          : Math.max(0, Math.round(Number(prev.monthlyTarget) || 0)),
      last4: body.last4 !== undefined ? validateLast4(body.last4) : (prev.last4 || ''),
      memo: body.memo !== undefined ? validateMemo(body.memo) : (prev.memo || '')
    };

    db.cards[idx] = updated;

    let syncedExpenseCount = 0;
    if (nextName !== prev.name) {
      Object.keys(db.profiles || {}).forEach((u) => {
        const profile = db.profiles[u];
        if (!profile || !Array.isArray(profile.expenses)) return;
        profile.expenses = profile.expenses.map((e) => {
          if (e.cardId === id && e.cardName !== nextName) {
            syncedExpenseCount += 1;
            return { ...e, cardName: nextName };
          }
          return e;
        });
      });
      syncCardNameInInbox(id, nextName);
    }

    return { card: updated, syncedExpenseCount };
  })
);

// Delete Card (shared; clears cardId while preserving cardName snapshot across all profiles)
router.delete(
  '/:id',
  withDb(({ req, db }) => {
    const { id } = req.params;
    if (!Array.isArray(db.cards)) db.cards = [];
    const idx = db.cards.findIndex((c) => c.id === id);
    if (idx === -1) {
      throw new HttpError(404, '카드를 찾을 수 없습니다.');
    }
    const [removed] = db.cards.splice(idx, 1);

    let preservedExpenseCount = 0;
    Object.keys(db.profiles || {}).forEach((u) => {
      const profile = db.profiles[u];
      if (!profile || !Array.isArray(profile.expenses)) return;
      profile.expenses = profile.expenses.map((e) => {
        if (e.cardId === id) {
          preservedExpenseCount += 1;
          return {
            ...e,
            cardId: '',
            cardName: e.cardName || removed.name || ''
          };
        }
        return e;
      });
    });

    clearCardReferencesInInbox(id);

    return { deletedId: id, preservedExpenseCount };
  })
);

module.exports = router;
