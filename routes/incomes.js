const express = require('express');
const { HttpError, withDb } = require('../lib/http');

const router = express.Router();
const YM_RE = /^\d{4}-\d{2}$/;
const ISO_DATETIME_RE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2})?$/;

function validateTitle(raw) {
  const clean = raw !== undefined && raw !== null ? String(raw).trim() : '';
  if (!clean || clean.length > 50) {
    throw new HttpError(400, '수입명을 1~50자로 입력해주세요.');
  }
  return clean;
}

function validateCategory(raw) {
  if (raw === undefined || raw === null || String(raw).trim() === '') {
    return '기타수입';
  }
  const clean = String(raw).trim();
  if (clean.length > 20) {
    throw new HttpError(400, '수입 분류는 20자 이내로 입력해주세요.');
  }
  return clean;
}

function validateAmount(raw) {
  const num = Math.round(Number(raw));
  if (!Number.isFinite(num) || num <= 0) {
    throw new HttpError(400, '금액은 0보다 큰 숫자로 입력해주세요.');
  }
  return num;
}

function validateDatetime(raw) {
  const clean = raw !== undefined && raw !== null ? String(raw).trim() : '';
  if (!ISO_DATETIME_RE.test(clean)) {
    throw new HttpError(400, '수입 일시 형식이 올바르지 않습니다. (YYYY-MM-DDTHH:mm)');
  }
  return clean.slice(0, 16);
}

function validateMemo(raw) {
  if (raw === undefined || raw === null) return '';
  const clean = String(raw).trim();
  if (clean.length > 200) {
    throw new HttpError(400, '메모는 200자 이내로 입력해주세요.');
  }
  return clean;
}

// Get Incomes (scoped to active user, optional ?ym=YYYY-MM)
router.get(
  '/',
  withDb(
    ({ req, profile }) => {
      const incomes = Array.isArray(profile.incomes) ? profile.incomes : [];
      const ym = req.query?.ym !== undefined ? String(req.query.ym).trim() : '';
      if (ym) {
        if (!YM_RE.test(ym)) {
          throw new HttpError(400, '유효한 연월(YYYY-MM)을 지정해주세요.');
        }
        return {
          incomes: incomes.filter((inc) => (inc.datetime || '').slice(0, 7) === ym)
        };
      }
      return { incomes };
    },
    { mutate: false }
  )
);

// Add Income (scoped to active user)
router.post(
  '/',
  withDb(
    ({ req, profile }) => {
      const { title, category, amount, datetime, memo } = req.body || {};
      if (title === undefined || amount === undefined || datetime === undefined) {
        throw new HttpError(400, '필수 항목(수입명, 금액, 수입 일시)을 입력해주세요.');
      }
      const newIncome = {
        id: 'inc-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6),
        title: validateTitle(title),
        category: validateCategory(category),
        amount: validateAmount(amount),
        datetime: validateDatetime(datetime),
        memo: validateMemo(memo)
      };
      if (!Array.isArray(profile.incomes)) {
        profile.incomes = [];
      }
      profile.incomes.push(newIncome);
      return { income: newIncome };
    },
    { status: 201 }
  )
);

// Update Income (scoped to active user)
router.put(
  '/:id',
  withDb(({ req, profile }) => {
    const { id } = req.params;
    const incomes = Array.isArray(profile.incomes) ? profile.incomes : [];
    const idx = incomes.findIndex((inc) => inc.id === id);
    if (idx === -1) {
      throw new HttpError(404, '수입 내역을 찾을 수 없습니다.');
    }
    const prev = incomes[idx];
    const body = req.body || {};

    const updated = {
      ...prev,
      title: body.title !== undefined ? validateTitle(body.title) : prev.title,
      category: body.category !== undefined ? validateCategory(body.category) : prev.category,
      amount: body.amount !== undefined ? validateAmount(body.amount) : prev.amount,
      datetime: body.datetime !== undefined ? validateDatetime(body.datetime) : prev.datetime,
      memo: body.memo !== undefined ? validateMemo(body.memo) : (prev.memo || '')
    };

    profile.incomes[idx] = updated;
    return { income: updated };
  })
);

// Delete Incomes by Month (YYYY-MM, scoped to active user)
router.delete(
  '/month/:ym',
  withDb(({ req, profile }) => {
    const { ym } = req.params;
    if (!ym || !YM_RE.test(ym)) {
      throw new HttpError(400, '유효한 연월(YYYY-MM)을 지정해주세요.');
    }
    const incomes = Array.isArray(profile.incomes) ? profile.incomes : [];
    const beforeCount = incomes.length;
    profile.incomes = incomes.filter((inc) => (inc.datetime || '').slice(0, 7) !== ym);
    return { deletedCount: beforeCount - profile.incomes.length };
  })
);

// Delete Single Income (scoped to active user)
router.delete(
  '/:id',
  withDb(({ req, profile }) => {
    const { id } = req.params;
    const incomes = Array.isArray(profile.incomes) ? profile.incomes : [];
    const idx = incomes.findIndex((inc) => inc.id === id);
    if (idx === -1) {
      throw new HttpError(404, '수입 내역을 찾을 수 없습니다.');
    }
    profile.incomes.splice(idx, 1);
    return { deletedId: id };
  })
);

module.exports = router;
