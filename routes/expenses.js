const express = require('express');
const { ensureCategoryPair } = require('../lib/db');
const {
  normalizeInstallmentMonths,
  resolvePaymentFields,
  createInstallmentExpenseItems
} = require('../lib/expenses');
const { HttpError, withDb } = require('../lib/http');

const router = express.Router();

// Add Expense (scoped to active user)
router.post(
  '/',
  withDb(
    ({ req, db, profile }) => {
      const {
        title,
        category1,
        category2,
        amount,
        datetime,
        linkedAssetId,
        place,
        memo,
        installmentMonths,
        paymentMethod,
        cardId
      } = req.body;
      if (!title || !category1 || !category2 || amount === undefined || !datetime) {
        throw new HttpError(400, '필수 항목(지출명, 분류, 상세분류, 금액, 지출시간)을 입력해주세요.');
      }
      const resolvedPayment = resolvePaymentFields({
        db,
        category1,
        paymentMethod,
        cardId,
        isUpdate: false
      });
      const months = normalizeInstallmentMonths(
        category1,
        installmentMonths,
        resolvedPayment.paymentMethod
      );
      const newItems = createInstallmentExpenseItems({
        title,
        category1,
        category2,
        totalAmount: amount,
        baseDatetime: datetime,
        linkedAssetId,
        place,
        memo,
        paymentMethod: resolvedPayment.paymentMethod,
        cardId: resolvedPayment.cardId,
        cardName: resolvedPayment.cardName,
        months
      });
      ensureCategoryPair(db, String(category1).trim(), String(category2).trim());
      profile.expenses.push(...newItems);
      return { expense: newItems[0], expenses: newItems };
    },
    { status: 201 }
  )
);

// Update Expense (scoped to active user)
router.put(
  '/:id',
  withDb(({ req, db, profile }) => {
    const { id } = req.params;
    const {
      title,
      category1,
      category2,
      amount,
      datetime,
      linkedAssetId,
      place,
      memo,
      installmentMonths,
      paymentMethod,
      cardId,
      clearCardSnapshot
    } = req.body;
    const idx = profile.expenses.findIndex((e) => e.id === id);
    if (idx === -1) {
      throw new HttpError(404, '지출 내역을 찾을 수 없습니다.');
    }
    const prevExp = profile.expenses[idx];
    const resolvedPayment = resolvePaymentFields({
      db,
      category1,
      paymentMethod,
      cardId,
      prevExpense: prevExp,
      clearCardSnapshot: clearCardSnapshot === true,
      isUpdate: true
    });
    const months = normalizeInstallmentMonths(
      category1,
      installmentMonths !== undefined ? installmentMonths : prevExp.installmentMonths || 1,
      resolvedPayment.paymentMethod
    );

    if (prevExp.installmentGroupId || months > 1) {
      const oldGroupId = prevExp.installmentGroupId;
      const firstGroupItem = oldGroupId
        ? profile.expenses.find(
            (e) => e.installmentGroupId === oldGroupId && Number(e.installmentCurrent || 1) === 1
          )
        : null;
      const preservedBaseId = firstGroupItem ? firstGroupItem.id : prevExp.id;
      if (oldGroupId) {
        profile.expenses = profile.expenses.filter((e) => e.installmentGroupId !== oldGroupId);
      } else {
        profile.expenses.splice(idx, 1);
      }
      const updatedItems = createInstallmentExpenseItems({
        baseId: preservedBaseId,
        groupId: months > 1 ? oldGroupId : undefined,
        title,
        category1,
        category2,
        totalAmount: amount,
        baseDatetime: datetime,
        linkedAssetId,
        place: place !== undefined ? place : prevExp.place || '',
        memo,
        paymentMethod: resolvedPayment.paymentMethod,
        cardId: resolvedPayment.cardId,
        cardName: resolvedPayment.cardName,
        months
      });
      profile.expenses.push(...updatedItems);
      ensureCategoryPair(db, String(category1).trim(), String(category2).trim());
      return { expense: updatedItems[0], expenses: updatedItems };
    }

    const updated = {
      ...prevExp,
      title: String(title).trim(),
      category1: String(category1).trim(),
      category2: String(category2).trim(),
      amount: Number(amount) || 0,
      datetime: String(datetime),
      linkedAssetId: category1 === '저축' ? (linkedAssetId || '') : '',
      place: place !== undefined ? String(place).trim() : (prevExp.place || ''),
      memo: memo ? String(memo).trim() : '',
      paymentMethod: resolvedPayment.paymentMethod,
      cardId: resolvedPayment.cardId,
      cardName: resolvedPayment.cardName
    };
    delete updated.alsoShared;
    delete updated.paidBy;
    delete updated.sharedOriginId;
    delete updated.sharedOriginUser;
    delete updated.installmentMonths;
    delete updated.installmentCurrent;
    delete updated.installmentTotalAmount;
    delete updated.installmentGroupId;

    profile.expenses[idx] = updated;
    ensureCategoryPair(db, updated.category1, updated.category2);
    return { expense: updated };
  })
);

// Delete Expenses by Month (YYYY-MM, scoped to active user; also cleans linked installment groups)
router.delete(
  '/month/:ym',
  withDb(({ req, profile }) => {
    const { ym } = req.params;
    if (!ym || !/^\d{4}-\d{2}$/.test(ym)) {
      throw new HttpError(400, '유효한 연월(YYYY-MM)을 지정해주세요.');
    }
    const beforeCount = profile.expenses.length;

    const affectedInstGroups = new Set();
    let monthDeletedCount = 0;
    profile.expenses.forEach((e) => {
      if ((e.datetime || '').slice(0, 7) === ym) {
        monthDeletedCount += 1;
        if (e.installmentGroupId) {
          affectedInstGroups.add(e.installmentGroupId);
        }
      }
    });

    profile.expenses = profile.expenses.filter((e) => {
      if ((e.datetime || '').slice(0, 7) === ym) return false;
      if (e.installmentGroupId && affectedInstGroups.has(e.installmentGroupId)) return false;
      return true;
    });

    const deletedCount = beforeCount - profile.expenses.length;
    const installmentExtraDeletedCount = Math.max(0, deletedCount - monthDeletedCount);
    return {
      deletedCount,
      monthDeletedCount,
      installmentExtraDeletedCount
    };
  })
);

// Delete Single Expense (scoped to active user; deletes installment group if part of installment)
router.delete(
  '/:id',
  withDb(({ req, profile }) => {
    const { id } = req.params;
    const target = profile.expenses.find((e) => e.id === id);
    if (target && target.installmentGroupId && req.query.single !== 'true') {
      profile.expenses = profile.expenses.filter((e) => e.installmentGroupId !== target.installmentGroupId);
    } else {
      profile.expenses = profile.expenses.filter((e) => e.id !== id);
    }
  })
);

module.exports = router;
