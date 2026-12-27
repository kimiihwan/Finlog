const { PAYMENT_METHODS } = require('./constants');
const { HttpError } = require('./http');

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

function normalizePaymentMethod(raw) {
  if (raw === undefined || raw === null) return '';
  const clean = String(raw).trim();
  if (clean === '') return '';
  if (!PAYMENT_METHODS.includes(clean)) {
    throw new HttpError(400, '유효하지 않은 결제수단입니다.');
  }
  return clean;
}

function isInstallmentAllowed(category1, paymentMethod = '') {
  if (String(category1 || '').trim() === '저축') return false;
  const pm = String(paymentMethod || '').trim();
  return pm === '' || pm === 'card' || pm === 'pay';
}

function normalizeInstallmentMonths(category1, rawMonths, paymentMethod = '') {
  if (!isInstallmentAllowed(category1, paymentMethod)) return 1;
  return Math.max(1, Math.min(60, Math.round(Number(rawMonths) || 1)));
}

function resolvePaymentFields({
  db,
  category1,
  paymentMethod,
  cardId,
  prevExpense = null,
  clearCardSnapshot = false,
  isUpdate = false
}) {
  const cleanC1 = String(category1 || '').trim();
  if (cleanC1 === '저축') {
    return {
      paymentMethod: 'transfer',
      cardId: '',
      cardName: ''
    };
  }

  let pm;
  if (isUpdate && paymentMethod === undefined) {
    const prevPm = prevExpense?.paymentMethod;
    pm = PAYMENT_METHODS.includes(prevPm) ? prevPm : '';
  } else {
    pm = normalizePaymentMethod(paymentMethod);
  }

  if (pm !== 'card' && pm !== 'pay') {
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
  const prevWasCardLike =
    prevExpense?.paymentMethod === 'card' || prevExpense?.paymentMethod === 'pay';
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
  months
}) {
  const cleanTitle = String(title).trim();
  const cleanC1 = String(category1).trim();
  const cleanC2 = String(category2).trim();
  const cleanPlace = place ? String(place).trim() : '';
  const cleanMemo = memo ? String(memo).trim() : '';
  const cleanTotal = Math.max(0, Math.round(Number(totalAmount) || 0));
  const cleanPaymentMethod = cleanC1 === '저축' ? 'transfer' : String(paymentMethod || '').trim();
  const canHaveCard = cleanC1 !== '저축' && (cleanPaymentMethod === 'card' || cleanPaymentMethod === 'pay');
  const cleanCardId = canHaveCard ? String(cardId || '').trim() : '';
  const cleanCardName = canHaveCard ? String(cardName || '').trim() : '';

  if (months <= 1 || !isInstallmentAllowed(cleanC1, cleanPaymentMethod)) {
    return [
      {
        id: baseId || 'exp-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6),
        title: cleanTitle,
        category1: cleanC1,
        category2: cleanC2,
        amount: cleanTotal,
        datetime: String(baseDatetime),
        linkedAssetId: cleanC1 === '저축' ? (linkedAssetId || '') : '',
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
  addMonthsToIsoDatetime,
  normalizePaymentMethod,
  isInstallmentAllowed,
  normalizeInstallmentMonths,
  resolvePaymentFields,
  createInstallmentExpenseItems
};
