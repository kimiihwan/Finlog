const fs = require('fs');
const path = require('path');
const {
  VALID_USERS,
  DEFAULT_LEDGER_IDS,
  DEFAULT_LEDGERS,
  CUSTOM_LEDGER_TYPES,
  LEDGER_TYPE_DEFAULTS,
  VALID_ICON_KEYS,
  DEFAULT_CATEGORIES,
  DEFAULT_CATEGORY_META
} = require('./constants');
const { getSeedData } = require('./seed');
const { getInboxPendingCount } = require('./inboxDb');

const INITIAL_DB_PATH = path.join(__dirname, '..', 'data', 'db.json');
const DATA_DIR = process.env.DATA_DIR ? path.resolve(process.env.DATA_DIR) : path.join(__dirname, '..', 'data');
const DB_PATH = path.join(DATA_DIR, 'db.json');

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

  const allProfileIds = new Set([
    ...VALID_USERS,
    ...data.ledgers.map((l) => l.id),
    ...Object.keys(data.profiles)
  ]);

  allProfileIds.forEach((u) => {
    if (!data.profiles[u] || typeof data.profiles[u] !== 'object') {
      data.profiles[u] = { assets: [], expenses: [], budgets: {} };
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

function buildClientState(db, userKey) {
  const validIds = getValidLedgerIds(db);
  const u = validIds.includes(userKey) ? userKey : 'heehwan';
  const profile = db.profiles[u] || { assets: [], expenses: [], budgets: {} };
  const allProfiles = {};
  const profileCounts = {};

  validIds.forEach((key) => {
    const p = db.profiles[key];
    const assets = p?.assets || [];
    const expenses = p?.expenses || [];
    allProfiles[key] = {
      assets,
      expenses,
      budgets: p?.budgets || {}
    };
    profileCounts[key] = {
      expenses: expenses.length,
      assets: assets.length
    };
  });

  return {
    user: u,
    ledgers: db.ledgers || [],
    categories: db.categories,
    categoryMeta: db.categoryMeta,
    assets: profile.assets,
    expenses: profile.expenses,
    budgets: profile.budgets || {},
    allProfiles,
    profileCounts,
    inboxPendingCount: getInboxPendingCount()
  };
}

module.exports = {
  DB_PATH,
  ensureDb,
  readDb,
  writeDb,
  getValidLedgerIds,
  ensureCategoryPair,
  cleanBudgetsMap,
  buildClientState
};
