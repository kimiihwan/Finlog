const {
  ENTRY_TYPES,
  TRANSFER_CATEGORIES,
  EXPENSE_PAYMENT_METHODS,
  LEGACY_EXPENSE_PAYMENT_METHODS,
  PAYMENT_METHODS,
  resolveEntryType
} = require('./constants');
const { HttpError } = require('./http');

const DEFAULT_TRANSFER_CATEGORY1 = '이체';
const DEFAULT_TRANSFER_CATEGORY2 = TRANSFER_CATEGORIES[0]; // '계좌이체'

function addMonthsToIsoDatetime(isoStr, monthOffset) {
  if (!monthOffset) return String(isoStr || '');
  const [datePart, timePart = '12:00'] = String(isoStr || '').split('T');
  const [y, m, d] = (datePart || '').split('-').map(Number);
  if (!y || !m || !d) return String(isoStr || '');
  const totalMonths = y * 12 + (m - 1) + monthOffset;
  const targetY = Math.floor(totalMonths / 12);
  const targetM = (totalMonths % 12) + 1;
  const maxDayInTargetMonth = new Date(targetY, targetM, 0).getDate();
  const targetD = Math.min(d, maxDayInTargetMonth);
  const nextDatePart = `${targetY}-${String(targetM).padStart(2, '0')}-${String(targetD).padStart(2, '0')}`;
  return `${nextDatePart}T${timePart}`;
}

function normalizeEntryType(raw, category1 = '', { prevEntryType = null, isUpdate = false } = {}) {
  const cleanC1 = String(category1 || '').trim();
  const hasRaw = raw !== undefined && raw !== null && String(raw).trim() !== '';

  if (!hasRaw) {
    if (cleanC1 === '저축') return 'transfer';
    if (isUpdate && ENTRY_TYPES.includes(prevEntryType)) {
      return prevEntryType;
    }
    return 'expense';
  }

  const cleanRaw = String(raw).trim();
  if (!ENTRY_TYPES.includes(cleanRaw)) {
    throw new HttpError(400, '유효하지 않은 내역 유형입니다. (지출 또는 이체)');
  }
  if (cleanRaw === 'expense' && cleanC1 === '저축') {
    throw new HttpError(400, '저축 분류는 이체 유형으로 등록해주세요.');
  }
  return cleanRaw;
}

function normalizeTransferCategories(entryType, category1, category2) {
  const cleanC1 = category1 !== undefined && category1 !== null ? String(category1).trim() : '';
  const cleanC2 = category2 !== undefined && category2 !== null ? String(category2).trim() : '';

  if (entryType !== 'transfer') {
    return { category1: cleanC1, category2: cleanC2 };
  }

  if (cleanC1 === '저축') {
    if (!cleanC2) {
      throw new HttpError(400, '저축 상세분류를 선택해주세요.');
    }
    return { category1: '저축', category2: cleanC2 };
  }

  const finalC2 = cleanC2 || DEFAULT_TRANSFER_CATEGORY2;
  if (finalC2.length > 20) {
    throw new HttpError(400, '이체 분류는 20자 이내로 입력해주세요.');
  }
  return {
    category1: DEFAULT_TRANSFER_CATEGORY1,
    category2: finalC2
  };
}

function isSavingsTransfer(entryType, category1) {
  return entryType === 'transfer' && String(category1 || '').trim() === '저축';
}

function normalizePaymentMethod(raw, { entryType = 'expense', prevPaymentMethod = '', isUpdate = false } = {}) {
  const cleanPrev = typeof prevPaymentMethod === 'string' ? prevPaymentMethod.trim() : '';
  if (raw === undefined || raw === null) return '';
  const clean = String(raw).trim();
  if (clean === '') return '';

  if (entryType === 'transfer') {
    return 'transfer';
  }

  if (EXPENSE_PAYMENT_METHODS.includes(clean)) {
    return clean;
  }

  if (isUpdate && LEGACY_EXPENSE_PAYMENT_METHODS.includes(cleanPrev) && clean === cleanPrev) {
    return clean;
  }

  if (clean === 'transfer') {
    throw new HttpError(400, '계좌이체는 이체 유형에서만 선택할 수 있습니다.');
  }

  if (LEGACY_EXPENSE_PAYMENT_METHODS.includes(clean)) {
    throw new HttpError(400, '결제수단은 카드 또는 현금만 선택할 수 있습니다.');
  }

  if (!PAYMENT_METHODS.includes(clean)) {
    throw new HttpError(400, '유효하지 않은 결제수단입니다.');
  }

  throw new HttpError(400, '결제수단은 카드 또는 현금만 선택할 수 있습니다.');
}

function isInstallmentAllowed(
  category1,
  paymentMethod = '',
  entryType = undefined,
  { prevPaymentMethod = '', isUpdate = false } = {}
) {
  const effectiveEntryType =
    entryType !== undefined && entryType !== null
      ? entryType
      : resolveEntryType({ category1 });
  if (effectiveEntryType === 'transfer') return false;
  if (String(category1 || '').trim() === '저축') return false;

  const pm = String(paymentMethod || '').trim();
  if (pm === '' || pm === 'card') return true;

  if (isUpdate && pm === 'pay' && String(prevPaymentMethod || '').trim() === 'pay') {
    return true;
  }
  return false;
}

function normalizeInstallmentMonths(
  category1,
  rawMonths,
  paymentMethod = '',
  entryType = undefined,
  options = {}
) {
  if (!isInstallmentAllowed(category1, paymentMethod, entryType, options)) return 1;
  return Math.max(1, Math.min(60, Math.round(Number(rawMonths) || 1)));
}

function resolvePaymentFields({
  db,
  entryType = undefined,
  category1,
  paymentMethod,
  cardId,
  prevExpense = null,
  clearCardSnapshot = false,
  isUpdate = false
}) {
  const cleanC1 = String(category1 || '').trim();
  const effectiveEntryType =
    entryType !== undefined && entryType !== null
      ? entryType
      : resolveEntryType({ entryType: prevExpense?.entryType, category1: cleanC1 });

  if (effectiveEntryType === 'transfer' || cleanC1 === '저축') {
    return {
      paymentMethod: 'transfer',
      cardId: '',
      cardName: ''
    };
  }

  const prevPm = typeof prevExpense?.paymentMethod === 'string' ? prevExpense.paymentMethod.trim() : '';
  const prevIsLegacyExpensePm = LEGACY_EXPENSE_PAYMENT_METHODS.includes(prevPm);

  let pm;
  if (isUpdate && paymentMethod === undefined) {
    if (prevPm === '' || EXPENSE_PAYMENT_METHODS.includes(prevPm) || prevIsLegacyExpensePm) {
      pm = prevPm;
    } else {
      pm = '';
    }
  } else {
    pm = normalizePaymentMethod(paymentMethod, {
      entryType: 'expense',
      prevPaymentMethod: prevPm,
      isUpdate
    });
  }

  const isLegacyPayPreserved = isUpdate && pm === 'pay' && prevPm === 'pay';
  if (pm !== 'card' && !isLegacyPayPreserved) {
    return {
      paymentMethod: pm,
      cardId: '',
      cardName: ''
    };
  }

  let cleanCardId;
  if (isUpdate && cardId === undefined) {
    cleanCardId = String(prevExpense?.cardId || '').trim();
  } else {
    cleanCardId = cardId === undefined || cardId === null ? '' : String(cardId).trim();
  }

  if (cleanCardId) {
    const cards = Array.isArray(db?.cards) ? db.cards : [];
    const found = cards.find((c) => c.id === cleanCardId);
    if (!found) {
      throw new HttpError(400, '선택한 카드를 찾을 수 없습니다.');
    }
    return {
      paymentMethod: pm,
      cardId: found.id,
      cardName: found.name
    };
  }

  // Preserve deleted card snapshot when editing without explicitly clearing it
  const prevWasCardLike = prevPm === 'card' || prevPm === 'pay';
  if (
    isUpdate &&
    !clearCardSnapshot &&
    prevExpense &&
    prevWasCardLike &&
    !prevExpense.cardId &&
    prevExpense.cardName
  ) {
    return {
      paymentMethod: pm,
      cardId: '',
      cardName: String(prevExpense.cardName)
    };
  }

  return {
    paymentMethod: pm,
    cardId: '',
    cardName: ''
  };
}

function createInstallmentExpenseItems({
  baseId,
  groupId,
  entryType = undefined,
  title,
  category1,
  category2,
  totalAmount,
  baseDatetime,
  linkedAssetId,
  place,
  memo,
  paymentMethod = '',
  cardId = '',
  cardName = '',
  months,
  allowLegacyPay = false
}) {
  const cleanTitle = String(title).trim();
  const rawC1 = category1 !== undefined && category1 !== null ? String(category1).trim() : '';
  const rawC2 = category2 !== undefined && category2 !== null ? String(category2).trim() : '';
  const cleanEntryType = resolveEntryType({ entryType, category1: rawC1 });
  const { category1: cleanC1, category2: cleanC2 } = normalizeTransferCategories(
    cleanEntryType,
    rawC1,
    rawC2
  );
  const cleanPlace = place ? String(place).trim() : '';
  const cleanMemo = memo ? String(memo).trim() : '';
  const cleanTotal = Math.max(0, Math.round(Number(totalAmount) || 0));
  const savings = isSavingsTransfer(cleanEntryType, cleanC1);
  const cleanPaymentMethod =
    cleanEntryType === 'transfer' ? 'transfer' : String(paymentMethod || '').trim();
  const canHaveCard =
    cleanEntryType === 'expense' &&
    (cleanPaymentMethod === 'card' || (allowLegacyPay && cleanPaymentMethod === 'pay'));
  const cleanCardId = canHaveCard ? String(cardId || '').trim() : '';
  const cleanCardName = canHaveCard ? String(cardName || '').trim() : '';
  const instAllowed = isInstallmentAllowed(cleanC1, cleanPaymentMethod, cleanEntryType, {
    prevPaymentMethod: allowLegacyPay ? 'pay' : '',
    isUpdate: allowLegacyPay
  });

  if (months <= 1 || !instAllowed) {
    return [
      {
        id: baseId || 'exp-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6),
        entryType: cleanEntryType,
        title: cleanTitle,
        category1: cleanC1,
        category2: cleanC2,
        amount: cleanTotal,
        datetime: String(baseDatetime),
        linkedAssetId: savings ? (linkedAssetId || '') : '',
        place: cleanPlace,
        memo: cleanMemo,
        paymentMethod: cleanPaymentMethod,
        cardId: cleanCardId,
        cardName: cleanCardName
      }
    ];
  }

  const instGroupId = groupId || 'inst-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6);
  const baseAmt = Math.floor(cleanTotal / months);
  const remainder = cleanTotal - baseAmt * months;
  const items = [];

  for (let i = 0; i < months; i++) {
    const itemAmt = i === 0 ? baseAmt + remainder : baseAmt;
    items.push({
      id:
        i === 0 && baseId
          ? baseId
          : 'exp-' + Date.now() + '-' + i + '-' + Math.random().toString(36).slice(2, 6),
      entryType: 'expense',
      title: cleanTitle,
      category1: cleanC1,
      category2: cleanC2,
      amount: itemAmt,
      datetime: addMonthsToIsoDatetime(baseDatetime, i),
      linkedAssetId: '',
      place: cleanPlace,
      memo: cleanMemo,
      paymentMethod: cleanPaymentMethod,
      cardId: cleanCardId,
      cardName: cleanCardName,
      installmentMonths: months,
      installmentCurrent: i + 1,
      installmentTotalAmount: cleanTotal,
      installmentGroupId: instGroupId
    });
  }
  return items;
}

module.exports = {
  DEFAULT_TRANSFER_CATEGORY1,
  DEFAULT_TRANSFER_CATEGORY2,
  addMonthsToIsoDatetime,
  resolveEntryType,
  normalizeEntryType,
  normalizeTransferCategories,
  isSavingsTransfer,
  normalizePaymentMethod,
  isInstallmentAllowed,
  normalizeInstallmentMonths,
  resolvePaymentFields,
  createInstallmentExpenseItems
};