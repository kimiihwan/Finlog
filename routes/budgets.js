const express = require('express');
const { cleanBudgetsMap } = require('../lib/db');
const { HttpError, withDb } = require('../lib/http');

const router = express.Router();

// Update Monthly Category Target Budgets (scoped to active user)
router.put(
  '/',
  withDb(({ req, profile }) => {
    const { budgets } = req.body;
    if (!budgets || typeof budgets !== 'object') {
      throw new HttpError(400, '유효한 목표 지출 설정 데이터가 필요합니다.');
    }
    profile.budgets = cleanBudgetsMap(budgets);
    return { budgets: profile.budgets };
  })
);

module.exports = router;
