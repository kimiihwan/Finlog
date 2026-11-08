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

function normalizeInstallmentMonths(category1, rawMonths) {
  if (category1 === '저축') return 1;
  return Math.max(1, Math.min(60, Math.round(Number(rawMonths) || 1)));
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
  months
}) {
  const cleanTitle = String(title).trim();
  const cleanC1 = String(category1).trim();
  const cleanC2 = String(category2).trim();
  const cleanPlace = place ? String(place).trim() : '';
  const cleanMemo = memo ? String(memo).trim() : '';
  const cleanTotal = Math.max(0, Math.round(Number(totalAmount) || 0));

  if (months <= 1 || cleanC1 === '저축') {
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
        memo: cleanMemo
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
  normalizeInstallmentMonths,
  createInstallmentExpenseItems
};
