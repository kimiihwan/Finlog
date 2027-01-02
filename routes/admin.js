const express = require('express');
const { ALL_LEDGERS_KEY, CARD_TYPES, MAX_CARDS } = require('../lib/constants');
const { getSampleProfileData } = require('../lib/seed');
const { readDb, buildClientState, ensureCategoryPair, cleanBudgetsMap, getValidLedgerIds, normalizeProfileAssets } = require('../lib/db');
const { HttpError, getRawUserParam, getUserKey, withDb } = require('../lib/http');

const router = express.Router();

// Get state for active user
router.get('/state', (req, res) => {
  try {
    const db = readDb();
    const rawUser = getRawUserParam(req);
    const userKey = getUserKey(req, db);
    res.json(buildClientState(db, rawUser === ALL_LEDGERS_KEY ? ALL_LEDGERS_KEY : userKey));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Reset to Sample Data or Empty Data (scoped to active user)
router.post(
  '/reset',
  withDb(({ req, db, userKey }) => {
    const { mode } = req.body;
    if (mode === 'empty') {
      db.profiles[userKey] = { assets: [], expenses: [], incomes: [], budgets: {} };
    } else {
      const sample = getSampleProfileData();
      sample.expenses.forEach((e) => ensureCategoryPair(db, e.category1, e.category2));
      db.profiles[userKey] = {
        ...sample,
        incomes: Array.isArray(sample.incomes) ? sample.incomes : [],
        budgets: db.profiles[userKey]?.budgets || {}
      };
    }
  })
);

// Import JSON Backup (scoped to active user, merges categories & budgets if present)
router.post(
  '/import',
  withDb(({ req, db, userKey }) => {
    const { categories, categoryMeta, budgets, assets, expenses, incomes, cards } = req.body;
    if (!Array.isArray(assets) || !Array.isArray(expenses)) {
      throw new HttpError(400, '유효하지 않은 백업 파일 형식입니다.');
    }
    if (categories && typeof categories === 'object') {
      Object.entries(categories).forEach(([c1, subs]) => {
        if (!db.categories[c1]) db.categories[c1] = [];
        if (Array.isArray(subs)) {
          subs.forEach((s) => ensureCategoryPair(db, c1, s));
        }
      });
    }
    if (categoryMeta && typeof categoryMeta === 'object') {
      db.categoryMeta = { ...db.categoryMeta, ...categoryMeta };
    }
    if (Array.isArray(cards)) {
      if (!Array.isArray(db.cards)) db.cards = [];
      const validLedgerIds = new Set(getValidLedgerIds(db));
      const seenIds = new Set(db.cards.map((c) => c.id));
      const seenNames = new Set(
        db.cards.map((c) => String(c.name || '').replace(/\s+/g, '').toLowerCase())
      );
      const nowIso = new Date().toISOString();
      cards.forEach((entry) => {
        if (db.cards.length >= MAX_CARDS) return;
        if (!entry || typeof entry !== 'object') return;
        const cleanName = typeof entry.name === 'string' ? entry.name.trim() : '';
        if (!cleanName) return;
        const normName = cleanName.replace(/\s+/g, '').toLowerCase();
        const rawId = typeof entry.id === 'string' ? entry.id.trim() : '';
        if ((rawId && seenIds.has(rawId)) || seenNames.has(normName)) return;
        const newId =
          rawId || 'card-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6);
        const rawOwner =
          typeof entry.ownerLedgerId === 'string' ? entry.ownerLedgerId.trim().toLowerCase() : '';
        const rawLast4 = typeof entry.last4 === 'string' ? entry.last4.trim() : '';
        const mergedCard = {
          id: newId,
          name: cleanName.slice(0, 30),
          issuer: typeof entry.issuer === 'string' ? entry.issuer.trim().slice(0, 20) : '',
          cardType: CARD_TYPES.includes(entry.cardType) ? entry.cardType : 'credit',
          color: /^#[0-9a-fA-F]{6}$/.test(String(entry.color || ''))
            ? String(entry.color).toLowerCase()
            : '#4f46e5',
          ownerLedgerId: rawOwner && validLedgerIds.has(rawOwner) ? rawOwner : '',
          monthlyTarget: Math.max(0, Math.round(Number(entry.monthlyTarget) || 0)),
          last4: /^\d{4}$/.test(rawLast4) ? rawLast4 : '',
          memo: typeof entry.memo === 'string' ? entry.memo.trim().slice(0, 100) : '',
          createdAt:
            typeof entry.createdAt === 'string' && entry.createdAt ? entry.createdAt : nowIso
        };
        db.cards.push(mergedCard);
        seenIds.add(newId);
        seenNames.add(normName);
      });
    }
    const cleanBudgets = budgets && typeof budgets === 'object'
      ? cleanBudgetsMap(budgets)
      : { ...(db.profiles[userKey]?.budgets || {}) };
    const nextIncomes = Array.isArray(incomes)
      ? incomes
      : (Array.isArray(db.profiles[userKey]?.incomes) ? db.profiles[userKey].incomes : []);
    db.profiles[userKey] = { assets, expenses, incomes: nextIncomes, budgets: cleanBudgets };
    normalizeProfileAssets(db.profiles[userKey], db);
  })
);

module.exports = router;
