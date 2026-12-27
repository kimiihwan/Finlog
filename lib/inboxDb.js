const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { resolveEntryType } = require('./constants');

const DATA_DIR = process.env.DATA_DIR
  ? path.resolve(process.env.DATA_DIR)
  : path.join(__dirname, '..', 'data');
const INBOX_PATH = path.join(DATA_DIR, 'inbox.json');

const MAX_DEDUPE_KEYS = 20000;
const MAX_SYNC_LOGS = 50;
const DEFAULT_PASSWORD = '0000';
const DEFAULT_SENDER_EMAIL = 'finlog.banksalad@gmail.com';

let cachedInboxDb = null;
let cachedMtimeMs = 0;

function createInitialInboxDb() {
  return {
    version: 1,
    settings: {
      importToken: crypto.randomBytes(32).toString('hex'),
      tokenCreatedAt: new Date().toISOString(),
      defaultPassword: DEFAULT_PASSWORD,
      senderEmail: DEFAULT_SENDER_EMAIL
    },
    items: [],
    seenDedupeKeys: [],
    paymentMethodLedgerMap: {},
    paymentMethodCardMap: {},
    syncLogs: []
  };
}

function ensureInboxDb() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(INBOX_PATH)) {
    fs.writeFileSync(INBOX_PATH, JSON.stringify(createInitialInboxDb(), null, 2), 'utf8');
  }
}

function migrateInboxDb(data) {
  let migrated = false;
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    return createInitialInboxDb();
  }

  if (data.version !== 1) {
    data.version = 1;
    migrated = true;
  }

  if (!data.settings || typeof data.settings !== 'object' || Array.isArray(data.settings)) {
    data.settings = {};
    migrated = true;
  }
  if (!data.settings.importToken || typeof data.settings.importToken !== 'string') {
    data.settings.importToken = crypto.randomBytes(32).toString('hex');
    migrated = true;
  }
  if (!data.settings.tokenCreatedAt || typeof data.settings.tokenCreatedAt !== 'string') {
    data.settings.tokenCreatedAt = new Date().toISOString();
    migrated = true;
  }
  if (typeof data.settings.defaultPassword !== 'string') {
    data.settings.defaultPassword = DEFAULT_PASSWORD;
    migrated = true;
  }
  if (!data.settings.senderEmail || typeof data.settings.senderEmail !== 'string') {
    data.settings.senderEmail = DEFAULT_SENDER_EMAIL;
    migrated = true;
  }

  if (!Array.isArray(data.items)) {
    data.items = [];
    migrated = true;
  }

  if (!Array.isArray(data.seenDedupeKeys)) {
    data.seenDedupeKeys = [];
    migrated = true;
  } else if (data.seenDedupeKeys.length > MAX_DEDUPE_KEYS) {
    data.seenDedupeKeys = data.seenDedupeKeys.slice(-MAX_DEDUPE_KEYS);
    migrated = true;
  }

  if (
    !data.paymentMethodLedgerMap ||
    typeof data.paymentMethodLedgerMap !== 'object' ||
    Array.isArray(data.paymentMethodLedgerMap)
  ) {
    data.paymentMethodLedgerMap = {};
    migrated = true;
  }

  if (
    !data.paymentMethodCardMap ||
    typeof data.paymentMethodCardMap !== 'object' ||
    Array.isArray(data.paymentMethodCardMap)
  ) {
    data.paymentMethodCardMap = {};
    migrated = true;
  }

  if (!Array.isArray(data.syncLogs)) {
    data.syncLogs = [];
    migrated = true;
  } else if (data.syncLogs.length > MAX_SYNC_LOGS) {
    data.syncLogs = data.syncLogs.slice(0, MAX_SYNC_LOGS);
    migrated = true;
  }

  return migrated;
}

function readInboxDb() {
  ensureInboxDb();
  const stat = fs.statSync(INBOX_PATH);
  if (cachedInboxDb && stat.mtimeMs === cachedMtimeMs) {
    return cachedInboxDb;
  }
  let parsed;
  try {
    parsed = JSON.parse(fs.readFileSync(INBOX_PATH, 'utf8'));
  } catch {
    parsed = createInitialInboxDb();
    writeInboxDb(parsed);
    return cachedInboxDb;
  }
  const result = migrateInboxDb(parsed);
  if (result && typeof result === 'object') {
    cachedInboxDb = result;
    writeInboxDb(result);
  } else {
    cachedInboxDb = parsed;
    if (result === true) {
      writeInboxDb(parsed);
    } else {
      cachedMtimeMs = stat.mtimeMs;
    }
  }
  return cachedInboxDb;
}

function writeInboxDb(data) {
  ensureInboxDb();
  if (Array.isArray(data.seenDedupeKeys) && data.seenDedupeKeys.length > MAX_DEDUPE_KEYS) {
    data.seenDedupeKeys = data.seenDedupeKeys.slice(-MAX_DEDUPE_KEYS);
  }
  if (Array.isArray(data.syncLogs) && data.syncLogs.length > MAX_SYNC_LOGS) {
    data.syncLogs = data.syncLogs.slice(0, MAX_SYNC_LOGS);
  }

  const serialized = JSON.stringify(data, null, 2);
  const tmpPath = `${INBOX_PATH}.tmp-${process.pid}`;
  try {
    fs.writeFileSync(tmpPath, serialized, 'utf8');
    fs.renameSync(tmpPath, INBOX_PATH);
  } catch {
    try {
      fs.unlinkSync(tmpPath);
    } catch {}
    fs.writeFileSync(INBOX_PATH, serialized, 'utf8');
  }
  cachedInboxDb = data;
  try {
    cachedMtimeMs = fs.statSync(INBOX_PATH).mtimeMs;
  } catch {
    cachedMtimeMs = 0;
  }
}

function normalizeTitleForCompare(title) {
  return String(title || '').replace(/\s+/g, '').toLowerCase();
}

function buildExpenseLookupIndex(mainDb) {
  const index = new Map();
  const profiles = mainDb && mainDb.profiles ? Object.values(mainDb.profiles) : [];
  profiles.forEach((profile) => {
    const expenses = Array.isArray(profile?.expenses) ? profile.expenses : [];
    expenses.forEach((exp) => {
      const dateStr = String(exp.datetime || '').slice(0, 10);
      const amountNum = Math.round(Number(exp.amount) || 0);
      const normTitle = normalizeTitleForCompare(exp.title);
      if (!dateStr || !normTitle) return;
      const key = `${dateStr}|${amountNum}`;
      if (!index.has(key)) {
        index.set(key, []);
      }
      index.get(key).push(normTitle);
    });
  });
  return index;
}

function isPossibleDuplicateInIndex(item, lookupIndex) {
  if (!item || item.status !== 'pending') return false;
  const dateStr = String(item.datetime || item.rawDate || '').slice(0, 10);
  const amountNum = Math.round(Number(item.amount) || 0);
  const normTitle = normalizeTitleForCompare(item.title || item.rawTitle);
  if (!dateStr || !normTitle) return false;
  const candidates = lookupIndex.get(`${dateStr}|${amountNum}`);
  if (!candidates || !candidates.length) return false;
  return candidates.some(
    (expNorm) =>
      expNorm === normTitle || expNorm.includes(normTitle) || normTitle.includes(expNorm)
  );
}

function buildInboxClientState(inboxDb, mainDb) {
  const lookupIndex = buildExpenseLookupIndex(mainDb);
  const counts = {
    pending: 0,
    confirmed: 0,
    excluded: 0,
    total: 0
  };

  const rawItems = Array.isArray(inboxDb?.items) ? inboxDb.items : [];
  const items = rawItems.map((item) => {
    const status =
      item.status === 'confirmed' || item.status === 'excluded' ? item.status : 'pending';
    counts[status] += 1;
    counts.total += 1;
    const entryType =
      item.entryType === 'transfer' || item.entryType === 'expense'
        ? item.entryType
        : String(item.rawType || '').trim() === '이체'
          ? 'transfer'
          : resolveEntryType(item);
    return {
      ...item,
      entryType,
      expensePaymentMethod: item.expensePaymentMethod || '',
      cardId: item.cardId || '',
      cardName: item.cardName || '',
      possibleDuplicateInDb: isPossibleDuplicateInIndex(item, lookupIndex)
    };
  });

  return {
    settings: inboxDb.settings,
    items,
    counts,
    syncLogs: Array.isArray(inboxDb.syncLogs) ? inboxDb.syncLogs : []
  };
}

function getInboxPendingCount() {
  try {
    const inboxDb = readInboxDb();
    const items = Array.isArray(inboxDb.items) ? inboxDb.items : [];
    let count = 0;
    for (let i = 0; i < items.length; i += 1) {
      if (items[i] && items[i].status === 'pending') {
        count += 1;
      }
    }
    return count;
  } catch {
    return 0;
  }
}

function reassignPendingLedgerOnDelete(deletedLedgerId, fallbackId = 'heehwan') {
  const targetId = String(deletedLedgerId || '').trim().toLowerCase();
  const nextId = String(fallbackId || 'heehwan').trim().toLowerCase() || 'heehwan';
  if (!targetId) return false;

  const inboxDb = readInboxDb();
  let changed = false;

  (inboxDb.items || []).forEach((item) => {
    if (item && item.status === 'pending' && item.targetLedgerId === targetId) {
      item.targetLedgerId = nextId;
      item.linkedAssetId = '';
      changed = true;
    }
  });

  if (inboxDb.paymentMethodLedgerMap && typeof inboxDb.paymentMethodLedgerMap === 'object') {
    Object.keys(inboxDb.paymentMethodLedgerMap).forEach((pm) => {
      if (inboxDb.paymentMethodLedgerMap[pm] === targetId) {
        delete inboxDb.paymentMethodLedgerMap[pm];
        changed = true;
      }
    });
  }

  if (changed) {
    writeInboxDb(inboxDb);
  }
  return changed;
}

function syncCardNameInInbox(cardId, newName) {
  const targetId = String(cardId || '').trim();
  const cleanName = String(newName || '').trim();
  if (!targetId || !cleanName) return false;

  const inboxDb = readInboxDb();
  let changed = false;

  (inboxDb.items || []).forEach((item) => {
    if (item && item.status === 'pending' && item.cardId === targetId && item.cardName !== cleanName) {
      item.cardName = cleanName;
      changed = true;
    }
  });

  if (changed) {
    writeInboxDb(inboxDb);
  }
  return changed;
}

function clearCardReferencesInInbox(cardId) {
  const targetId = String(cardId || '').trim();
  if (!targetId) return false;

  const inboxDb = readInboxDb();
  let changed = false;

  (inboxDb.items || []).forEach((item) => {
    if (item && item.status === 'pending' && item.cardId === targetId) {
      item.cardId = '';
      changed = true;
    }
  });

  if (inboxDb.paymentMethodCardMap && typeof inboxDb.paymentMethodCardMap === 'object') {
    Object.keys(inboxDb.paymentMethodCardMap).forEach((pm) => {
      const entry = inboxDb.paymentMethodCardMap[pm];
      if (entry && typeof entry === 'object' && entry.cardId === targetId) {
        entry.cardId = '';
        changed = true;
      }
    });
  }

  if (changed) {
    writeInboxDb(inboxDb);
  }
  return changed;
}

module.exports = {
  DATA_DIR,
  INBOX_PATH,
  MAX_DEDUPE_KEYS,
  MAX_SYNC_LOGS,
  ensureInboxDb,
  migrateInboxDb,
  readInboxDb,
  writeInboxDb,
  buildInboxClientState,
  getInboxPendingCount,
  reassignPendingLedgerOnDelete,
  syncCardNameInInbox,
  clearCardReferencesInInbox
};
