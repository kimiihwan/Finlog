const crypto = require('crypto');
const express = require('express');
const {
  readDb,
  writeDb,
  getValidLedgerIds,
  ensureCategoryPair,
  buildClientState
} = require('../lib/db');
const {
  readInboxDb,
  writeInboxDb,
  buildInboxClientState
} = require('../lib/inboxDb');
const { parseBanksaladBuffer } = require('../lib/banksaladParser');
const { createRecommender } = require('../lib/inboxRecommend');
const {
  resolveEntryType,
  normalizeEntryType,
  normalizeTransferCategories,
  isSavingsTransfer,
  normalizeInstallmentMonths,
  resolvePaymentFields,
  createInstallmentExpenseItems
} = require('../lib/expenses');
const { EXPENSE_PAYMENT_METHODS } = require('../lib/constants');
const { HttpError, getUserKey, getViewerKey } = require('../lib/http');

const router = express.Router();
const ISO_DATETIME_RE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2})?$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function normalizeSenderKey(raw) {
  const clean = String(raw ?? '').trim().toLowerCase();
  if (clean === 'heehwan' || clean === 'woodam') return clean;
  return '';
}

function validateOptionalSenderKey(raw) {
  const clean = String(raw ?? '').trim().toLowerCase();
  if (clean === '' || clean === 'unknown' || clean === 'heehwan' || clean === 'woodam') {
    return normalizeSenderKey(clean);
  }
  throw new HttpError(400, '유효하지 않은 출처입니다. (희환, 우담 또는 미지정)');
}

function extractEmailAddresses(raw) {
  const str = String(raw || '');
  if (!str) return [];
  const matches = str.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g) || [];
  return Array.from(new Set(matches.map((m) => m.trim().toLowerCase())));
}

function matchSenderByEmailMap(emailFrom, senderEmailMap) {
  const addrs = extractEmailAddresses(emailFrom);
  if (!addrs.length || !senderEmailMap || typeof senderEmailMap !== 'object') {
    return '';
  }
  const hSet = new Set(
    Array.isArray(senderEmailMap.heehwan)
      ? senderEmailMap.heehwan.map((e) => String(e || '').trim().toLowerCase()).filter(Boolean)
      : []
  );
  const wSet = new Set(
    Array.isArray(senderEmailMap.woodam)
      ? senderEmailMap.woodam.map((e) => String(e || '').trim().toLowerCase()).filter(Boolean)
      : []
  );
  const hitH = addrs.some((a) => hSet.has(a));
  const hitW = addrs.some((a) => wSet.has(a));
  if (hitH && !hitW) return 'heehwan';
  if (hitW && !hitH) return 'woodam';
  return '';
}

function resolveSenderKey({
  explicitSenderKey = '',
  emailFrom = '',
  emailSubject = '',
  fileName = '',
  senderEmailMap = null,
  fallbackUserKey = ''
}) {
  const explicit = normalizeSenderKey(explicitSenderKey);
  if (explicit) return explicit;

  const byEmail = matchSenderByEmailMap(emailFrom, senderEmailMap);
  if (byEmail) return byEmail;

  const text = `${emailFrom || ''} ${emailSubject || ''} ${fileName || ''}`;
  const textH = /희환|heehwan/i.test(text);
  const textW = /우담|woodam/i.test(text);
  if (textH && !textW) return 'heehwan';
  if (textW && !textH) return 'woodam';

  const fallback = normalizeSenderKey(fallbackUserKey);
  if (fallback) return fallback;
  return '';
}

function normalizeEmailListInput(raw, label) {
  const tokens = Array.isArray(raw)
    ? raw.flatMap((v) => String(v ?? '').split(/[\s,;]+/))
    : typeof raw === 'string'
      ? raw.split(/[\s,;]+/)
      : [];
  const unique = Array.from(
    new Set(tokens.map((t) => String(t || '').trim().toLowerCase()).filter(Boolean))
  );
  const invalid = unique.find((email) => !EMAIL_RE.test(email));
  if (invalid) {
    throw new HttpError(400, `${label} 이메일 형식이 올바르지 않습니다: ${invalid}`);
  }
  return unique;
}

function resolveInboxItemEntryType(item) {
  if (
    item &&
    (item.entryType === 'income' || item.entryType === 'transfer' || item.entryType === 'expense')
  ) {
    return item.entryType;
  }
  const rawType = String(item?.rawType || '').trim();
  if (rawType === '수입') return 'income';
  if (rawType === '이체') return 'transfer';
  return resolveEntryType(item);
}

function sendError(res, err) {
  const status = err instanceof HttpError ? err.status : 500;
  res.status(status).json({ error: err?.message || '서버 오류가 발생했습니다.' });
}

function decodeBase64File(fileBase64) {
  if (typeof fileBase64 !== 'string' || !fileBase64.trim()) {
    throw new HttpError(400, '파일 데이터(fileBase64)가 필요합니다.');
  }
  const cleaned = fileBase64.trim().replace(/^data:[^;]+;base64,/i, '');
  const buffer = Buffer.from(cleaned, 'base64');
  if (!buffer || buffer.length === 0) {
    throw new HttpError(400, '업로드된 파일 데이터가 비어 있습니다.');
  }
  return buffer;
}

function extractWebhookToken(req) {
  const headerToken = req.headers['x-finlog-import-token'];
  if (typeof headerToken === 'string' && headerToken.trim()) {
    return headerToken.trim();
  }
  const auth = String(req.headers.authorization || '').trim();
  const match = auth.match(/^Bearer\s+(.+)$/i);
  return match ? match[1].trim() : '';
}

function verifyImportToken(provided, expected) {
  const a = Buffer.from(String(provided || ''), 'utf8');
  const b = Buffer.from(String(expected || ''), 'utf8');
  if (a.length === 0 || b.length === 0 || a.length !== b.length) {
    return false;
  }
  return crypto.timingSafeEqual(a, b);
}

function makeUniqueId(prefix, index = 0) {
  return `${prefix}-${Date.now()}-${index}-${Math.random().toString(36).slice(2, 6)}`;
}

async function ingestBanksaladFile({
  inboxDb,
  mainDb,
  fileName,
  fileBase64,
  password,
  defaultLedgerId,
  source,
  emailSubject = '',
  emailDate = '',
  senderKey = '',
  emailFrom = '',
  fallbackUserKey = ''
}) {
  const cleanFileName = String(fileName || 'banksalad.xlsx').trim();
  const cleanSubject = String(emailSubject || '').trim();
  const cleanEmailDate = String(emailDate || '').trim();
  const cleanEmailFrom = String(emailFrom || '').trim();
  const effectivePassword =
    password !== undefined && password !== null && String(password) !== ''
      ? String(password)
      : inboxDb.settings.defaultPassword || '0000';
  const resolvedSenderKey = resolveSenderKey({
    explicitSenderKey: senderKey,
    emailFrom: cleanEmailFrom,
    emailSubject: cleanSubject,
    fileName: cleanFileName,
    senderEmailMap: inboxDb.settings?.senderEmailMap,
    fallbackUserKey
  });

  try {
    const buffer = decodeBase64File(fileBase64);
    const parsed = await parseBanksaladBuffer({
      buffer,
      fileName: cleanFileName,
      password: effectivePassword,
      senderKey: resolvedSenderKey
    });

    const nowIso = new Date().toISOString();
    const seenSet = new Set(Array.isArray(inboxDb.seenDedupeKeys) ? inboxDb.seenDedupeKeys : []);
    const recommend = createRecommender(mainDb, inboxDb, resolvedSenderKey || defaultLedgerId, {
      forceLedgerId: resolvedSenderKey
    });

    const newItems = [];
    const newDedupeKeys = [];
    let duplicateCount = 0;

    parsed.rows.forEach((row, idx) => {
      if (seenSet.has(row.dedupeKey)) {
        duplicateCount += 1;
        return;
      }
      seenSet.add(row.dedupeKey);
      newDedupeKeys.push(row.dedupeKey);

      const rec = recommend(row);
      const rawTypeTrim = String(row.rawType || '').trim();
      const recEntryType =
        rec.entryType ||
        (rawTypeTrim === '수입'
          ? 'income'
          : rawTypeTrim === '이체' || rec.category1 === '저축'
            ? 'transfer'
            : 'expense');
      const isGeneralTransferFromRule =
        recEntryType === 'transfer' && rec.category1 !== '저축' && rec.category1 !== '이체';
      const initCategory1 = isGeneralTransferFromRule ? '이체' : rec.category1;
      const initCategory2 = isGeneralTransferFromRule ? '계좌이체' : rec.category2;

      newItems.push({
        id: makeUniqueId('inb', idx),
        dedupeKey: row.dedupeKey,
        status: row.status,
        createdAt: nowIso,
        source,
        senderKey: resolvedSenderKey,
        emailFrom: cleanEmailFrom,
        fileName: cleanFileName,
        emailSubject: cleanSubject,
        emailDate: cleanEmailDate,
        rawDate: row.rawDate,
        rawTime: row.rawTime,
        rawType: row.rawType,
        rawCategory1: row.rawCategory1,
        rawCategory2: row.rawCategory2,
        rawTitle: row.rawTitle,
        rawAmount: row.rawAmount,
        currency: row.currency,
        paymentMethod: row.paymentMethod,
        rawMemo: row.rawMemo,
        targetLedgerId: rec.targetLedgerId,
        entryType: recEntryType,
        incomeCategory: rec.incomeCategory || (recEntryType === 'income' ? '기타수입' : ''),
        datetime: row.datetime,
        title: row.rawTitle,
        category1: initCategory1,
        category2: initCategory2,
        amount: row.amount,
        place: '',
        memo: row.rawMemo,
        linkedAssetId: rec.linkedAssetId,
        expensePaymentMethod: rec.expensePaymentMethod || '',
        cardId: rec.cardId || '',
        cardName: rec.cardName || '',
        installmentMonths: 1,
        isRefund: row.isRefund,
        isForeignCurrency: row.isForeignCurrency,
        recommendSource: rec.recommendSource,
        autoExcludeReason: row.autoExcludeReason,
        confirmedIncomeId: '',
        confirmedExpenseId: '',
        confirmedInstallmentGroupId: '',
        confirmedLedgerId: '',
        confirmedAt: ''
      });
    });

    newItems.sort((a, b) => String(b.datetime).localeCompare(String(a.datetime)));

    const totalRows = parsed.rows.length;
    const addedCount = newItems.length;
    const pendingCount = newItems.filter((it) => it.status === 'pending').length;
    const autoExcludedCount = newItems.filter((it) => it.status === 'excluded').length;

    inboxDb.items = [...newItems, ...(inboxDb.items || [])];
    inboxDb.seenDedupeKeys = [...(inboxDb.seenDedupeKeys || []), ...newDedupeKeys];

    inboxDb.syncLogs = [
      {
        id: makeUniqueId('sync', 0),
        at: nowIso,
        source,
        status: 'success',
        senderKey: resolvedSenderKey,
        emailFrom: cleanEmailFrom,
        fileName: cleanFileName,
        emailSubject: cleanSubject,
        emailDate: cleanEmailDate,
        totalRows,
        addedCount,
        pendingCount,
        autoExcludedCount,
        duplicateCount,
        error: ''
      },
      ...(inboxDb.syncLogs || [])
    ];

    writeInboxDb(inboxDb);

    return {
      totalRows,
      addedCount,
      pendingCount,
      autoExcludedCount,
      duplicateCount
    };
  } catch (err) {
    inboxDb.syncLogs = [
      {
        id: makeUniqueId('sync', 0),
        at: new Date().toISOString(),
        source,
        status: 'error',
        senderKey: resolvedSenderKey,
        emailFrom: cleanEmailFrom,
        fileName: cleanFileName,
        emailSubject: cleanSubject,
        emailDate: cleanEmailDate,
        totalRows: 0,
        addedCount: 0,
        pendingCount: 0,
        autoExcludedCount: 0,
        duplicateCount: 0,
        error: err?.message || '파싱 중 오류가 발생했습니다.'
      },
      ...(inboxDb.syncLogs || [])
    ];
    writeInboxDb(inboxDb);
    throw err;
  }
}

function applyItemUpdates(item, payload, mainDb) {
  if (!payload || typeof payload !== 'object') return;
  const validLedgerIds = getValidLedgerIds(mainDb);
  const prevEntryType = resolveInboxItemEntryType(item);
  const prevExpensePm =
    typeof item.expensePaymentMethod === 'string' ? item.expensePaymentMethod.trim() : '';

  let nextLedgerId = item.targetLedgerId;
  if (payload.targetLedgerId !== undefined) {
    const cleanLedger = String(payload.targetLedgerId || '').trim().toLowerCase();
    if (!validLedgerIds.includes(cleanLedger)) {
      throw new HttpError(400, '유효한 가계부를 선택해주세요.');
    }
    if (cleanLedger !== item.targetLedgerId && payload.linkedAssetId === undefined) {
      item.linkedAssetId = '';
    }
    nextLedgerId = cleanLedger;
    item.targetLedgerId = cleanLedger;
  }

  if (payload.senderKey !== undefined) {
    item.senderKey = validateOptionalSenderKey(payload.senderKey);
  }

  if (payload.incomeCategory !== undefined) {
    const cleanIncomeCat = String(payload.incomeCategory ?? '').trim();
    if (cleanIncomeCat.length > 20) {
      throw new HttpError(400, '수입 분류는 20자 이내로 입력해주세요.');
    }
    item.incomeCategory = cleanIncomeCat || '기타수입';
  }

  if (payload.title !== undefined) {
    const cleanTitle = String(payload.title || '').trim();
    if (!cleanTitle) {
      throw new HttpError(400, '내역명을 입력해주세요.');
    }
    item.title = cleanTitle;
  }

  let candidateC1 = item.category1;
  if (payload.category1 !== undefined) {
    const cleanC1 = String(payload.category1 || '').trim();
    if (!cleanC1) {
      throw new HttpError(400, '분류(대분류)를 선택해주세요.');
    }
    candidateC1 = cleanC1;
  }

  let candidateC2 = item.category2;
  if (payload.category2 !== undefined) {
    const cleanC2 = String(payload.category2 || '').trim();
    if (!cleanC2) {
      throw new HttpError(400, '상세분류(소분류)를 선택해주세요.');
    }
    candidateC2 = cleanC2;
  }

  const rawEntryType =
    payload.entryType !== undefined && payload.entryType !== null
      ? String(payload.entryType).trim()
      : undefined;

  let nextEntryType;
  if (rawEntryType === 'income') {
    nextEntryType = 'income';
  } else if (rawEntryType === undefined && prevEntryType === 'income') {
    nextEntryType = 'income';
  } else {
    nextEntryType = normalizeEntryType(
      payload.entryType,
      candidateC1,
      {
        prevEntryType: prevEntryType === 'income' ? 'expense' : prevEntryType,
        isUpdate: prevEntryType !== 'income'
      }
    );
  }
  item.entryType = nextEntryType;

  if (nextEntryType === 'income') {
    item.category1 = candidateC1 || '기타';
    item.category2 = candidateC2 || '기타지출';
    item.incomeCategory = String(item.incomeCategory || '').trim() || '기타수입';
  } else {
    if (
      nextEntryType === 'transfer' &&
      payload.category1 === undefined &&
      prevEntryType !== 'transfer' &&
      candidateC1 !== '저축'
    ) {
      candidateC1 = '이체';
      if (payload.category2 === undefined) {
        candidateC2 = '계좌이체';
      }
    }

    const { category1: finalC1, category2: finalC2 } = normalizeTransferCategories(
      nextEntryType,
      candidateC1,
      candidateC2
    );
    item.category1 = finalC1;
    item.category2 = finalC2;
  }

  if (payload.amount !== undefined) {
    const num = Math.round(Number(payload.amount));
    if (!Number.isFinite(num) || num <= 0) {
      throw new HttpError(400, '금액은 0보다 큰 숫자로 입력해주세요.');
    }
    item.amount = num;
  }

  if (payload.datetime !== undefined) {
    const cleanDt = String(payload.datetime || '').trim();
    if (!ISO_DATETIME_RE.test(cleanDt)) {
      throw new HttpError(400, '일시 형식이 올바르지 않습니다. (YYYY-MM-DDTHH:mm)');
    }
    item.datetime = cleanDt.slice(0, 16);
  }

  if (payload.place !== undefined) {
    item.place = String(payload.place || '').trim();
  }

  if (payload.memo !== undefined) {
    item.memo = String(payload.memo || '').trim();
  }

  if (nextEntryType === 'income') {
    item.expensePaymentMethod = '';
    item.cardId = '';
    item.cardName = '';
    item.linkedAssetId = '';
    item.installmentMonths = 1;
  } else {
    if (
      payload.entryType !== undefined ||
      payload.expensePaymentMethod !== undefined ||
      payload.cardId !== undefined ||
      payload.category1 !== undefined ||
      payload.clearCardSnapshot === true
    ) {
      const resolvedPayment = resolvePaymentFields({
        db: mainDb,
        entryType: nextEntryType,
        category1: item.category1,
        paymentMethod: payload.expensePaymentMethod,
        cardId: payload.cardId,
        prevExpense: {
          entryType: prevEntryType === 'income' ? 'expense' : prevEntryType,
          paymentMethod: prevEntryType === 'income' ? '' : prevExpensePm,
          cardId: prevEntryType === 'income' ? '' : item.cardId || '',
          cardName: prevEntryType === 'income' ? '' : item.cardName || ''
        },
        clearCardSnapshot: payload.clearCardSnapshot === true,
        isUpdate: true
      });
      item.expensePaymentMethod = resolvedPayment.paymentMethod;
      item.cardId = resolvedPayment.cardId;
      item.cardName = resolvedPayment.cardName;
    }

    const instOpts = { prevPaymentMethod: prevExpensePm, isUpdate: true };
    if (payload.installmentMonths !== undefined) {
      item.installmentMonths = normalizeInstallmentMonths(
        item.category1,
        payload.installmentMonths,
        item.expensePaymentMethod || '',
        nextEntryType,
        instOpts
      );
    } else {
      item.installmentMonths = normalizeInstallmentMonths(
        item.category1,
        item.installmentMonths,
        item.expensePaymentMethod || '',
        nextEntryType,
        instOpts
      );
    }

    if (!isSavingsTransfer(nextEntryType, item.category1)) {
      item.linkedAssetId = '';
    } else if (payload.linkedAssetId !== undefined) {
      const cleanAssetId = String(payload.linkedAssetId || '').trim();
      if (cleanAssetId) {
        const assets = mainDb?.profiles?.[nextLedgerId]?.assets || [];
        if (!assets.some((a) => a.id === cleanAssetId)) {
          throw new HttpError(400, '선택한 가계부에 연결할 저축 자산이 존재하지 않습니다.');
        }
      }
      item.linkedAssetId = cleanAssetId;
    }
  }

  if (payload.status !== undefined) {
    const nextStatus = String(payload.status || '').trim();
    if (nextStatus !== 'pending' && nextStatus !== 'excluded') {
      throw new HttpError(400, '상태는 pending 또는 excluded만 지정할 수 있습니다.');
    }
    item.status = nextStatus;
    if (nextStatus === 'pending') {
      item.autoExcludeReason = '';
    } else if (!item.autoExcludeReason) {
      item.autoExcludeReason = '수동 제외';
    }
  }
}

function validateConfirmableItem(item, mainDb) {
  const validLedgerIds = getValidLedgerIds(mainDb);
  const entryType = resolveInboxItemEntryType(item);
  if (!validLedgerIds.includes(item.targetLedgerId)) {
    throw new HttpError(400, '유효한 대상 가계부를 선택해주세요.');
  }
  const cleanTitle = String(item.title || '').trim();
  if (!cleanTitle) {
    throw new HttpError(400, '내역명을 입력해주세요.');
  }
  const amountNum = Math.round(Number(item.amount));
  if (!Number.isFinite(amountNum) || amountNum <= 0) {
    throw new HttpError(400, '금액은 0보다 큰 값이어야 합니다.');
  }
  if (!ISO_DATETIME_RE.test(String(item.datetime || '').trim())) {
    throw new HttpError(400, '일시 형식이 올바르지 않습니다.');
  }

  if (entryType === 'income') {
    if (cleanTitle.length > 50) {
      throw new HttpError(400, '수입명을 1~50자로 입력해주세요.');
    }
    const cleanIncomeCat = String(item.incomeCategory || '').trim();
    if (cleanIncomeCat.length > 20) {
      throw new HttpError(400, '수입 분류는 20자 이내로 입력해주세요.');
    }
    return;
  }

  if (entryType === 'expense') {
    if (!String(item.category1 || '').trim() || !String(item.category2 || '').trim()) {
      throw new HttpError(400, '분류와 상세분류를 선택해주세요.');
    }
  } else if (String(item.category1 || '').trim() === '저축' && !String(item.category2 || '').trim()) {
    throw new HttpError(400, '저축 상세분류를 선택해주세요.');
  }
  if (isSavingsTransfer(entryType, item.category1) && item.linkedAssetId) {
    const assets = mainDb?.profiles?.[item.targetLedgerId]?.assets || [];
    if (!assets.some((a) => a.id === item.linkedAssetId)) {
      throw new HttpError(400, '선택한 가계부에 연결할 저축 자산이 존재하지 않습니다.');
    }
  }
  if (
    entryType === 'expense' &&
    (item.expensePaymentMethod === 'card' || item.expensePaymentMethod === 'pay') &&
    item.cardId
  ) {
    const cards = Array.isArray(mainDb?.cards) ? mainDb.cards : [];
    if (!cards.some((c) => c.id === item.cardId)) {
      throw new HttpError(400, '선택한 카드를 찾을 수 없습니다.');
    }
  }
}

function commitItemToMainDb(item, mainDb, inboxDb, nowIso) {
  const targetLedgerId = item.targetLedgerId;
  const profile = mainDb.profiles[targetLedgerId];
  const entryType = resolveInboxItemEntryType(item);

  if (entryType === 'income') {
    if (!Array.isArray(profile.incomes)) {
      profile.incomes = [];
    }
    const newIncome = {
      id: 'inc-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6),
      title: String(item.title).trim().slice(0, 50),
      category: String(item.incomeCategory || '기타수입').trim().slice(0, 20) || '기타수입',
      amount: Math.round(Number(item.amount)),
      datetime: String(item.datetime).slice(0, 16),
      memo: String(item.memo || '').trim().slice(0, 200)
    };
    profile.incomes.push(newIncome);

    item.entryType = 'income';
    item.incomeCategory = newIncome.category;
    item.expensePaymentMethod = '';
    item.cardId = '';
    item.cardName = '';
    item.linkedAssetId = '';
    item.installmentMonths = 1;
    item.status = 'confirmed';
    item.autoExcludeReason = '';
    item.confirmedIncomeId = newIncome.id;
    item.confirmedExpenseId = '';
    item.confirmedInstallmentGroupId = '';
    item.confirmedLedgerId = targetLedgerId;
    item.confirmedAt = nowIso;

    return { income: newIncome, expense: null };
  }

  const { category1: finalC1, category2: finalC2 } = normalizeTransferCategories(
    entryType,
    item.category1,
    item.category2
  );
  const prevExpensePm =
    typeof item.expensePaymentMethod === 'string' ? item.expensePaymentMethod.trim() : '';

  const resolvedPayment = resolvePaymentFields({
    db: mainDb,
    entryType,
    category1: finalC1,
    paymentMethod: prevExpensePm,
    cardId: item.cardId || '',
    prevExpense: {
      entryType,
      paymentMethod: prevExpensePm,
      cardId: item.cardId || '',
      cardName: item.cardName || ''
    },
    isUpdate: true
  });
  const allowLegacyPay =
    entryType === 'expense' && prevExpensePm === 'pay' && resolvedPayment.paymentMethod === 'pay';
  const months = normalizeInstallmentMonths(
    finalC1,
    item.installmentMonths,
    resolvedPayment.paymentMethod,
    entryType,
    { prevPaymentMethod: prevExpensePm, isUpdate: true }
  );
  const savings = isSavingsTransfer(entryType, finalC1);
  const newExpenses = createInstallmentExpenseItems({
    entryType,
    title: item.title,
    category1: finalC1,
    category2: finalC2,
    totalAmount: item.amount,
    baseDatetime: item.datetime,
    linkedAssetId: savings ? item.linkedAssetId : '',
    place: item.place,
    memo: item.memo,
    paymentMethod: resolvedPayment.paymentMethod,
    cardId: resolvedPayment.cardId,
    cardName: resolvedPayment.cardName,
    months,
    allowLegacyPay
  });

  profile.expenses.push(...newExpenses);
  if (entryType === 'expense' || savings) {
    ensureCategoryPair(mainDb, finalC1, finalC2);
  }

  if (item.paymentMethod) {
    if (!inboxDb.paymentMethodLedgerMap || typeof inboxDb.paymentMethodLedgerMap !== 'object') {
      inboxDb.paymentMethodLedgerMap = {};
    }
    inboxDb.paymentMethodLedgerMap[item.paymentMethod] = targetLedgerId;

    if (EXPENSE_PAYMENT_METHODS.includes(resolvedPayment.paymentMethod)) {
      if (!inboxDb.paymentMethodCardMap || typeof inboxDb.paymentMethodCardMap !== 'object') {
        inboxDb.paymentMethodCardMap = {};
      }
      inboxDb.paymentMethodCardMap[item.paymentMethod] = {
        paymentMethod: resolvedPayment.paymentMethod,
        cardId: resolvedPayment.cardId
      };
    }
  }

  item.entryType = entryType;
  item.category1 = finalC1;
  item.category2 = finalC2;
  item.linkedAssetId = savings ? (item.linkedAssetId || '') : '';
  item.expensePaymentMethod = resolvedPayment.paymentMethod;
  item.cardId = resolvedPayment.cardId;
  item.cardName = resolvedPayment.cardName;
  item.status = 'confirmed';
  item.autoExcludeReason = '';
  item.installmentMonths = months;
  item.confirmedIncomeId = '';
  item.confirmedExpenseId = newExpenses[0].id;
  item.confirmedInstallmentGroupId = newExpenses[0].installmentGroupId || '';
  item.confirmedLedgerId = targetLedgerId;
  item.confirmedAt = nowIso;

  return { income: null, expense: newExpenses[0] };
}

// GET /api/inbox
router.get('/', (req, res) => {
  try {
    const mainDb = readDb();
    const inboxDb = readInboxDb();
    res.json({
      inbox: buildInboxClientState(inboxDb, mainDb)
    });
  } catch (err) {
    sendError(res, err);
  }
});

// PUT /api/inbox/settings
router.put('/settings', (req, res) => {
  try {
    const mainDb = readDb();
    const inboxDb = readInboxDb();
    const rawMap = req.body?.senderEmailMap;
    if (!rawMap || typeof rawMap !== 'object' || Array.isArray(rawMap)) {
      throw new HttpError(400, 'senderEmailMap 설정 객체를 전달해주세요.');
    }

    const currentMap = inboxDb.settings?.senderEmailMap || { heehwan: [], woodam: [] };
    const nextHeehwan =
      rawMap.heehwan !== undefined
        ? normalizeEmailListInput(rawMap.heehwan, '희환')
        : Array.isArray(currentMap.heehwan)
          ? currentMap.heehwan
          : [];
    const nextWoodam =
      rawMap.woodam !== undefined
        ? normalizeEmailListInput(rawMap.woodam, '우담')
        : Array.isArray(currentMap.woodam)
          ? currentMap.woodam
          : [];

    const heehwanSet = new Set(nextHeehwan);
    const duplicateEmail = nextWoodam.find((email) => heehwanSet.has(email));
    if (duplicateEmail) {
      throw new HttpError(400, '동일한 이메일을 희환과 우담 모두에 등록할 수 없습니다.');
    }

    const nextSenderEmailMap = {
      heehwan: nextHeehwan,
      woodam: nextWoodam
    };
    inboxDb.settings.senderEmailMap = nextSenderEmailMap;

    let retroactiveUpdatedCount = 0;
    const validLedgerIds = getValidLedgerIds(mainDb);

    (inboxDb.items || []).forEach((item) => {
      if (!item || normalizeSenderKey(item.senderKey) || !item.emailFrom) return;
      const matchedSender = matchSenderByEmailMap(item.emailFrom, nextSenderEmailMap);
      if (!matchedSender) return;
      item.senderKey = matchedSender;
      if (item.status === 'pending' && validLedgerIds.includes(matchedSender)) {
        if (item.targetLedgerId !== matchedSender) {
          item.targetLedgerId = matchedSender;
          item.linkedAssetId = '';
        }
      }
      retroactiveUpdatedCount += 1;
    });

    (inboxDb.syncLogs || []).forEach((log) => {
      if (!log || normalizeSenderKey(log.senderKey) || !log.emailFrom) return;
      const matchedSender = matchSenderByEmailMap(log.emailFrom, nextSenderEmailMap);
      if (!matchedSender) return;
      log.senderKey = matchedSender;
    });

    writeInboxDb(inboxDb);

    res.json({
      settings: inboxDb.settings,
      retroactiveUpdatedCount,
      inbox: buildInboxClientState(inboxDb, mainDb)
    });
  } catch (err) {
    sendError(res, err);
  }
});

// POST /api/inbox/upload
router.post('/upload', async (req, res) => {
  try {
    const mainDb = readDb();
    const inboxDb = readInboxDb();
    const defaultLedgerId = getUserKey(req, mainDb);
    const { fileName, fileBase64, password, senderKey } = req.body || {};
    const fallbackUserKey =
      defaultLedgerId === 'heehwan' || defaultLedgerId === 'woodam' ? defaultLedgerId : '';

    const summary = await ingestBanksaladFile({
      inboxDb,
      mainDb,
      fileName,
      fileBase64,
      password,
      defaultLedgerId,
      source: 'upload',
      senderKey: senderKey !== undefined ? validateOptionalSenderKey(senderKey) : '',
      fallbackUserKey
    });

    res.status(201).json({
      summary,
      inbox: buildInboxClientState(inboxDb, mainDb)
    });
  } catch (err) {
    sendError(res, err);
  }
});

// POST /api/inbox/webhook
router.post('/webhook', async (req, res) => {
  try {
    const inboxDb = readInboxDb();
    const providedToken = extractWebhookToken(req);
    if (!verifyImportToken(providedToken, inboxDb.settings?.importToken)) {
      throw new HttpError(401, '유효하지 않은 연동 토큰입니다.');
    }

    const mainDb = readDb();
    const defaultLedgerId = getUserKey(req, mainDb);
    const { fileName, fileBase64, password, emailSubject, emailDate, emailFrom, senderKey } =
      req.body || {};

    const summary = await ingestBanksaladFile({
      inboxDb,
      mainDb,
      fileName,
      fileBase64,
      password,
      defaultLedgerId,
      source: 'webhook',
      emailSubject,
      emailDate,
      emailFrom,
      senderKey: senderKey !== undefined ? normalizeSenderKey(senderKey) : '',
      fallbackUserKey: ''
    });

    res.status(200).json({
      ok: true,
      summary
    });
  } catch (err) {
    sendError(res, err);
  }
});

// PATCH /api/inbox/items/:id
router.patch('/items/:id', (req, res) => {
  try {
    const mainDb = readDb();
    const inboxDb = readInboxDb();
    const item = (inboxDb.items || []).find((i) => i.id === req.params.id);
    if (!item) {
      throw new HttpError(404, '수집함 내역을 찾을 수 없습니다.');
    }
    if (item.status === 'confirmed') {
      throw new HttpError(400, '이미 확정된 내역은 직접 수정할 수 없습니다.');
    }

    applyItemUpdates(item, req.body || {}, mainDb);
    writeInboxDb(inboxDb);

    const inbox = buildInboxClientState(inboxDb, mainDb);
    const updatedItem = inbox.items.find((i) => i.id === item.id);
    res.json({ item: updatedItem, inbox });
  } catch (err) {
    sendError(res, err);
  }
});

// POST /api/inbox/items/:id/confirm
router.post('/items/:id/confirm', (req, res) => {
  try {
    const mainDb = readDb();
    const inboxDb = readInboxDb();
    const viewerKey = getViewerKey(req, getUserKey(req, mainDb), mainDb);
    const item = (inboxDb.items || []).find((i) => i.id === req.params.id);

    if (!item) {
      throw new HttpError(404, '수집함 내역을 찾을 수 없습니다.');
    }
    if (item.status === 'confirmed') {
      throw new HttpError(409, '이미 확정된 내역입니다.');
    }

    if (req.body && typeof req.body === 'object' && Object.keys(req.body).length > 0) {
      const { status: _ignoredStatus, ...patchable } = req.body;
      applyItemUpdates(item, patchable, mainDb);
    }

    validateConfirmableItem(item, mainDb);

    const nowIso = new Date().toISOString();
    const committed = commitItemToMainDb(item, mainDb, inboxDb, nowIso);

    writeDb(mainDb);
    writeInboxDb(inboxDb);

    const inbox = buildInboxClientState(inboxDb, mainDb);
    const updatedItem = inbox.items.find((i) => i.id === item.id);
    res.json({
      item: updatedItem,
      expense: committed.expense,
      income: committed.income,
      state: buildClientState(mainDb, viewerKey),
      inbox
    });
  } catch (err) {
    sendError(res, err);
  }
});

// POST /api/inbox/items/:id/unconfirm
router.post('/items/:id/unconfirm', (req, res) => {
  try {
    const mainDb = readDb();
    const inboxDb = readInboxDb();
    const viewerKey = getViewerKey(req, getUserKey(req, mainDb), mainDb);
    const item = (inboxDb.items || []).find((i) => i.id === req.params.id);

    if (!item) {
      throw new HttpError(404, '수집함 내역을 찾을 수 없습니다.');
    }
    if (item.status !== 'confirmed') {
      throw new HttpError(400, '확정된 내역만 확정 취소할 수 있습니다.');
    }

    const targetProfile = mainDb.profiles?.[item.confirmedLedgerId];
    if (targetProfile) {
      if (item.confirmedIncomeId && Array.isArray(targetProfile.incomes)) {
        targetProfile.incomes = targetProfile.incomes.filter(
          (inc) => inc.id !== item.confirmedIncomeId
        );
      }
      if (Array.isArray(targetProfile.expenses)) {
        if (item.confirmedInstallmentGroupId) {
          targetProfile.expenses = targetProfile.expenses.filter(
            (e) => e.installmentGroupId !== item.confirmedInstallmentGroupId
          );
        } else if (item.confirmedExpenseId) {
          targetProfile.expenses = targetProfile.expenses.filter(
            (e) => e.id !== item.confirmedExpenseId
          );
        }
      }
    }

    item.status = 'pending';
    item.confirmedIncomeId = '';
    item.confirmedExpenseId = '';
    item.confirmedInstallmentGroupId = '';
    item.confirmedLedgerId = '';
    item.confirmedAt = '';

    writeDb(mainDb);
    writeInboxDb(inboxDb);

    const inbox = buildInboxClientState(inboxDb, mainDb);
    const updatedItem = inbox.items.find((i) => i.id === item.id);
    res.json({
      item: updatedItem,
      state: buildClientState(mainDb, viewerKey),
      inbox
    });
  } catch (err) {
    sendError(res, err);
  }
});

// POST /api/inbox/bulk
router.post('/bulk', (req, res) => {
  try {
    const { action, ids, targetLedgerId, senderKey } = req.body || {};
    if (!['assign_ledger', 'assign_sender', 'confirm', 'exclude', 'restore'].includes(action)) {
      throw new HttpError(400, '유효하지 않은 일괄 작업입니다.');
    }
    if (!Array.isArray(ids) || ids.length === 0) {
      throw new HttpError(400, '대상 항목(ids)을 선택해주세요.');
    }

    const mainDb = readDb();
    const inboxDb = readInboxDb();
    const viewerKey = getViewerKey(req, getUserKey(req, mainDb), mainDb);
    const validLedgerIds = getValidLedgerIds(mainDb);
    const itemMap = new Map((inboxDb.items || []).map((it) => [it.id, it]));
    const uniqueIds = Array.from(new Set(ids.map((id) => String(id))));

    let processedCount = 0;
    let skippedCount = 0;
    let mainDbMutated = false;
    let inboxMutated = false;

    if (action === 'assign_ledger') {
      const cleanLedger = String(targetLedgerId || '').trim().toLowerCase();
      if (!validLedgerIds.includes(cleanLedger)) {
        throw new HttpError(400, '유효한 가계부를 선택해주세요.');
      }
      uniqueIds.forEach((id) => {
        const item = itemMap.get(id);
        if (!item || item.status !== 'pending') {
          skippedCount += 1;
          return;
        }
        item.targetLedgerId = cleanLedger;
        item.linkedAssetId = '';
        processedCount += 1;
        inboxMutated = true;
      });
    } else if (action === 'assign_sender') {
      const nextSender = validateOptionalSenderKey(senderKey);
      uniqueIds.forEach((id) => {
        const item = itemMap.get(id);
        if (!item || (item.status !== 'pending' && item.status !== 'excluded')) {
          skippedCount += 1;
          return;
        }
        item.senderKey = nextSender;
        processedCount += 1;
        inboxMutated = true;
      });
    } else if (action === 'exclude') {
      uniqueIds.forEach((id) => {
        const item = itemMap.get(id);
        if (!item || item.status !== 'pending') {
          skippedCount += 1;
          return;
        }
        item.status = 'excluded';
        if (!item.autoExcludeReason) {
          item.autoExcludeReason = '수동 제외';
        }
        processedCount += 1;
        inboxMutated = true;
      });
    } else if (action === 'restore') {
      uniqueIds.forEach((id) => {
        const item = itemMap.get(id);
        if (!item || item.status !== 'excluded') {
          skippedCount += 1;
          return;
        }
        item.status = 'pending';
        item.autoExcludeReason = '';
        processedCount += 1;
        inboxMutated = true;
      });
    } else if (action === 'confirm') {
      const nowIso = new Date().toISOString();
      uniqueIds.forEach((id) => {
        const item = itemMap.get(id);
        if (!item || item.status !== 'pending') {
          skippedCount += 1;
          return;
        }
        try {
          validateConfirmableItem(item, mainDb);
        } catch {
          skippedCount += 1;
          return;
        }
        commitItemToMainDb(item, mainDb, inboxDb, nowIso);
        processedCount += 1;
        mainDbMutated = true;
        inboxMutated = true;
      });
    }

    if (mainDbMutated) {
      writeDb(mainDb);
    }
    if (inboxMutated) {
      writeInboxDb(inboxDb);
    }

    res.json({
      processedCount,
      skippedCount,
      state: buildClientState(mainDb, viewerKey),
      inbox: buildInboxClientState(inboxDb, mainDb)
    });
  } catch (err) {
    sendError(res, err);
  }
});

// POST /api/inbox/cleanup
router.post('/cleanup', (req, res) => {
  try {
    const rawStatuses = req.body?.statuses;
    const statuses = Array.isArray(rawStatuses) ? rawStatuses : ['confirmed', 'excluded'];
    if (statuses.some((s) => s !== 'confirmed' && s !== 'excluded')) {
      throw new HttpError(400, '정리 대상 상태는 confirmed 또는 excluded만 지정할 수 있습니다.');
    }

    const statusSet = new Set(statuses);
    const mainDb = readDb();
    const inboxDb = readInboxDb();
    const beforeCount = (inboxDb.items || []).length;

    inboxDb.items = (inboxDb.items || []).filter((item) => !statusSet.has(item.status));
    const removedCount = beforeCount - inboxDb.items.length;

    if (removedCount > 0) {
      writeInboxDb(inboxDb);
    }

    res.json({
      removedCount,
      inbox: buildInboxClientState(inboxDb, mainDb)
    });
  } catch (err) {
    sendError(res, err);
  }
});

// POST /api/inbox/token/regenerate
router.post('/token/regenerate', (req, res) => {
  try {
    const mainDb = readDb();
    const inboxDb = readInboxDb();
    inboxDb.settings.importToken = crypto.randomBytes(32).toString('hex');
    inboxDb.settings.tokenCreatedAt = new Date().toISOString();
    writeInboxDb(inboxDb);

    res.json({
      inbox: buildInboxClientState(inboxDb, mainDb)
    });
  } catch (err) {
    sendError(res, err);
  }
});

module.exports = router;
