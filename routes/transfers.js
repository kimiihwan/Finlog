const express = require('express');
const { getValidLedgerIds } = require('../lib/db');
const { HttpError, withDb } = require('../lib/http');

const router = express.Router();

const TRANSFER_CATEGORY1 = '이체';
const TRANSFER_CATEGORY2 = '가계부 이체';
const INCOME_TRANSFER_CATEGORY = '가계부 이체';
const ISO_DATETIME_RE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2})?$/;

function generateId(prefix) {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
}

function normalizeLedgerId(raw) {
  return raw !== undefined && raw !== null ? String(raw).trim().toLowerCase() : '';
}

function validateLedgerId(db, raw, label) {
  const clean = normalizeLedgerId(raw);
  const validIds = getValidLedgerIds(db);
  if (!clean || !validIds.includes(clean) || !db.profiles?.[clean]) {
    throw new HttpError(400, `유효한 ${label} 가계부를 선택해주세요.`);
  }
  return clean;
}

function validateTitle(raw) {
  const clean = raw !== undefined && raw !== null ? String(raw).trim() : '';
  if (!clean || clean.length > 50) {
    throw new HttpError(400, '이체명을 1~50자로 입력해주세요.');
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
    throw new HttpError(400, '이체 일시 형식이 올바르지 않습니다. (YYYY-MM-DDTHH:mm)');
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

function getLedgerName(db, ledgerId, fallback = '') {
  const ledger = Array.isArray(db?.ledgers) ? db.ledgers.find((l) => l.id === ledgerId) : null;
  if (ledger && typeof ledger.name === 'string' && ledger.name.trim()) {
    return ledger.name.trim();
  }
  return fallback || ledgerId || '';
}

function findTransferMatches(db, transferId) {
  let expenseMatch = null;
  let incomeMatch = null;

  const profiles = db && db.profiles && typeof db.profiles === 'object' ? db.profiles : {};
  Object.entries(profiles).forEach(([ledgerId, profile]) => {
    if (!profile || typeof profile !== 'object') return;
    if (!expenseMatch && Array.isArray(profile.expenses)) {
      const idx = profile.expenses.findIndex((e) => e && e.transferId === transferId);
      if (idx !== -1) {
        expenseMatch = { ledgerId, index: idx, item: profile.expenses[idx] };
      }
    }
    if (!incomeMatch && Array.isArray(profile.incomes)) {
      const idx = profile.incomes.findIndex((inc) => inc && inc.transferId === transferId);
      if (idx !== -1) {
        incomeMatch = { ledgerId, index: idx, item: profile.incomes[idx] };
      }
    }
  });

  return { expenseMatch, incomeMatch };
}

function ensureProfileArrays(profile) {
  if (!Array.isArray(profile.expenses)) profile.expenses = [];
  if (!Array.isArray(profile.incomes)) profile.incomes = [];
}

function buildTransferExpenseRecord({
  id,
  title,
  amount,
  datetime,
  memo,
  transferId,
  fromLedgerId,
  toLedgerId,
  fromLedgerName,
  toLedgerName,
  counterpartId
}) {
  return {
    id,
    entryType: 'expense',
    title,
    category1: TRANSFER_CATEGORY1,
    category2: TRANSFER_CATEGORY2,
    amount,
    datetime,
    linkedAssetId: '',
    place: '',
    memo,
    paymentMethod: 'transfer',
    cardId: '',
    cardName: '',
    transferId,
    transferDirection: 'out',
    transferFromLedgerId: fromLedgerId,
    transferToLedgerId: toLedgerId,
    transferFromLedgerName: fromLedgerName,
    transferToLedgerName: toLedgerName,
    transferCounterpartId: counterpartId
  };
}

function buildTransferIncomeRecord({
  id,
  title,
  amount,
  datetime,
  memo,
  transferId,
  fromLedgerId,
  toLedgerId,
  fromLedgerName,
  toLedgerName,
  counterpartId
}) {
  return {
    id,
    title,
    category: INCOME_TRANSFER_CATEGORY,
    amount,
    datetime,
    memo,
    transferId,
    transferDirection: 'in',
    transferFromLedgerId: fromLedgerId,
    transferToLedgerId: toLedgerId,
    transferFromLedgerName: fromLedgerName,
    transferToLedgerName: toLedgerName,
    transferCounterpartId: counterpartId
  };
}

// Create Inter-Ledger Transfer (creates expense in fromLedgerId and income in toLedgerId)
router.post(
  '/',
  withDb(
    ({ req, db }) => {
      const body = req.body || {};
      const fromLedgerId = validateLedgerId(db, body.fromLedgerId, '출금');
      const toLedgerId = validateLedgerId(db, body.toLedgerId, '입금');
      if (fromLedgerId === toLedgerId) {
        throw new HttpError(400, '출금 가계부와 입금 가계부를 서로 다르게 선택해주세요.');
      }

      if (body.title === undefined || body.amount === undefined || body.datetime === undefined) {
        throw new HttpError(400, '필수 항목(이체명, 금액, 이체 일시)을 입력해주세요.');
      }

      const cleanTitle = validateTitle(body.title);
      const cleanAmount = validateAmount(body.amount);
      const cleanDatetime = validateDatetime(body.datetime);
      const cleanMemo = validateMemo(body.memo);

      let replacedLegacy = null;
      if (body.replaceLegacy && typeof body.replaceLegacy === 'object') {
        const repType = String(body.replaceLegacy.type || '').trim();
        const repLedgerId = validateLedgerId(db, body.replaceLegacy.ledgerId, '기존 내역');
        const repId = String(body.replaceLegacy.id || '').trim();
        if ((repType !== 'expense' && repType !== 'income') || !repId) {
          throw new HttpError(400, '전환할 기존 내역 정보가 올바르지 않습니다.');
        }
        const repProfile = db.profiles[repLedgerId];
        ensureProfileArrays(repProfile);

        if (repType === 'expense') {
          const targetIdx = repProfile.expenses.findIndex((e) => e && e.id === repId);
          if (targetIdx === -1) {
            throw new HttpError(404, '전환할 기존 지출/이체 내역을 찾을 수 없습니다.');
          }
          const target = repProfile.expenses[targetIdx];
          if (target.transferId) {
            throw new HttpError(400, '이미 가계부 간 이체로 연결된 내역입니다.');
          }
          const beforeLen = repProfile.expenses.length;
          if (target.installmentGroupId) {
            repProfile.expenses = repProfile.expenses.filter(
              (e) => e.installmentGroupId !== target.installmentGroupId
            );
          } else {
            repProfile.expenses.splice(targetIdx, 1);
          }
          replacedLegacy = {
            type: 'expense',
            ledgerId: repLedgerId,
            id: repId,
            removedCount: beforeLen - repProfile.expenses.length
          };
        } else {
          const targetIdx = repProfile.incomes.findIndex((inc) => inc && inc.id === repId);
          if (targetIdx === -1) {
            throw new HttpError(404, '전환할 기존 수입 내역을 찾을 수 없습니다.');
          }
          const target = repProfile.incomes[targetIdx];
          if (target.transferId) {
            throw new HttpError(400, '이미 가계부 간 이체로 연결된 내역입니다.');
          }
          repProfile.incomes.splice(targetIdx, 1);
          replacedLegacy = {
            type: 'income',
            ledgerId: repLedgerId,
            id: repId,
            removedCount: 1
          };
        }
      }

      const fromLedgerName = getLedgerName(db, fromLedgerId);
      const toLedgerName = getLedgerName(db, toLedgerId);

      const transferId = generateId('trf');
      const expenseId = generateId('exp');
      const incomeId = generateId('inc');

      const expense = buildTransferExpenseRecord({
        id: expenseId,
        title: cleanTitle,
        amount: cleanAmount,
        datetime: cleanDatetime,
        memo: cleanMemo,
        transferId,
        fromLedgerId,
        toLedgerId,
        fromLedgerName,
        toLedgerName,
        counterpartId: incomeId
      });

      const income = buildTransferIncomeRecord({
        id: incomeId,
        title: cleanTitle,
        amount: cleanAmount,
        datetime: cleanDatetime,
        memo: cleanMemo,
        transferId,
        fromLedgerId,
        toLedgerId,
        fromLedgerName,
        toLedgerName,
        counterpartId: expenseId
      });

      const fromProfile = db.profiles[fromLedgerId];
      const toProfile = db.profiles[toLedgerId];
      ensureProfileArrays(fromProfile);
      ensureProfileArrays(toProfile);

      fromProfile.expenses.push(expense);
      toProfile.incomes.push(income);

      return {
        transfer: {
          transferId,
          fromLedgerId,
          toLedgerId,
          expense,
          income
        },
        ...(replacedLegacy ? { replacedLegacy } : {})
      };
    },
    { status: 201, allowAllLedgers: true }
  )
);

// Update Inter-Ledger Transfer (syncs both sides; moves profiles while preserving IDs)
router.put(
  '/:transferId',
  withDb(
    ({ req, db }) => {
      const transferId = String(req.params.transferId || '').trim();
      if (!transferId) {
        throw new HttpError(400, '유효한 이체 ID가 필요합니다.');
      }

      const { expenseMatch, incomeMatch } = findTransferMatches(db, transferId);
      if (!expenseMatch && !incomeMatch) {
        throw new HttpError(404, '이체 내역을 찾을 수 없습니다.');
      }

      const body = req.body || {};
      const base = expenseMatch ? expenseMatch.item : incomeMatch.item;
      const validIds = getValidLedgerIds(db);

      const prevFromLedgerId = normalizeLedgerId(
        expenseMatch ? expenseMatch.ledgerId : base.transferFromLedgerId
      );
      const prevToLedgerId = normalizeLedgerId(
        incomeMatch ? incomeMatch.ledgerId : base.transferToLedgerId
      );

      let nextFromLedgerId;
      if (body.fromLedgerId !== undefined) {
        nextFromLedgerId = validateLedgerId(db, body.fromLedgerId, '출금');
      } else if (expenseMatch) {
        nextFromLedgerId = validateLedgerId(db, prevFromLedgerId, '출금');
      } else {
        nextFromLedgerId = prevFromLedgerId;
      }

      let nextToLedgerId;
      if (body.toLedgerId !== undefined) {
        nextToLedgerId = validateLedgerId(db, body.toLedgerId, '입금');
      } else if (incomeMatch) {
        nextToLedgerId = validateLedgerId(db, prevToLedgerId, '입금');
      } else {
        nextToLedgerId = prevToLedgerId;
      }

      if (nextFromLedgerId && nextToLedgerId && nextFromLedgerId === nextToLedgerId) {
        throw new HttpError(400, '출금 가계부와 입금 가계부를 서로 다르게 선택해주세요.');
      }

      const nextTitle = body.title !== undefined ? validateTitle(body.title) : validateTitle(base.title);
      const nextAmount = body.amount !== undefined ? validateAmount(body.amount) : validateAmount(base.amount);
      const nextDatetime =
        body.datetime !== undefined ? validateDatetime(body.datetime) : validateDatetime(base.datetime);
      const nextMemo = body.memo !== undefined ? validateMemo(body.memo) : validateMemo(base.memo || '');

      const fromLedgerName = validIds.includes(nextFromLedgerId)
        ? getLedgerName(db, nextFromLedgerId)
        : base.transferFromLedgerName || nextFromLedgerId;
      const toLedgerName = validIds.includes(nextToLedgerId)
        ? getLedgerName(db, nextToLedgerId)
        : base.transferToLedgerName || nextToLedgerId;

      const expenseId =
        expenseMatch?.item?.id || incomeMatch?.item?.transferCounterpartId || generateId('exp');
      const incomeId =
        incomeMatch?.item?.id || expenseMatch?.item?.transferCounterpartId || generateId('inc');

      let updatedExpense = null;
      if (expenseMatch) {
        updatedExpense = buildTransferExpenseRecord({
          id: expenseId,
          title: nextTitle,
          amount: nextAmount,
          datetime: nextDatetime,
          memo: nextMemo,
          transferId,
          fromLedgerId: nextFromLedgerId,
          toLedgerId: nextToLedgerId,
          fromLedgerName,
          toLedgerName,
          counterpartId: incomeId
        });

        const oldProfile = db.profiles[expenseMatch.ledgerId];
        const targetProfile = db.profiles[nextFromLedgerId];
        ensureProfileArrays(targetProfile);

        if (expenseMatch.ledgerId !== nextFromLedgerId) {
          oldProfile.expenses.splice(expenseMatch.index, 1);
          targetProfile.expenses.push(updatedExpense);
        } else {
          oldProfile.expenses[expenseMatch.index] = updatedExpense;
        }
      }

      let updatedIncome = null;
      if (incomeMatch) {
        updatedIncome = buildTransferIncomeRecord({
          id: incomeId,
          title: nextTitle,
          amount: nextAmount,
          datetime: nextDatetime,
          memo: nextMemo,
          transferId,
          fromLedgerId: nextFromLedgerId,
          toLedgerId: nextToLedgerId,
          fromLedgerName,
          toLedgerName,
          counterpartId: expenseId
        });

        const oldProfile = db.profiles[incomeMatch.ledgerId];
        const targetProfile = db.profiles[nextToLedgerId];
        ensureProfileArrays(targetProfile);

        if (incomeMatch.ledgerId !== nextToLedgerId) {
          oldProfile.incomes.splice(incomeMatch.index, 1);
          targetProfile.incomes.push(updatedIncome);
        } else {
          oldProfile.incomes[incomeMatch.index] = updatedIncome;
        }
      }

      return {
        transfer: {
          transferId,
          fromLedgerId: nextFromLedgerId,
          toLedgerId: nextToLedgerId,
          expense: updatedExpense,
          income: updatedIncome
        }
      };
    },
    { allowAllLedgers: true }
  )
);

// Delete Inter-Ledger Transfer (removes both sides; 404 only if neither exists)
router.delete(
  '/:transferId',
  withDb(
    ({ req, db }) => {
      const transferId = String(req.params.transferId || '').trim();
      if (!transferId) {
        throw new HttpError(400, '유효한 이체 ID가 필요합니다.');
      }

      let removedExpense = null;
      let removedIncome = null;

      const profiles = db && db.profiles && typeof db.profiles === 'object' ? db.profiles : {};
      Object.values(profiles).forEach((profile) => {
        if (!profile || typeof profile !== 'object') return;
        if (Array.isArray(profile.expenses)) {
          const nextExpenses = [];
          profile.expenses.forEach((e) => {
            if (e && e.transferId === transferId) {
              if (!removedExpense) removedExpense = e;
            } else {
              nextExpenses.push(e);
            }
          });
          profile.expenses = nextExpenses;
        }
        if (Array.isArray(profile.incomes)) {
          const nextIncomes = [];
          profile.incomes.forEach((inc) => {
            if (inc && inc.transferId === transferId) {
              if (!removedIncome) removedIncome = inc;
            } else {
              nextIncomes.push(inc);
            }
          });
          profile.incomes = nextIncomes;
        }
      });

      if (!removedExpense && !removedIncome) {
        throw new HttpError(404, '이체 내역을 찾을 수 없습니다.');
      }

      return {
        deletedTransferId: transferId,
        removedExpense,
        removedIncome
      };
    },
    { allowAllLedgers: true }
  )
);

module.exports = router;
