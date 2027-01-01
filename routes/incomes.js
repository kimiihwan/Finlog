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

// Add Income (scoped to active user; optional replaceExpenseId / replaceTransferId atomically converts expense/legacy transfer or paired transfer -> income)
router.post(
  '/',
  withDb(
    ({ req, db, profile }) => {
      const { title, category, amount, datetime, memo, replaceExpenseId, replaceTransferId } = req.body || {};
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

      let replacedExpenseId = '';
      if (replaceExpenseId !== undefined && replaceExpenseId !== null && String(replaceExpenseId).trim() !== '') {
        const cleanExpId = String(replaceExpenseId).trim();
        if (!Array.isArray(profile.expenses)) {
          throw new HttpError(404, '전환할 기존 지출/이체 내역을 찾을 수 없습니다.');
        }
        const targetIdx = profile.expenses.findIndex((e) => e && e.id === cleanExpId);
        if (targetIdx === -1) {
          throw new HttpError(404, '전환할 기존 지출/이체 내역을 찾을 수 없습니다.');
        }
        const target = profile.expenses[targetIdx];
        if (target.transferId) {
          throw new HttpError(400, '이미 가계부 간 이체로 연결된 내역입니다. 이체 수정 화면을 이용해주세요.');
        }
        if (target.installmentGroupId) {
          profile.expenses = profile.expenses.filter((e) => e.installmentGroupId !== target.installmentGroupId);
        } else {
          profile.expenses.splice(targetIdx, 1);
        }
        replacedExpenseId = cleanExpId;
      }

      let replacedTransferId = '';
      if (replaceTransferId !== undefined && replaceTransferId !== null && String(replaceTransferId).trim() !== '') {
        const cleanTransferId = String(replaceTransferId).trim();
        let removedCount = 0;
        Object.values(db.profiles || {}).forEach((p) => {
          if (!p || typeof p !== 'object') return;
          if (Array.isArray(p.expenses)) {
            const before = p.expenses.length;
            p.expenses = p.expenses.filter((e) => !(e && e.transferId === cleanTransferId));
            removedCount += before - p.expenses.length;
          }
          if (Array.isArray(p.incomes)) {
            const before = p.incomes.length;
            p.incomes = p.incomes.filter((inc) => !(inc && inc.transferId === cleanTransferId));
            removedCount += before - p.incomes.length;
          }
        });
        if (removedCount === 0) {
          throw new HttpError(404, '전환할 기존 이체 내역을 찾을 수 없습니다.');
        }
        replacedTransferId = cleanTransferId;
      }

      if (!Array.isArray(profile.incomes)) {
        profile.incomes = [];
      }
      profile.incomes.push(newIncome);
      return {
        income: newIncome,
        ...(replacedExpenseId ? { replacedExpenseId } : {}),
        ...(replacedTransferId ? { replacedTransferId } : {})
      };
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
    if (prev.transferId) {
      throw new HttpError(
        400,
        `가계부 간 이체 내역은 양쪽 가계부 동기화를 위해 PUT /api/transfers/${prev.transferId} 로 수정해주세요.`
      );
    }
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
  withDb(({ req, db, profile }) => {
    const { ym } = req.params;
    if (!ym || !YM_RE.test(ym)) {
      throw new HttpError(400, '유효한 연월(YYYY-MM)을 지정해주세요.');
    }
    const cascadeTransfer = req.query.cascadeTransfer === 'true';
    const incomes = Array.isArray(profile.incomes) ? profile.incomes : [];
    const beforeCount = incomes.length;
    const affectedTransferIds = new Set();

    profile.incomes = incomes.filter((inc) => {
      if ((inc.datetime || '').slice(0, 7) === ym) {
        if (inc.transferId) {
          affectedTransferIds.add(inc.transferId);
        }
        return false;
      }
      return true;
    });

    let orphanedTransferCount = 0;
    let cascadeTransferDeletedCount = 0;
    if (affectedTransferIds.size > 0 && db && db.profiles) {
      Object.values(db.profiles).forEach((p) => {
        if (!p || !Array.isArray(p.expenses)) return;
        if (cascadeTransfer) {
          const prevLen = p.expenses.length;
          p.expenses = p.expenses.filter(
            (e) => !(e && e.transferId && affectedTransferIds.has(e.transferId))
          );
          cascadeTransferDeletedCount += prevLen - p.expenses.length;
        } else {
          p.expenses.forEach((e) => {
            if (e && e.transferId && affectedTransferIds.has(e.transferId)) {
              orphanedTransferCount += 1;
            }
          });
        }
      });
    }

    return {
      deletedCount: beforeCount - profile.incomes.length,
      orphanedTransferCount,
      cascadeTransferDeletedCount
    };
  })
);

// Delete Single Income (scoped to active user)
router.delete(
  '/:id',
  withDb(({ req, db, profile }) => {
    const { id } = req.params;
    const incomes = Array.isArray(profile.incomes) ? profile.incomes : [];
    const idx = incomes.findIndex((inc) => inc.id === id);
    if (idx === -1) {
      throw new HttpError(404, '수입 내역을 찾을 수 없습니다.');
    }
    const [target] = profile.incomes.splice(idx, 1);

    if (target && target.transferId && req.query.cascadeTransfer === 'true' && db && db.profiles) {
      let cascadeDeletedCount = 0;
      Object.values(db.profiles).forEach((p) => {
        if (!p || !Array.isArray(p.expenses)) return;
        const prevLen = p.expenses.length;
        p.expenses = p.expenses.filter(
          (e) =>
            !(
              e &&
              ((target.transferCounterpartId && e.id === target.transferCounterpartId) ||
                e.transferId === target.transferId)
            )
        );
        cascadeDeletedCount += prevLen - p.expenses.length;
      });
      return {
        deletedId: id,
        cascadeDeletedTransferId: target.transferId,
        cascadeDeletedCount
      };
    }

    return { deletedId: id };
  })
);

module.exports = router;
