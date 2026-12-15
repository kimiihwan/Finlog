const express = require('express');
const { getSampleProfileData } = require('../lib/seed');
const { readDb, buildClientState, ensureCategoryPair, cleanBudgetsMap } = require('../lib/db');
const { HttpError, getUserKey, withDb } = require('../lib/http');

const router = express.Router();

// Get state for active user
router.get('/state', (req, res) => {
  try {
    const db = readDb();
    const userKey = getUserKey(req, db);
    res.json(buildClientState(db, userKey));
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
      db.profiles[userKey] = { assets: [], expenses: [], budgets: {} };
    } else {
      const sample = getSampleProfileData();
      sample.expenses.forEach((e) => ensureCategoryPair(db, e.category1, e.category2));
      db.profiles[userKey] = { ...sample, budgets: db.profiles[userKey]?.budgets || {} };
    }
  })
);

// Import JSON Backup (scoped to active user, merges categories & budgets if present)
router.post(
  '/import',
  withDb(({ req, db, userKey }) => {
    const { categories, categoryMeta, budgets, assets, expenses } = req.body;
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
    const cleanBudgets = budgets && typeof budgets === 'object'
      ? cleanBudgetsMap(budgets)
      : { ...(db.profiles[userKey]?.budgets || {}) };
    db.profiles[userKey] = { assets, expenses, budgets: cleanBudgets };
  })
);

module.exports = router;
