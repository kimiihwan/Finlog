const express = require('express');
const { resolveEntryType } = require('../lib/constants');
const {
  INVESTMENT_ASSET_TYPES,
  lastDayOfMonth,
  isValidYearMonth,
  isValidDateString,
  ensureCategoryPair
} = require('../lib/db');
const { HttpError, withDb } = require('../lib/http');

const router = express.Router();

const MAX_BACKFILL_MONTHS = 120;

function normalizeDateField(raw, label) {
  if (raw === undefined || raw === null) return '';
  const clean = String(raw).trim();
  if (!clean) return '';
  if (!isValidDateString(clean)) {
    throw new HttpError(400, `${label}은(는) 유효한 날짜(YYYY-MM-DD)로 입력해주세요.`);
  }
  return clean;
}

function normalizeNonNegativeInt(raw) {
  const num = Number(raw);
  if (!Number.isFinite(num)) return 0;
  return Math.max(0, Math.round(num));
}

function isSavingEntry(exp) {
  return Boolean(exp) && resolveEntryType(exp) === 'transfer' && String(exp.category1 || '').trim() === '저축';
}

function formatBackfillTitle(template, assetName, year, month, ym) {
  const cleanTemplate = typeof template === 'string' ? template.trim() : '';
  if (!cleanTemplate) {
    return `${assetName} 납입 (${ym})`;
  }
  return cleanTemplate
    .replace(/\{name\}/g, assetName)
    .replace(/\{ym\}/g, ym)
    .replace(/\{year\}/g, String(year))
    .replace(/\{month\}/g, String(month));
}

function cloneMonthlyReturns(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  return { ...raw };
}

// Add Manual Asset (scoped to active user)
router.post(
  '/',
  withDb(
    ({ req, profile }) => {
      const { name, type, monthlyTarget, targetAmount, firstDepositDate, maturityDate, isInvestment, memo } =
        req.body || {};
      const cleanName = typeof name === 'string' ? name.trim() : '';
      if (!cleanName) {
        throw new HttpError(400, '계좌명을 입력해주세요.');
      }

      const cleanType = typeof type === 'string' && type.trim() ? type.trim() : '예금/비상금';
      const cleanFirstDepositDate = normalizeDateField(firstDepositDate, '첫 납입일');
      const cleanMaturityDate = normalizeDateField(maturityDate, '만기일');
      if (cleanFirstDepositDate && cleanMaturityDate && cleanMaturityDate < cleanFirstDepositDate) {
        throw new HttpError(400, '만기일은 첫 납입일보다 빠를 수 없습니다.');
      }

      const cleanIsInvestment =
        typeof isInvestment === 'boolean' ? isInvestment : INVESTMENT_ASSET_TYPES.includes(cleanType);

      const newAsset = {
        id: 'asset-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6),
        name: cleanName,
        type: cleanType,
        monthlyTarget: normalizeNonNegativeInt(monthlyTarget),
        targetAmount: normalizeNonNegativeInt(targetAmount),
        firstDepositDate: cleanFirstDepositDate,
        maturityDate: cleanMaturityDate,
        isInvestment: cleanIsInvestment,
        monthlyReturns: {},
        memo: memo ? String(memo).trim() : '',
        createdAt: new Date().toISOString().slice(0, 16)
      };
      profile.assets.push(newAsset);
      return { asset: newAsset };
    },
    { status: 201 }
  )
);

// Update Manual Asset (scoped to active user)
router.put(
  '/:id',
  withDb(({ req, profile }) => {
    const { id } = req.params;
    const { name, type, monthlyTarget, targetAmount, firstDepositDate, maturityDate, isInvestment, memo } =
      req.body || {};
    const idx = profile.assets.findIndex((a) => a.id === id);
    if (idx === -1) {
      throw new HttpError(404, '자산 항목을 찾을 수 없습니다.');
    }

    const prev = profile.assets[idx];
    const cleanName = name !== undefined ? String(name || '').trim() : String(prev.name || '').trim();
    if (!cleanName) {
      throw new HttpError(400, '계좌명을 입력해주세요.');
    }

    const cleanType =
      type !== undefined ? String(type || '').trim() || '예금/비상금' : String(prev.type || '예금/비상금').trim();

    const cleanFirstDepositDate =
      firstDepositDate !== undefined
        ? normalizeDateField(firstDepositDate, '첫 납입일')
        : prev.firstDepositDate || '';
    const cleanMaturityDate =
      maturityDate !== undefined
        ? normalizeDateField(maturityDate, '만기일')
        : prev.maturityDate || '';
    if (cleanFirstDepositDate && cleanMaturityDate && cleanMaturityDate < cleanFirstDepositDate) {
      throw new HttpError(400, '만기일은 첫 납입일보다 빠를 수 없습니다.');
    }

    const cleanMonthlyTarget =
      monthlyTarget !== undefined
        ? normalizeNonNegativeInt(monthlyTarget)
        : normalizeNonNegativeInt(prev.monthlyTarget);
    const cleanTargetAmount =
      targetAmount !== undefined
        ? normalizeNonNegativeInt(targetAmount)
        : normalizeNonNegativeInt(prev.targetAmount);

    const cleanIsInvestment =
      typeof isInvestment === 'boolean'
        ? isInvestment
        : typeof prev.isInvestment === 'boolean'
          ? prev.isInvestment
          : INVESTMENT_ASSET_TYPES.includes(cleanType);

    const updated = {
      ...prev,
      name: cleanName,
      type: cleanType,
      monthlyTarget: cleanMonthlyTarget,
      targetAmount: cleanTargetAmount,
      firstDepositDate: cleanFirstDepositDate,
      maturityDate: cleanMaturityDate,
      isInvestment: cleanIsInvestment,
      monthlyReturns: cloneMonthlyReturns(prev.monthlyReturns),
      memo: memo !== undefined ? (memo ? String(memo).trim() : '') : String(prev.memo || '').trim()
    };
    delete updated.initialAmount;

    profile.assets[idx] = updated;
    return { asset: updated };
  })
);

// Upsert Monthly Investment Return
router.put(
  '/:id/returns/:ym',
  withDb(({ req, profile }) => {
    const { id, ym } = req.params;
    const asset = profile.assets.find((a) => a.id === id);
    if (!asset) {
      throw new HttpError(404, '자산 항목을 찾을 수 없습니다.');
    }
    if (asset.isInvestment !== true) {
      throw new HttpError(400, '투자 계좌에서만 월별 수익을 기록할 수 있습니다.');
    }

    const cleanYm = String(ym || '').trim();
    if (!isValidYearMonth(cleanYm)) {
      throw new HttpError(400, '유효한 연월(YYYY-MM)을 입력해주세요.');
    }

    const rawAmount = req.body?.amount;
    if (
      rawAmount === undefined ||
      rawAmount === null ||
      rawAmount === '' ||
      typeof rawAmount === 'boolean' ||
      !Number.isFinite(Number(rawAmount))
    ) {
      throw new HttpError(400, '수익 금액은 유효한 숫자로 입력해주세요.');
    }

    const rounded = Math.round(Number(rawAmount));
    const normalizedAmount = rounded === 0 ? 0 : rounded;

    const nextReturns = cloneMonthlyReturns(asset.monthlyReturns);
    nextReturns[cleanYm] = normalizedAmount;
    asset.monthlyReturns = nextReturns;

    return { asset, ym: cleanYm, amount: normalizedAmount };
  })
);

// Delete Monthly Investment Return
router.delete(
  '/:id/returns/:ym',
  withDb(({ req, profile }) => {
    const { id, ym } = req.params;
    const asset = profile.assets.find((a) => a.id === id);
    if (!asset) {
      throw new HttpError(404, '자산 항목을 찾을 수 없습니다.');
    }

    const cleanYm = String(ym || '').trim();
    if (!isValidYearMonth(cleanYm)) {
      throw new HttpError(400, '유효한 연월(YYYY-MM)을 입력해주세요.');
    }

    const nextReturns = cloneMonthlyReturns(asset.monthlyReturns);
    delete nextReturns[cleanYm];
    asset.monthlyReturns = nextReturns;

    return { asset, ym: cleanYm };
  })
);

// Backfill Past Savings Entries (monthly or single)
router.post(
  '/:id/backfill',
  withDb(
    ({ req, db, profile }) => {
      const { id } = req.params;
      const asset = profile.assets.find((a) => a.id === id);
      if (!asset) {
        throw new HttpError(404, '자산 항목을 찾을 수 없습니다.');
      }

      const body = req.body || {};
      const mode = String(body.mode || '').trim();
      if (mode !== 'monthly' && mode !== 'single') {
        throw new HttpError(400, '등록 모드는 monthly 또는 single이어야 합니다.');
      }

      const rawAmount = body.amount;
      if (
        rawAmount === undefined ||
        rawAmount === null ||
        rawAmount === '' ||
        typeof rawAmount === 'boolean' ||
        !Number.isFinite(Number(rawAmount))
      ) {
        throw new HttpError(400, '금액은 0보다 큰 숫자로 입력해주세요.');
      }
      const cleanAmount = Math.round(Number(rawAmount));
      if (cleanAmount <= 0) {
        throw new HttpError(400, '금액은 0보다 큰 숫자로 입력해주세요.');
      }

      const assetType = String(asset.type || '').trim() || '예금/비상금';
      const createdItems = [];
      const skippedMonths = [];
      let earliestCreatedDate = '';
      const nowMs = Date.now();

      if (mode === 'monthly') {
        const cleanStartDate = typeof body.startDate === 'string' ? body.startDate.trim() : '';
        if (!isValidDateString(cleanStartDate)) {
          throw new HttpError(400, '유효한 시작일(YYYY-MM-DD)을 입력해주세요.');
        }

        const cleanEndMonth = typeof body.endMonth === 'string' ? body.endMonth.trim() : '';
        if (!isValidYearMonth(cleanEndMonth)) {
          throw new HttpError(400, '유효한 종료 월(YYYY-MM)을 입력해주세요.');
        }

        const [startY, startM, startD] = cleanStartDate.split('-').map(Number);
        const [endY, endM] = cleanEndMonth.split('-').map(Number);
        const totalMonths = (endY - startY) * 12 + (endM - startM) + 1;

        if (totalMonths <= 0) {
          throw new HttpError(400, '종료 월은 시작일보다 빠를 수 없습니다.');
        }
        if (totalMonths > MAX_BACKFILL_MONTHS) {
          throw new HttpError(400, `한 번에 최대 ${MAX_BACKFILL_MONTHS}개월까지만 등록할 수 있습니다.`);
        }

        const shouldSkipExisting = body.skipExistingMonths !== false;
        const existingSavingMonths = new Set();
        if (shouldSkipExisting) {
          profile.expenses.forEach((e) => {
            if (!e || e.linkedAssetId !== id || e.isLegacyInitial || !isSavingEntry(e)) return;
            const ym = typeof e.datetime === 'string' ? e.datetime.trim().slice(0, 7) : '';
            if (isValidYearMonth(ym)) {
              existingSavingMonths.add(ym);
            }
          });
        }

        for (let i = 0; i < totalMonths; i++) {
          const monthOffset = startY * 12 + (startM - 1) + i;
          const y = Math.floor(monthOffset / 12);
          const m = (monthOffset % 12) + 1;
          const ym = `${String(y).padStart(4, '0')}-${String(m).padStart(2, '0')}`;

          if (shouldSkipExisting && existingSavingMonths.has(ym)) {
            skippedMonths.push(ym);
            continue;
          }

          const targetDay = Math.min(startD, lastDayOfMonth(y, m));
          const dateStr = `${ym}-${String(targetDay).padStart(2, '0')}`;
          const title = formatBackfillTitle(body.titleTemplate, asset.name, y, m, ym);

          createdItems.push({
            id: 'exp-' + nowMs + '-' + i + '-' + Math.random().toString(36).slice(2, 6),
            entryType: 'transfer',
            title,
            category1: '저축',
            category2: assetType,
            amount: cleanAmount,
            datetime: `${dateStr}T09:00`,
            linkedAssetId: asset.id,
            place: '',
            memo: '과거 납입 일괄 등록',
            paymentMethod: 'transfer',
            cardId: '',
            cardName: ''
          });

          if (!earliestCreatedDate || dateStr < earliestCreatedDate) {
            earliestCreatedDate = dateStr;
          }
        }
      } else {
        const cleanDate = typeof body.date === 'string' ? body.date.trim() : '';
        if (!isValidDateString(cleanDate)) {
          throw new HttpError(400, '유효한 납입일(YYYY-MM-DD)을 입력해주세요.');
        }

        const cleanTitle = typeof body.title === 'string' && body.title.trim()
          ? body.title.trim()
          : `${asset.name} 납입`;

        createdItems.push({
          id: 'exp-' + nowMs + '-' + Math.random().toString(36).slice(2, 6),
          entryType: 'transfer',
          title: cleanTitle,
          category1: '저축',
          category2: assetType,
          amount: cleanAmount,
          datetime: `${cleanDate}T09:00`,
          linkedAssetId: asset.id,
          place: '',
          memo: '과거 납입 단건 등록',
          paymentMethod: 'transfer',
          cardId: '',
          cardName: ''
        });
        earliestCreatedDate = cleanDate;
      }

      ensureCategoryPair(db, '저축', assetType);

      if (createdItems.length > 0) {
        profile.expenses.push(...createdItems);
        if (earliestCreatedDate && (!asset.firstDepositDate || earliestCreatedDate < asset.firstDepositDate)) {
          asset.firstDepositDate = earliestCreatedDate;
        }
      }

      return {
        createdCount: createdItems.length,
        skippedMonths,
        asset
      };
    },
    { status: 201 }
  )
);

// Delete Manual Asset (scoped to active user)
router.delete(
  '/:id',
  withDb(({ req, profile }) => {
    const { id } = req.params;
    profile.assets = profile.assets.filter((a) => a.id !== id);
    profile.expenses = profile.expenses.map((e) => (e.linkedAssetId === id ? { ...e, linkedAssetId: '' } : e));
  })
);

module.exports = router;
