const express = require('express');
const { ensureCategoryPair } = require('../lib/db');
const {
  resolveEntryType,
  normalizeEntryType,
  normalizeTransferCategories,
  isSavingsTransfer,
  normalizeInstallmentMonths,
  resolvePaymentFields,
  createInstallmentExpenseItems
} = require('../lib/expenses');
const { HttpError, withDb } = require('../lib/http');

const router = express.Router();

// Add Expense / Transfer (scoped to active user)
router.post(
  '/',
  withDb(
    ({ req, db, profile }) => {
      const {
        entryType,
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

      const resolvedEntryType = normalizeEntryType(entryType, category1, { isUpdate: false });
      const label = resolvedEntryType === 'transfer' ? '이체' : '지출';

      if (resolvedEntryType === 'transfer') {
        if (!title || amount === undefined || !datetime) {
          throw new HttpError(400, `필수 항목(${label}명, 금액, 일시)을 입력해주세요.`);
        }
      } else if (!title || !category1 || !category2 || amount === undefined || !datetime) {
        throw new HttpError(400, '필수 항목(지출명, 분류, 상세분류, 금액, 지출시간)을 입력해주세요.');
      }

      const { category1: finalC1, category2: finalC2 } = normalizeTransferCategories(
        resolvedEntryType,
        category1,
        category2
      );
      const resolvedPayment = resolvePaymentFields({
        db,
        entryType: resolvedEntryType,
        category1: finalC1,
        paymentMethod,
        cardId,
        isUpdate: false
      });
      const months = normalizeInstallmentMonths(
        finalC1,
        installmentMonths,
        resolvedPayment.paymentMethod,
        resolvedEntryType
      );
      const newItems = createInstallmentExpenseItems({
        entryType: resolvedEntryType,
        title,
        category1: finalC1,
        category2: finalC2,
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
      if (resolvedEntryType === 'expense' || isSavingsTransfer(resolvedEntryType, finalC1)) {
        ensureCategoryPair(db, finalC1, finalC2);
      }
      profile.expenses.push(...newItems);
      return { expense: newItems[0], expenses: newItems };
    },
    { status: 201 }
  )
);

// Update Expense / Transfer (scoped to active user)
router.put(
  '/:id',
  withDb(({ req, db, profile }) => {
    const { id } = req.params;
    const {
      entryType,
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
      throw new HttpError(404, '내역을 찾을 수 없습니다.');
    }
    const prevExp = profile.expenses[idx];
    const prevEntryType = resolveEntryType(prevExp);
    const prevPm = typeof prevExp.paymentMethod === 'string' ? prevExp.paymentMethod.trim() : '';

    const rawNextC1 = category1 !== undefined ? category1 : prevExp.category1;
    const rawNextC2 = category2 !== undefined ? category2 : prevExp.category2;
    const nextEntryType = normalizeEntryType(entryType, rawNextC1, {
      prevEntryType,
      isUpdate: true
    });

    // When switching from expense -> transfer without explicitly specifying a category,
    // default cleanly to general transfer ('이체' / '계좌이체').
    const effectiveRawC1 =
      nextEntryType === 'transfer' && category1 === undefined && prevEntryType !== 'transfer'
        ? '이체'
        : rawNextC1;
    const effectiveRawC2 =
      nextEntryType === 'transfer' &&
      category2 === undefined &&
      prevEntryType !== 'transfer' &&
      String(effectiveRawC1 || '').trim() !== '저축'
        ? '계좌이체'
        : rawNextC2;

    const { category1: finalC1, category2: finalC2 } = normalizeTransferCategories(
      nextEntryType,
      effectiveRawC1,
      effectiveRawC2
    );

    if (nextEntryType === 'expense' && (!finalC1 || !finalC2)) {
      throw new HttpError(400, '필수 항목(분류, 상세분류)을 입력해주세요.');
    }

    const nextTitle = title !== undefined ? String(title).trim() : String(prevExp.title || '').trim();
    const nextAmount = amount !== undefined ? Number(amount) || 0 : Number(prevExp.amount) || 0;
    const nextDatetime = datetime !== undefined ? String(datetime) : String(prevExp.datetime || '');
    if (!nextTitle || !nextDatetime) {
      throw new HttpError(400, '필수 항목(내역명, 일시)을 입력해주세요.');
    }

    const resolvedPayment = resolvePaymentFields({
      db,
      entryType: nextEntryType,
      category1: finalC1,
      paymentMethod,
      cardId,
      prevExpense: prevExp,
      clearCardSnapshot: clearCardSnapshot === true,
      isUpdate: true
    });
    const allowLegacyPay =
      nextEntryType === 'expense' &&
      prevEntryType === 'expense' &&
      prevPm === 'pay' &&
      resolvedPayment.paymentMethod === 'pay';

    const months = normalizeInstallmentMonths(
      finalC1,
      installmentMonths !== undefined ? installmentMonths : prevExp.installmentMonths || 1,
      resolvedPayment.paymentMethod,
      nextEntryType,
      { prevPaymentMethod: prevPm, isUpdate: true }
    );

    const savings = isSavingsTransfer(nextEntryType, finalC1);
    const shouldEnsureCategory = nextEntryType === 'expense' || savings;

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
        entryType: nextEntryType,
        title: nextTitle,
        category1: finalC1,
        category2: finalC2,
        totalAmount: nextAmount,
        baseDatetime: nextDatetime,
        linkedAssetId: savings ? (linkedAssetId !== undefined ? linkedAssetId : prevExp.linkedAssetId) : '',
        place: place !== undefined ? place : prevExp.place || '',
        memo: memo !== undefined ? memo : prevExp.memo || '',
        paymentMethod: resolvedPayment.paymentMethod,
        cardId: resolvedPayment.cardId,
        cardName: resolvedPayment.cardName,
        months,
        allowLegacyPay
      });
      profile.expenses.push(...updatedItems);
      if (shouldEnsureCategory) {
        ensureCategoryPair(db, finalC1, finalC2);
      }
      return { expense: updatedItems[0], expenses: updatedItems };
    }

    const updated = {
      ...prevExp,
      entryType: nextEntryType,
      title: nextTitle,
      category1: finalC1,
      category2: finalC2,
      amount: nextAmount,
      datetime: nextDatetime,
      linkedAssetId: savings
        ? (linkedAssetId !== undefined ? (linkedAssetId || '') : (prevExp.linkedAssetId || ''))
        : '',
      place: place !== undefined ? String(place).trim() : (prevExp.place || ''),
      memo: memo !== undefined ? (memo ? String(memo).trim() : '') : (prevExp.memo || ''),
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
    if (shouldEnsureCategory) {
      ensureCategoryPair(db, updated.category1, updated.category2);
    }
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