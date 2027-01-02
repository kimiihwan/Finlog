const fs = require('fs');
const path = require('path');
const {
  VALID_USERS,
  ALL_LEDGERS_KEY,
  DEFAULT_LEDGER_IDS,
  DEFAULT_LEDGERS,
  CUSTOM_LEDGER_TYPES,
  LEDGER_TYPE_DEFAULTS,
  VALID_ICON_KEYS,
  CARD_TYPES,
  TRANSFER_CATEGORIES,
  DEFAULT_CATEGORIES,
  DEFAULT_CATEGORY_META,
  resolveEntryType
} = require('./constants');
const { getSeedData } = require('./seed');
const { getInboxPendingCount } = require('./inboxDb');

const INITIAL_DB_PATH = path.join(__dirname, '..', 'data', 'db.json');
const DATA_DIR = process.env.DATA_DIR ? path.resolve(process.env.DATA_DIR) : path.join(__dirname, '..', 'data');
const DB_PATH = path.join(DATA_DIR, 'db.json');

const INVESTMENT_ASSET_TYPES = ['주식/ETF', '연금저축'];

function lastDayOfMonth(year, month) {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

function isValidYearMonth(str) {
  if (typeof str !== 'string') return false;
  const match = /^(\d{4})-(\d{2})$/.exec(str.trim());
  if (!match) return false;
  const month = Number(match[2]);
  return month >= 1 && month <= 12;
}

function isValidDateString(str) {
  if (typeof str !== 'string') return false;
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(str.trim());
  if (!match) return false;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (month < 1 || month > 12) return false;
  return day >= 1 && day <= lastDayOfMonth(year, month);
}

function getPrevMonthFirstDay(dateLikeStr) {
  if (typeof dateLikeStr !== 'string') return '';
  const match = /^(\d{4})-(\d{2})/.exec(dateLikeStr.trim());
  if (!match) return '';
  const year = Number(match[1]);
  const month = Number(match[2]);
  if (!Number.isInteger(year) || year < 1900 || month < 1 || month > 12) return '';
  const prevYear = month === 1 ? year - 1 : year;
  const prevMonth = month === 1 ? 12 : month - 1;
  return `${String(prevYear).padStart(4, '0')}-${String(prevMonth).padStart(2, '0')}-01`;
}

function isSavingExpenseEntry(exp) {
  return Boolean(exp) && resolveEntryType(exp) === 'transfer' && String(exp.category1 || '').trim() === '저축';
}

function normalizeProfileAssets(profile, db = null) {
  if (!profile || typeof profile !== 'object') return false;
  let migrated = false;

  if (!Array.isArray(profile.assets)) {
    profile.assets = [];
    migrated = true;
  }
  if (!Array.isArray(profile.expenses)) {
    profile.expenses = [];
    migrated = true;
  }

  const now16 = new Date().toISOString().slice(0, 16);
  const cleanedAssets = [];
  const seenAssetIds = new Set();

  profile.assets.forEach((raw) => {
    if (!raw || typeof raw !== 'object') {
      migrated = true;
      return;
    }

    const id = String(raw.id || '').trim();
    if (!id || seenAssetIds.has(id)) {
      migrated = true;
      return;
    }
    seenAssetIds.add(id);

    const name = typeof raw.name === 'string' && raw.name.trim() ? raw.name.trim() : '계좌';
    const type = typeof raw.type === 'string' && raw.type.trim() ? raw.type.trim() : '예금/비상금';

    const rawMonthlyTarget = Number(raw.monthlyTarget);
    const monthlyTarget = Number.isFinite(rawMonthlyTarget) ? Math.max(0, Math.round(rawMonthlyTarget)) : 0;

    const rawTargetAmount = Number(raw.targetAmount);
    const targetAmount = Number.isFinite(rawTargetAmount) ? Math.max(0, Math.round(rawTargetAmount)) : 0;

    const rawFirstDeposit = typeof raw.firstDepositDate === 'string' ? raw.firstDepositDate.trim() : '';
    let firstDepositDate = isValidDateString(rawFirstDeposit) ? rawFirstDeposit : '';

    const rawMaturity = typeof raw.maturityDate === 'string' ? raw.maturityDate.trim() : '';
    const maturityDate = isValidDateString(rawMaturity) ? rawMaturity : '';

    const isInvestment =
      typeof raw.isInvestment === 'boolean'
        ? raw.isInvestment
        : INVESTMENT_ASSET_TYPES.includes(type);

    const monthlyReturns = {};
    let returnsChanged = false;
    if (raw.monthlyReturns && typeof raw.monthlyReturns === 'object' && !Array.isArray(raw.monthlyReturns)) {
      Object.entries(raw.monthlyReturns).forEach(([ym, val]) => {
        const cleanYm = String(ym).trim();
        if (
          !isValidYearMonth(cleanYm) ||
          val === '' ||
          val === null ||
          val === undefined ||
          typeof val === 'boolean'
        ) {
          returnsChanged = true;
          return;
        }
        const num = Number(val);
        if (!Number.isFinite(num)) {
          returnsChanged = true;
          return;
        }
        const rounded = Math.round(num);
        const normalizedVal = rounded === 0 ? 0 : rounded;
        monthlyReturns[cleanYm] = normalizedVal;
        if (cleanYm !== ym || val !== normalizedVal || Object.is(val, -0)) {
          returnsChanged = true;
        }
      });
    } else {
      returnsChanged = true;
    }

    const memo = typeof raw.memo === 'string' ? raw.memo.trim() : '';
    const rawCreatedAt = typeof raw.createdAt === 'string' ? raw.createdAt.trim() : '';
    const createdAt = rawCreatedAt ? rawCreatedAt.slice(0, 16) : now16;

    const hasInitialProp = Object.prototype.hasOwnProperty.call(raw, 'initialAmount');
    const legacyInitNum = hasInitialProp ? Number(raw.initialAmount) : 0;
    if (hasInitialProp) {
      migrated = true;
    }

    if (Number.isFinite(legacyInitNum) && legacyInitNum > 0) {
      let earliestSavingDate = '';
      profile.expenses.forEach((e) => {
        if (!e || e.linkedAssetId !== id || e.isLegacyInitial || !isSavingExpenseEntry(e)) return;
        const dtStr = typeof e.datetime === 'string' ? e.datetime.trim().slice(0, 10) : '';
        if (!isValidDateString(dtStr)) return;
        if (!earliestSavingDate || dtStr < earliestSavingDate) {
          earliestSavingDate = dtStr;
        }
      });

      const prevMonthFirstDay =
        getPrevMonthFirstDay(earliestSavingDate) ||
        getPrevMonthFirstDay(createdAt) ||
        '2025-01-01';

      const initExpId = 'exp-init-' + id;
      const alreadyHasInit = profile.expenses.some((e) => e && e.id === initExpId);
      if (!alreadyHasInit) {
        profile.expenses.push({
          id: initExpId,
          title: `${name} 초기 잔액`,
          category1: '저축',
          category2: type,
          entryType: 'transfer',
          paymentMethod: 'transfer',
          amount: Math.round(legacyInitNum),
          datetime: `${prevMonthFirstDay}T00:00`,
          linkedAssetId: id,
          isLegacyInitial: true,
          memo: '기존 보유액 이관'
        });
        migrated = true;
      }

      if (!firstDepositDate) {
        firstDepositDate = prevMonthFirstDay;
        migrated = true;
      }

      if (db && typeof db === 'object') {
        ensureCategoryPair(db, '저축', type);
      }
    }

    if (
      returnsChanged ||
      raw.id !== id ||
      raw.name !== name ||
      raw.type !== type ||
      raw.monthlyTarget !== monthlyTarget ||
      raw.targetAmount !== targetAmount ||
      raw.firstDepositDate !== firstDepositDate ||
      raw.maturityDate !== maturityDate ||
      raw.isInvestment !== isInvestment ||
      raw.memo !== memo ||
      raw.createdAt !== createdAt
    ) {
      migrated = true;
    }

    const normalized = {
      id,
      name,
      type,
      monthlyTarget,
      targetAmount,
      firstDepositDate,
      maturityDate,
      isInvestment,
      monthlyReturns,
      memo,
      createdAt
    };
    delete normalized.initialAmount;
    cleanedAssets.push(normalized);
  });

  if (cleanedAssets.length !== profile.assets.length) {
    migrated = true;
  }
  profile.assets = cleanedAssets;
  return migrated;
}

let cachedDb = null;
let cachedMtimeMs = 0;

function ensureDb() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(DB_PATH)) {
    if (DB_PATH !== INITIAL_DB_PATH && fs.existsSync(INITIAL_DB_PATH)) {
      fs.copyFileSync(INITIAL_DB_PATH, DB_PATH);
    } else {
      fs.writeFileSync(DB_PATH, JSON.stringify(getSeedData(), null, 2), 'utf8');
    }
  }
}

function migrateDb(data) {
  let migrated = false;

  if (!data.categories) {
    data.categories = structuredClone(DEFAULT_CATEGORIES);
    migrated = true;
  }
  if (Array.isArray(data.categories['교통']) && !data.categories['교통'].includes('자전거/바이크')) {
    data.categories['교통'].push('자전거/바이크');
    migrated = true;
  }
  if (!data.categoryMeta) {
    data.categoryMeta = {};
    migrated = true;
  }

  // One-time UI Design Theme v2 upgrade: resolve duplicate icons & harmonize semantic colors
  if (!data.uiThemeVersion || data.uiThemeVersion < 2) {
    Object.keys(data.categories).forEach((catName) => {
      if (catName !== '기타' && DEFAULT_CATEGORY_META[catName]) {
        data.categoryMeta[catName] = { ...DEFAULT_CATEGORY_META[catName] };
      }
    });
    data.uiThemeVersion = 2;
    migrated = true;
  }

  Object.keys(data.categories).forEach((catName) => {
    if (!data.categoryMeta[catName]) {
      data.categoryMeta[catName] = DEFAULT_CATEGORY_META[catName]
        ? { ...DEFAULT_CATEGORY_META[catName] }
        : { iconKey: 'tag', color: '#0d9488' };
      migrated = true;
    }
  });

  if (data.devRequests !== undefined) {
    delete data.devRequests;
    migrated = true;
  }

  // Migrate legacy single-profile db.json into multi-user profiles (woodam, heehwan, shared)
  if (!data.profiles || typeof data.profiles !== 'object') {
    const legacyAssets = Array.isArray(data.assets) ? data.assets : [];
    const legacyExpenses = Array.isArray(data.expenses) ? data.expenses : [];
    data.profiles = {
      woodam: { assets: [], expenses: [] },
      heehwan: { assets: legacyAssets, expenses: legacyExpenses },
      shared: { assets: [], expenses: [] }
    };
    delete data.assets;
    delete data.expenses;
    migrated = true;
  }

  const now = new Date().toISOString();
  if (!Array.isArray(data.ledgers)) {
    data.ledgers = DEFAULT_LEDGERS.map((ledger) => ({ ...ledger, createdAt: now }));
    migrated = true;
  }

  const cleanedLedgers = [];
  const seenIds = new Set();
  data.ledgers.forEach((entry) => {
    if (!entry || typeof entry !== 'object') {
      migrated = true;
      return;
    }
    const normalizedId = String(entry.id || '').trim().toLowerCase();
    if (!normalizedId || seenIds.has(normalizedId)) {
      migrated = true;
      return;
    }
    if (entry.id !== normalizedId) {
      migrated = true;
    }
    seenIds.add(normalizedId);
    cleanedLedgers.push({ ...entry, id: normalizedId });
  });
  if (cleanedLedgers.length !== data.ledgers.length) {
    migrated = true;
  }
  data.ledgers = cleanedLedgers;

  const missingDefaults = [];
  DEFAULT_LEDGERS.forEach((def) => {
    if (!data.ledgers.some((l) => l.id === def.id)) {
      missingDefaults.push({ ...def, createdAt: now });
      migrated = true;
    }
  });
  if (missingDefaults.length > 0) {
    data.ledgers = [...missingDefaults, ...data.ledgers];
  }

  const defaultMap = new Map(DEFAULT_LEDGERS.map((def) => [def.id, def]));
  data.ledgers = data.ledgers.map((ledger) => {
    const def = defaultMap.get(ledger.id);
    const next = { ...ledger };
    if (def) {
      if (next.isDefault !== true) {
        next.isDefault = true;
        migrated = true;
      }
      if (next.name !== def.name) {
        next.name = def.name;
        migrated = true;
      }
      if (next.type !== def.type) {
        next.type = def.type;
        migrated = true;
      }
      if (typeof next.description !== 'string') {
        next.description = def.description;
        migrated = true;
      }
      if (!VALID_ICON_KEYS.includes(next.iconKey)) {
        next.iconKey = def.iconKey;
        migrated = true;
      }
      if (!/^#[0-9a-fA-F]{6}$/.test(String(next.color || ''))) {
        next.color = def.color;
        migrated = true;
      }
      if (!next.createdAt || typeof next.createdAt !== 'string') {
        next.createdAt = now;
        migrated = true;
      }
    } else {
      if (next.isDefault !== false) {
        next.isDefault = false;
        migrated = true;
      }
      if (!CUSTOM_LEDGER_TYPES.includes(next.type)) {
        next.type = 'purpose';
        migrated = true;
      }
      const typeDefaults = LEDGER_TYPE_DEFAULTS[next.type] || LEDGER_TYPE_DEFAULTS.purpose;
      const trimmedName = typeof next.name === 'string' ? next.name.trim() : '';
      if (!trimmedName) {
        next.name = '가계부';
        migrated = true;
      } else if (next.name !== trimmedName) {
        next.name = trimmedName;
        migrated = true;
      }
      if (typeof next.description !== 'string') {
        next.description = '';
        migrated = true;
      }
      if (!VALID_ICON_KEYS.includes(next.iconKey)) {
        next.iconKey = typeDefaults.iconKey;
        migrated = true;
      }
      if (!/^#[0-9a-fA-F]{6}$/.test(String(next.color || ''))) {
        next.color = typeDefaults.color;
        migrated = true;
      }
      if (!next.createdAt || typeof next.createdAt !== 'string') {
        next.createdAt = now;
        migrated = true;
      }
    }
    return {
      id: next.id,
      name: next.name,
      description: next.description,
      type: next.type,
      iconKey: next.iconKey,
      color: next.color,
      isDefault: next.isDefault,
      createdAt: next.createdAt
    };
  });

  const validLedgerIdSet = new Set(data.ledgers.map((l) => l.id));
  if (!Array.isArray(data.cards)) {
    data.cards = [];
    migrated = true;
  } else {
    const cleanedCards = [];
    const seenCardIds = new Set();
    data.cards.forEach((entry) => {
      if (!entry || typeof entry !== 'object') {
        migrated = true;
        return;
      }
      const id = String(entry.id || '').trim();
      if (!id || seenCardIds.has(id)) {
        migrated = true;
        return;
      }
      seenCardIds.add(id);
      const name = typeof entry.name === 'string' && entry.name.trim() ? entry.name.trim() : '카드';
      const issuer = typeof entry.issuer === 'string' ? entry.issuer.trim() : '';
      const cardType = CARD_TYPES.includes(entry.cardType) ? entry.cardType : 'credit';
      const color = /^#[0-9a-fA-F]{6}$/.test(String(entry.color || ''))
        ? String(entry.color).toLowerCase()
        : '#4f46e5';
      const rawOwner = typeof entry.ownerLedgerId === 'string' ? entry.ownerLedgerId.trim().toLowerCase() : '';
      const ownerLedgerId = rawOwner && validLedgerIdSet.has(rawOwner) ? rawOwner : '';
      const monthlyTarget = Math.max(0, Math.round(Number(entry.monthlyTarget) || 0));
      const rawLast4 = typeof entry.last4 === 'string' ? entry.last4.trim() : '';
      const last4 = /^\d{4}$/.test(rawLast4) ? rawLast4 : '';
      const memo = typeof entry.memo === 'string' ? entry.memo.trim() : '';
      const createdAt = typeof entry.createdAt === 'string' && entry.createdAt ? entry.createdAt : now;

      if (
        entry.id !== id ||
        entry.name !== name ||
        entry.issuer !== issuer ||
        entry.cardType !== cardType ||
        entry.color !== color ||
        entry.ownerLedgerId !== ownerLedgerId ||
        entry.monthlyTarget !== monthlyTarget ||
        entry.last4 !== last4 ||
        entry.memo !== memo ||
        entry.createdAt !== createdAt
      ) {
        migrated = true;
      }

      cleanedCards.push({
        id,
        name,
        issuer,
        cardType,
        color,
        ownerLedgerId,
        monthlyTarget,
        last4,
        memo,
        createdAt
      });
    });
    if (cleanedCards.length !== data.cards.length) {
      migrated = true;
    }
    data.cards = cleanedCards;
  }

  const allProfileIds = new Set([
    ...VALID_USERS,
    ...data.ledgers.map((l) => l.id),
    ...Object.keys(data.profiles)
  ]);

  allProfileIds.forEach((u) => {
    if (!data.profiles[u] || typeof data.profiles[u] !== 'object') {
      data.profiles[u] = { assets: [], expenses: [], incomes: [], budgets: {} };
      migrated = true;
    }
    if (!Array.isArray(data.profiles[u].assets)) {
      data.profiles[u].assets = [];
      migrated = true;
    }
    if (!Array.isArray(data.profiles[u].expenses)) {
      data.profiles[u].expenses = [];
      migrated = true;
    }
    if (normalizeProfileAssets(data.profiles[u], data)) {
      migrated = true;
    }
    if (!Array.isArray(data.profiles[u].incomes)) {
      data.profiles[u].incomes = [];
      migrated = true;
    }
    if (!data.profiles[u].budgets || typeof data.profiles[u].budgets !== 'object') {
      data.profiles[u].budgets = {};
      migrated = true;
    }
    // Clean up any legacy auto-synced mirror entries or alsoShared flags
    const beforeLen = data.profiles[u].expenses.length;
    if (u === 'shared') {
      data.profiles[u].expenses = data.profiles[u].expenses.filter((e) => !e.sharedOriginId);
      if (data.profiles[u].expenses.length !== beforeLen) {
        migrated = true;
      }
    } else {
      data.profiles[u].expenses.forEach((e) => {
        if (e.alsoShared !== undefined) {
          delete e.alsoShared;
          migrated = true;
        }
      });
    }
  });

  return migrated;
}

function readDb() {
  ensureDb();
  const stat = fs.statSync(DB_PATH);
  if (cachedDb && stat.mtimeMs === cachedMtimeMs) {
    return cachedDb;
  }
  const data = JSON.parse(fs.readFileSync(DB_PATH, 'utf8'));
  const migrated = migrateDb(data);
  cachedDb = data;
  if (migrated) {
    writeDb(data);
  } else {
    cachedMtimeMs = stat.mtimeMs;
  }
  return cachedDb;
}

function writeDb(data) {
  ensureDb();
  const serialized = JSON.stringify(data, null, 2);
  const tmpPath = `${DB_PATH}.tmp-${process.pid}`;
  try {
    fs.writeFileSync(tmpPath, serialized, 'utf8');
    fs.renameSync(tmpPath, DB_PATH);
  } catch {
    try { fs.unlinkSync(tmpPath); } catch {}
    fs.writeFileSync(DB_PATH, serialized, 'utf8');
  }
  cachedDb = data;
  try {
    cachedMtimeMs = fs.statSync(DB_PATH).mtimeMs;
  } catch {
    cachedMtimeMs = 0;
  }
}

function ensureCategoryPair(db, c1, c2) {
  if (!db.categories[c1]) db.categories[c1] = [];
  if (c2 && !db.categories[c1].includes(c2)) db.categories[c1].push(c2);
  if (!db.categoryMeta) db.categoryMeta = {};
  if (!db.categoryMeta[c1]) {
    db.categoryMeta[c1] = DEFAULT_CATEGORY_META[c1]
      ? { ...DEFAULT_CATEGORY_META[c1] }
      : { iconKey: 'tag', color: '#0d9488' };
  }
}

function cleanBudgetsMap(rawBudgets) {
  const cleanBudgets = {};
  if (rawBudgets && typeof rawBudgets === 'object') {
    Object.entries(rawBudgets).forEach(([cat1, amt]) => {
      const n = Math.max(0, Math.round(Number(amt) || 0));
      if (n > 0) {
        cleanBudgets[String(cat1).trim()] = n;
      }
    });
  }
  return cleanBudgets;
}

function getValidLedgerIds(db) {
  return Array.isArray(db?.ledgers) && db.ledgers.length
    ? db.ledgers.map((l) => l.id)
    : [...DEFAULT_LEDGER_IDS];
}

function normalizeExpenseForClient(exp) {
  if (!exp || typeof exp !== 'object') return exp;
  return {
    ...exp,
    entryType: resolveEntryType(exp)
  };
}

function buildClientState(db, userKey) {
  const validIds = getValidLedgerIds(db);
  const isAll = userKey === ALL_LEDGERS_KEY;
  const allProfiles = {};
  const profileCounts = {};

  validIds.forEach((key) => {
    const p = db.profiles[key];
    const assets = p?.assets || [];
    const expenses = (p?.expenses || []).map(normalizeExpenseForClient);
    const incomes = Array.isArray(p?.incomes) ? p.incomes : [];
    allProfiles[key] = {
      assets,
      expenses,
      incomes,
      budgets: p?.budgets || {}
    };
    profileCounts[key] = {
      expenses: expenses.length,
      assets: assets.length,
      incomes: incomes.length
    };
  });

  let resolvedUser;
  let assets;
  let expenses;
  let incomes;
  let budgets;

  if (isAll) {
    resolvedUser = ALL_LEDGERS_KEY;
    assets = [];
    expenses = [];
    incomes = [];
    budgets = {};
    validIds.forEach((key) => {
      const ap = allProfiles[key];
      ap.assets.forEach((a) => {
        assets.push(a && typeof a === 'object' ? { ...a, _ownerKey: key } : a);
      });
      ap.expenses.forEach((e) => {
        expenses.push(e && typeof e === 'object' ? { ...e, _ownerKey: key } : e);
      });
      ap.incomes.forEach((inc) => {
        incomes.push(inc && typeof inc === 'object' ? { ...inc, _ownerKey: key } : inc);
      });
      if (ap.budgets && typeof ap.budgets === 'object') {
        Object.entries(ap.budgets).forEach(([cat1, amt]) => {
          const n = Math.max(0, Math.round(Number(amt) || 0));
          if (n > 0) {
            const cleanCat = String(cat1).trim();
            budgets[cleanCat] = (budgets[cleanCat] || 0) + n;
          }
        });
      }
    });
  } else {
    const u = validIds.includes(userKey) ? userKey : 'heehwan';
    const profile = db.profiles[u] || { assets: [], expenses: [], incomes: [], budgets: {} };
    resolvedUser = u;
    assets = profile.assets;
    expenses = (profile.expenses || []).map(normalizeExpenseForClient);
    incomes = Array.isArray(profile.incomes) ? profile.incomes : [];
    budgets = profile.budgets || {};
  }

  const baseCategoryMeta = db.categoryMeta && typeof db.categoryMeta === 'object' ? db.categoryMeta : {};
  const categoryMeta = baseCategoryMeta['이체']
    ? baseCategoryMeta
    : {
        ...baseCategoryMeta,
        '이체': { ...DEFAULT_CATEGORY_META['이체'] }
      };

  return {
    user: resolvedUser,
    ledgers: db.ledgers || [],
    cards: Array.isArray(db.cards) ? db.cards : [],
    categories: db.categories,
    categoryMeta,
    transferCategories: [...TRANSFER_CATEGORIES],
    assets,
    expenses,
    incomes,
    budgets,
    allProfiles,
    profileCounts,
    inboxPendingCount: getInboxPendingCount()
  };
}

module.exports = {
  DB_PATH,
  INVESTMENT_ASSET_TYPES,
  lastDayOfMonth,
  isValidYearMonth,
  isValidDateString,
  normalizeProfileAssets,
  ensureDb,
  readDb,
  writeDb,
  getValidLedgerIds,
  ensureCategoryPair,
  cleanBudgetsMap,
  buildClientState
};
