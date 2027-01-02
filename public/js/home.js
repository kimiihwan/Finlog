// FinLog Home Dashboard (Independent #homeShell)

function getHomeMonth() {
  return state.homeMonth && /^\d{4}-\d{2}$/.test(state.homeMonth)
    ? state.homeMonth
    : getCurrentYearMonth();
}

function getHomeMaxNavigableYearMonth() {
  let maxYm = getCurrentYearMonth();
  Object.values(state.allProfiles || {}).forEach((profile) => {
    (profile?.expenses || []).forEach((e) => {
      const ym = String(e.datetime || '').slice(0, 7);
      if (/^\d{4}-\d{2}$/.test(ym) && ym > maxYm) {
        maxYm = ym;
      }
    });
    (profile?.incomes || []).forEach((inc) => {
      const ym = String(inc.datetime || '').slice(0, 7);
      if (/^\d{4}-\d{2}$/.test(ym) && ym > maxYm) {
        maxYm = ym;
      }
    });
  });
  return maxYm;
}

function isHomeDataReady() {
  return Boolean(state.homeDataLoaded);
}

function getHomeUnifiedTone(pctVal) {
  if (pctVal > 100) return 'over';
  if (pctVal >= 80) return 'warn';
  return 'ok';
}

function getHomeEffectiveScope(customLedgers) {
  if (!customLedgers || customLedgers.length === 0) return 'default';
  return state.homeScope === 'all' ? 'all' : 'default';
}

function getHomeLedgerStatMeta(info) {
  const assets = Number(info?.assets || 0);
  return assets > 0 ? `계좌 ${assets}` : '';
}

function aggregateHomeMetrics(ym, scopePref = state.homeScope) {
  const currYm = getCurrentYearMonth();
  const prevYm = getPrevMonth(ym);
  const nextYm = shiftMonth(ym, 1);
  const todayStr = getTodayDateStr();

  const ledgers = getLedgersList();
  const defaultLedgers = ledgers.filter((l) => l.isDefault);
  const customLedgers = ledgers.filter((l) => !l.isDefault);
  const hasCustomLedgers = customLedgers.length > 0;
  const effectiveScope = getHomeEffectiveScope(customLedgers);
  const includedLedgers =
    effectiveScope === 'all'
      ? ledgers
      : defaultLedgers.length > 0
      ? defaultLedgers
      : ledgers;
  const includedSet = new Set(includedLedgers.map((l) => l.id));

  let currTotal = 0;
  let prevTotal = 0;
  let currSaving = 0;
  let prevSaving = 0;
  let totalSavingAsset = 0;
  let totalPrincipalAsset = 0;
  let totalInvestReturn = 0;
  let hasAnyInvestment = false;
  let totalAccountsCount = 0;
  let totalIncludedMonthExpCount = 0;

  let currIncome = 0;
  let prevIncome = 0;
  let currIncomeCount = 0;

  let totalTargetAll = 0;
  let totalTargetSaving = 0;

  const instGroupIds = new Set();
  let currInstCount = 0;
  let currInstSum = 0;
  let nextInstCount = 0;
  let nextInstSum = 0;
  let futureInstSum = 0;

  const catTotalsMap = {};
  const recentPool = [];
  const includedMonthExpenseEntries = [];
  const counts = state.profileCounts || {};
  const ledgerCards = [];

  ledgers.forEach((ledger) => {
    const profile = state.allProfiles?.[ledger.id] || { assets: [], expenses: [], incomes: [], budgets: {} };
    const assets = Array.isArray(profile.assets) ? profile.assets : [];
    const expenses = Array.isArray(profile.expenses) ? profile.expenses : [];
    const incomes = Array.isArray(profile.incomes) ? profile.incomes : [];
    const budgets = profile.budgets && typeof profile.budgets === 'object' ? profile.budgets : {};
    const isIncluded = includedSet.has(ledger.id);

    if (isIncluded) {
      incomes.forEach((inc) => {
        if (typeof isInternalTransferInScope === 'function' && isInternalTransferInScope(inc, includedSet)) {
          return;
        }
        const incYm = String(inc.datetime || '').slice(0, 7);
        const amt = Number(inc.amount || 0);
        if (incYm === ym) {
          currIncome += amt;
          currIncomeCount += 1;
        } else if (incYm === prevYm) {
          prevIncome += amt;
        }
      });
    }

    let lCurrTotal = 0;
    let lCurrSaving = 0;
    let lPrevTotal = 0;
    let lPrevSaving = 0;
    let lMonthExpCount = 0;
    let lSavingUpToYm = 0;
    let lInvestReturnUpToYm = 0;
    let lHasInvestment = false;
    let lInternalCurrConsume = 0;
    let lInternalPrevConsume = 0;

    assets.forEach((a) => {
      if (a.isInvestment) {
        lHasInvestment = true;
        const mr = a.monthlyReturns && typeof a.monthlyReturns === 'object' ? a.monthlyReturns : {};
        Object.entries(mr).forEach(([k, v]) => {
          if (!ym || k <= ym) {
            lInvestReturnUpToYm += Number(v || 0);
          }
        });
      }
    });

    expenses.forEach((e) => {
      const amt = Number(e.amount || 0);
      const dt = String(e.datetime || '');
      const expYm = dt.slice(0, 7);
      const expDate = dt.slice(0, 10);
      const isSaving = isSavingTransfer(e);
      const isNormTransfer = isNormalTransfer(e);
      if (isNormTransfer) return;

      const isInternalInScope =
        isIncluded &&
        typeof isInternalTransferInScope === 'function' &&
        isInternalTransferInScope(e, includedSet);

      const instMonths = Number(e.installmentMonths || 1);
      const isInst = !isSaving && instMonths > 1;

      if (isSaving && (!ym || expYm <= ym)) {
        lSavingUpToYm += amt;
      }

      if (expYm === ym) {
        if (!e.isLegacyInitial) {
          lCurrTotal += amt;
          lMonthExpCount += 1;
          if (isSaving) {
            lCurrSaving += amt;
          }
        }
        if (isInternalInScope && !isSaving) {
          lInternalCurrConsume += amt;
        }
        if (isIncluded && !isSaving && !isInternalInScope) {
          includedMonthExpenseEntries.push({
            ledgerId: ledger.id,
            ledgerName: ledger.name,
            ledgerColor: ledger.color,
            expense: e
          });
          const catKey = e.category1 || '기타';
          if (!catTotalsMap[catKey]) {
            catTotalsMap[catKey] = { cat1: catKey, amount: 0, count: 0 };
          }
          catTotalsMap[catKey].amount += amt;
          catTotalsMap[catKey].count += 1;
        }
        if (isIncluded && isInst && !isInternalInScope) {
          currInstCount += 1;
          currInstSum += amt;
          if (e.installmentGroupId) instGroupIds.add(`${ledger.id}:${e.installmentGroupId}`);
          else instGroupIds.add(`${ledger.id}:${e.id}`);
        }
      } else if (expYm === prevYm) {
        if (!e.isLegacyInitial) {
          lPrevTotal += amt;
          if (isSaving) {
            lPrevSaving += amt;
          }
          if (isInternalInScope && !isSaving) {
            lInternalPrevConsume += amt;
          }
        }
      }

      if (isIncluded && isInst && !isInternalInScope) {
        if (expYm === nextYm) {
          nextInstCount += 1;
          nextInstSum += amt;
        }
        if (expYm > ym) {
          futureInstSum += amt;
        }
      }

      if (isIncluded && !isInternalInScope) {
        const isAllowedForRecent =
          ym === currYm
            ? expYm <= currYm && (!expDate || expDate <= todayStr)
            : expYm === ym;
        if (isAllowedForRecent && !isSaving) {
          recentPool.push({
            ledgerId: ledger.id,
            ledgerName: ledger.name,
            ledgerColor: ledger.color,
            ledgerIconKey: ledger.iconKey,
            expense: e
          });
        }
      }
    });

    const lCurrConsume = lCurrTotal - lCurrSaving;
    const lPrevConsume = lPrevTotal - lPrevSaving;
    const lAssetBalance = lSavingUpToYm + lInvestReturnUpToYm;

    if (isIncluded) {
      currTotal += lCurrTotal - lInternalCurrConsume;
      prevTotal += lPrevTotal - lInternalPrevConsume;
      currSaving += lCurrSaving;
      prevSaving += lPrevSaving;
      totalPrincipalAsset += lSavingUpToYm;
      totalInvestReturn += lInvestReturnUpToYm;
      totalSavingAsset += lAssetBalance;
      if (lHasInvestment) hasAnyInvestment = true;
      totalAccountsCount += assets.length;
      totalIncludedMonthExpCount += lMonthExpCount;

      Object.entries(budgets).forEach(([cat1, rawAmt]) => {
        const val = Math.round(Number(rawAmt) || 0);
        if (val > 0 && state.categories?.[cat1] !== undefined) {
          totalTargetAll += val;
          if (cat1 === '저축') totalTargetSaving += val;
        }
      });
    }

    const lMomDiff = lCurrConsume - lPrevConsume;
    const lMomDiffPct =
      lPrevConsume > 0 ? Math.round((lMomDiff / lPrevConsume) * 1000) / 10 : null;

    ledgerCards.push({
      id: ledger.id,
      ledger,
      isDefault: Boolean(ledger.isDefault),
      isIncluded,
      currTotal: lCurrTotal,
      currConsume: lCurrConsume,
      currSaving: lCurrSaving,
      prevConsume: lPrevConsume,
      monthExpCount: lMonthExpCount,
      assetCount: Number(counts[ledger.id]?.assets ?? assets.length),
      totalExpCount: Number(counts[ledger.id]?.expenses ?? expenses.length),
      totalAssetBalance: lAssetBalance,
      momDiff: lMomDiff,
      momDiffPct: lMomDiffPct,
      sharePct: 0
    });
  });

  const currConsume = currTotal - currSaving;
  const prevConsume = prevTotal - prevSaving;
  const netConsume = currIncome - currConsume;
  const netTotal = currIncome - currTotal;
  const incomeDiff = currIncome - prevIncome;
  const cardTracking =
    typeof computeMonthlyCardTracking === 'function'
      ? computeMonthlyCardTracking(includedMonthExpenseEntries, ym, getCardsList())
      : { paymentSummary: {}, totalCardTracked: 0, cardItems: [] };
  const consumeTarget = Math.max(0, totalTargetAll - totalTargetSaving);

  ledgerCards.forEach((item) => {
    if (item.isIncluded && currConsume > 0) {
      item.sharePct = Math.round((item.currConsume / currConsume) * 1000) / 10;
    } else if (item.isIncluded && currTotal > 0) {
      item.sharePct = Math.round((item.currTotal / currTotal) * 1000) / 10;
    } else {
      item.sharePct = 0;
    }
  });

  const momDiff = currConsume - prevConsume;
  const momRatioPct =
    prevConsume > 0
      ? Math.round((currConsume / prevConsume) * 1000) / 10
      : currConsume > 0
      ? 100
      : 0;
  const momDiffPct =
    prevConsume > 0 ? Math.round((momDiff / prevConsume) * 1000) / 10 : null;
  const momTone = currConsume === 0 ? 'same' : getHomeUnifiedTone(momRatioPct);

  const budgetPct =
    consumeTarget > 0 ? Math.round((currConsume / consumeTarget) * 1000) / 10 : null;
  const budgetRemain = consumeTarget > 0 ? consumeTarget - currConsume : 0;
  const budgetTone =
    consumeTarget <= 0 || currConsume === 0 ? 'same' : getHomeUnifiedTone(budgetPct || 0);

  let dailyAvgConsume = null;
  let dailyAvgBasisLabel = '';
  if (ym === currYm) {
    const elapsedDays = Math.max(1, new Date().getDate());
    dailyAvgConsume = currConsume / elapsedDays;
    dailyAvgBasisLabel = `${elapsedDays}일 기준`;
  } else if (ym < currYm) {
    const dim = getDaysInMonth(ym);
    dailyAvgConsume = currConsume / Math.max(1, dim);
    dailyAvgBasisLabel = `${dim}일 기준`;
  }

  const savingDiff = currSaving - prevSaving;

  const topCategories = Object.values(catTotalsMap)
    .sort((a, b) => b.amount - a.amount)
    .slice(0, 5)
    .map((entry) => ({
      ...entry,
      pct: currConsume > 0 ? Math.round((entry.amount / currConsume) * 1000) / 10 : 0,
      theme: getCategoryTheme(entry.cat1)
    }));

  const recentExpenses = recentPool
    .sort((a, b) => String(b.expense.datetime || '').localeCompare(String(a.expense.datetime || '')))
    .slice(0, 5);

  return {
    ym,
    prevYm,
    nextYm,
    currYm,
    scopePref,
    effectiveScope,
    hasCustomLedgers,
    defaultLedgers,
    customLedgers,
    includedLedgers,
    currTotal,
    prevTotal,
    currConsume,
    prevConsume,
    currSaving,
    prevSaving,
    savingDiff,
    currIncome,
    prevIncome,
    currIncomeCount,
    incomeDiff,
    netConsume,
    netTotal,
    cardTracking,
    totalSavingAsset,
    totalPrincipalAsset,
    totalInvestReturn,
    hasAnyInvestment,
    totalAccountsCount,
    totalIncludedMonthExpCount,
    consumeTarget,
    budgetPct,
    budgetRemain,
    budgetTone,
    momDiff,
    momRatioPct,
    momDiffPct,
    momTone,
    dailyAvgConsume,
    dailyAvgBasisLabel,
    activeInstGroupsCount: instGroupIds.size,
    currInstCount,
    currInstSum,
    nextInstCount,
    nextInstSum,
    futureInstSum,
    ledgerCards,
    topCategories,
    recentExpenses
  };
}

function buildHomeHeroHtml(m, ym) {
  let momPillHtml = `<span class="glance-status-pill same">전월 없음</span>`;
  if (m.prevConsume > 0) {
    const arrow = m.momDiff > 0 ? '▲' : m.momDiff < 0 ? '▼' : '';
    const txt =
      m.momDiff === 0
        ? '전월 동일'
        : `전월 대비 ${arrow}${Math.abs(m.momDiffPct)}%`;
    momPillHtml = `<span class="glance-status-pill ${m.momTone}">${escapeHtml(txt)}</span>`;
  } else if (m.currConsume > 0) {
    momPillHtml = `<span class="glance-status-pill same">신규</span>`;
  }

  const dailyText =
    m.dailyAvgConsume !== null
      ? `일평균 ${formatKRW(m.dailyAvgConsume)}`
      : '예정 월 집계';

  let budgetHtml = '';
  if (m.consumeTarget > 0) {
    const fillWidth = Math.min(100, Math.max(0, Math.round(m.budgetPct || 0)));
    const remainTxt =
      m.budgetRemain >= 0
        ? `잔여 ${formatKRW(m.budgetRemain)}`
        : `초과 ${formatKRW(Math.abs(m.budgetRemain))}`;
    budgetHtml = `
      <div class="home-hero-budget">
        <div class="home-hero-budget-track">
          <div class="home-hero-budget-fill ${m.budgetTone}" style="width:${fillWidth}%;"></div>
        </div>
        <div class="home-hero-budget-meta">
          <span>목표 ${formatKRW(m.consumeTarget)} 대비 <strong>${m.budgetPct}%</strong></span>
          <span class="home-hero-budget-sep">·</span>
          <span class="home-kpi-remain ${m.budgetTone}">${escapeHtml(remainTxt)}</span>
        </div>
      </div>
    `;
  }

  const monthNum = Number(String(ym || '').split('-')[1] || 0);
  const savingPeriodCaption =
    ym === m.currYm
      ? '현재 누적'
      : ym < m.currYm
      ? `${monthNum}월 말 기준`
      : `${monthNum}월 예정`;
  const accountPillText =
    m.totalAccountsCount > 0 ? `${m.totalAccountsCount}계좌` : '계좌 없음';

  const hasIncome = m.currIncome > 0;
  const incomeValueHtml = hasIncome
    ? `<strong class="home-hero-metric-val">${formatKRW(m.currIncome)}</strong>`
    : `<strong class="home-hero-metric-val is-muted">미등록</strong>`;
  const netTone = m.netConsume >= 0 ? 'is-ok' : 'is-over';
  const incomeSubHtml = hasIncome
    ? `<span class="home-hero-metric-sub ${netTone}">순수지 ${formatSignedKRW(m.netConsume)}</span>`
    : `<span class="home-hero-metric-sub">+ 기록</span>`;

  let savingSub = '적립 대기';
  if (m.prevSaving > 0) {
    if (m.savingDiff > 0) savingSub = `전월 +${formatKRW(m.savingDiff)}`;
    else if (m.savingDiff < 0) savingSub = `전월 ${formatKRW(m.savingDiff)}`;
    else savingSub = '전월 동일';
  } else if (m.currSaving > 0) {
    savingSub = '적립 중';
  }

  const savingValueText = m.currSaving > 0 ? `+${formatKRW(m.currSaving)}` : formatKRW(0);
  const safeYm = escapeJsArg(ym);
  const spendTip = helpTipHtml('저축·일반 이체를 제외한 순수 소비 합계입니다. 클릭하면 모든 가계부 합산 거래 내역으로 이동합니다.');
  const savingTip = helpTipHtml('첫 납입일 이후 누적 납입 원금과 투자 수익의 합계입니다. 클릭하면 모든 가계부 합산 자산 현황으로 이동합니다.');
  const incomeTip = helpTipHtml('선택 월에 기록된 수입 합계입니다.');
  const monthSavingTip = helpTipHtml('선택 월에 저축으로 이체된 금액 합계입니다.');
  const showAssetBreakdown = Boolean(m.hasAnyInvestment || m.totalInvestReturn !== 0);
  const returnToneClass = m.totalInvestReturn > 0 ? 'is-plus' : m.totalInvestReturn < 0 ? 'is-minus' : 'is-flat';
  const assetBreakdownHtml = showAssetBreakdown
    ? `<div class="home-hero-asset-breakdown">원금 ${formatKRW(m.totalPrincipalAsset)} · 수익 <span class="${returnToneClass}">${formatSignedKRW(m.totalInvestReturn)}</span></div>`
    : '';

  return `
    <div class="home-hero-dual">
      <div
        class="home-hero-pane is-spend is-nav-clickable"
        role="button"
        tabindex="0"
        onclick="if (event.target.closest('.help-tip-btn')) return; openAllLedgersFromHome('${safeYm}', 'tab-expenses')"
        onkeydown="handleHomeHeroPaneKeydown(event, '${safeYm}', 'tab-expenses')"
        aria-label="전체 합산 거래 내역 보기"
      >
        <div class="home-hero-top">
          <div class="home-hero-label-row">
            <span class="home-hero-label">이달 순수 소비</span>
            ${spendTip}
            ${momPillHtml}
          </div>
          <span class="home-hero-caption">
            <span>${escapeHtml(dailyText)}</span>
            <span class="home-hero-nav-arrow" aria-hidden="true">${ACTION_SVGS.chevronRight}</span>
          </span>
        </div>
        <div class="home-hero-amount-wrap">
          <strong class="home-hero-amount">${formatKRW(m.currConsume)}</strong>
        </div>
        ${budgetHtml}
      </div>
      <div
        class="home-hero-pane is-saving is-nav-clickable"
        role="button"
        tabindex="0"
        onclick="if (event.target.closest('.help-tip-btn')) return; openAllLedgersFromHome('${safeYm}', 'tab-assets')"
        onkeydown="handleHomeHeroPaneKeydown(event, '${safeYm}', 'tab-assets')"
        aria-label="전체 합산 자산 현황 보기"
      >
        <div class="home-hero-top">
          <div class="home-hero-label-row">
            <span class="home-hero-label-dot" aria-hidden="true"></span>
            <span class="home-hero-label">누적 자산</span>
            ${savingTip}
            <span class="home-hero-meta-pill">${escapeHtml(accountPillText)}</span>
          </div>
          <span class="home-hero-caption">
            <span>${escapeHtml(savingPeriodCaption)}</span>
            <span class="home-hero-nav-arrow" aria-hidden="true">${ACTION_SVGS.chevronRight}</span>
          </span>
        </div>
        <div class="home-hero-amount-wrap">
          <strong class="home-hero-amount is-saving-total">${formatKRW(m.totalSavingAsset)}</strong>
        </div>
        ${assetBreakdownHtml}
      </div>
    </div>
    <div class="home-hero-metrics">
      <div role="button" tabindex="0" class="home-hero-metric is-income-metric is-clickable" onclick="if(event.target.closest('.help-tip-btn')) return; openNewExpenseModal({ txType: 'income', context: 'home', month: '${safeYm}' })" onkeydown="if(event.target.closest('.help-tip-btn')) return; if(event.key==='Enter'||event.key===' '){event.preventDefault(); openNewExpenseModal({ txType: 'income', context: 'home', month: '${safeYm}' });}">
        <span class="home-hero-metric-label"><span>이달 수입</span>${incomeTip}<span class="home-hero-metric-plus" aria-hidden="true">+</span></span>
        ${incomeValueHtml}
        ${incomeSubHtml}
      </div>
      <div role="button" tabindex="0" class="home-hero-metric is-saving-metric is-clickable" onclick="if(event.target.closest('.help-tip-btn')) return; openNewExpenseModal({ txType: 'saving', context: 'home', month: '${safeYm}' })" onkeydown="if(event.target.closest('.help-tip-btn')) return; if(event.key==='Enter'||event.key===' '){event.preventDefault(); openNewExpenseModal({ txType: 'saving', context: 'home', month: '${safeYm}' });}">
        <span class="home-hero-metric-label"><span>이달 저축</span>${monthSavingTip}<span class="home-hero-metric-plus" aria-hidden="true">+</span></span>
        <strong class="home-hero-metric-val">${escapeHtml(savingValueText)}</strong>
        <span class="home-hero-metric-sub">${escapeHtml(savingSub)}</span>
      </div>
    </div>
  `;
}

function buildHomeQuickActionsHtml(ym, pendingCount, isReady) {
  const showPending = Boolean(isReady && pendingCount > 0);
  const badgeHtml = showPending
    ? `<span class="home-qa-badge">${pendingCount}</span>`
    : '';
  const safeYm = escapeJsArg(ym);

  return `
    <div class="home-qa-group is-input" role="group" aria-label="빠른 기록">
      <div class="home-qa-group-head">
        <span class="home-qa-group-label">빠른 기록</span>
      </div>
      <div class="home-qa-group-grid is-cols-4">
        <button type="button" class="home-qa-btn is-input-tone" aria-label="지출 기록" onclick="openNewExpenseModal({ txType: 'expense', context: 'home', month: '${safeYm}' })">
          <span class="home-qa-icon" aria-hidden="true">${ACTION_SVGS.plus}</span>
          <span class="home-qa-label">지출</span>
        </button>
        <button type="button" class="home-qa-btn is-input-tone" aria-label="수입 기록" onclick="openNewExpenseModal({ txType: 'income', context: 'home', month: '${safeYm}' })">
          <span class="home-qa-icon" aria-hidden="true">${ACTION_SVGS.income}</span>
          <span class="home-qa-label">수입</span>
        </button>
        <button type="button" class="home-qa-btn is-input-tone" aria-label="저축 기록" onclick="openNewExpenseModal({ txType: 'saving', context: 'home', month: '${safeYm}' })">
          <span class="home-qa-icon" aria-hidden="true">${FINLOG_ICON_MAP.piggy}</span>
          <span class="home-qa-label">저축</span>
        </button>
        <button type="button" class="home-qa-btn is-input-tone" aria-label="가계부 이체 기록" onclick="openNewExpenseModal({ txType: 'ledger-transfer', context: 'home', month: '${safeYm}' })">
          <span class="home-qa-icon" aria-hidden="true">${ACTION_SVGS.transfer}</span>
          <span class="home-qa-label">이체</span>
        </button>
      </div>
    </div>
    <div class="home-qa-group is-browse" role="group" aria-label="정보 열람">
      <div class="home-qa-group-head">
        <span class="home-qa-group-label">정보 열람</span>
      </div>
      <div class="home-qa-group-grid is-cols-2">
        <button type="button" class="home-qa-btn is-browse-tone is-banksalad" onclick="openBanksaladFromLanding()">
          <span class="home-qa-main">
            <span class="home-qa-icon" aria-hidden="true">${ACTION_SVGS.banksalad}</span>
            <span class="home-qa-label">뱅크샐러드</span>
            ${badgeHtml}
          </span>
          <span class="home-qa-chevron" aria-hidden="true">${ACTION_SVGS.chevronRight}</span>
        </button>
        <button type="button" class="home-qa-btn is-browse-tone" onclick="openCardManageModal()">
          <span class="home-qa-main">
            <span class="home-qa-icon" aria-hidden="true">${ACTION_SVGS.cardSm}</span>
            <span class="home-qa-label">카드 관리</span>
          </span>
          <span class="home-qa-chevron" aria-hidden="true">${ACTION_SVGS.chevronRight}</span>
        </button>
      </div>
    </div>
  `;
}

function buildHomeLedgerCardHtml(item, isDark, isDefaultLayout) {
  const { ledger } = item;
  const pal = computeLedgerPalette(ledger.color, isDark);
  const typeMeta = LEDGER_TYPE_META[ledger.type] || LEDGER_TYPE_META.purpose;
  const desc = (ledger.description || '').trim();
  const statLine = getHomeLedgerStatMeta({
    assets: item.assetCount,
    expenses: item.totalExpCount
  });
  const styleAttr = `--ledger-accent:${pal.accent}; --ledger-text:${pal.text}; --ledger-soft:${pal.soft}; --ledger-border:${pal.border}; --ledger-glow:${pal.glow};`;

  if (isDefaultLayout) {
    let momBadgeHtml = '';
    if (isHomeDataReady()) {
      if (item.prevConsume > 0) {
        const arrow = item.momDiff > 0 ? '▲' : item.momDiff < 0 ? '▼' : '';
        const tone = item.momDiff > 0 ? 'over' : item.momDiff < 0 ? 'ok' : 'same';
        const txt = item.momDiff === 0 ? '동일' : `${arrow} ${Math.abs(item.momDiffPct)}%`;
        momBadgeHtml = `<span class="home-ledger-mom ${tone}">${escapeHtml(txt)}</span>`;
      } else if (item.currConsume > 0) {
        momBadgeHtml = `<span class="home-ledger-mom new">신규</span>`;
      } else {
        momBadgeHtml = `<span class="home-ledger-mom same">-</span>`;
      }
    }

    const amountHtml = isHomeDataReady()
      ? `<strong class="home-ledger-spend">${formatKRW(item.currConsume)}</strong>${item.currSaving > 0 ? `<span class="home-ledger-saving-chip">저축 +${formatKRW(item.currSaving)}</span>` : ''}`
      : `<span class="home-skeleton-shimmer home-skel-sm"></span>`;

    return `
      <button
        type="button"
        class="home-ledger-card"
        style="${styleAttr}"
        onclick="openLedgerFromHome('${escapeJsArg(ledger.id)}')"
      >
        <span class="home-ledger-avatar">${getLedgerIconSvg(ledger.iconKey)}</span>
        <span class="home-ledger-id">
          <strong class="home-ledger-name">${escapeHtml(ledger.name)}</strong>
          ${momBadgeHtml}
        </span>
        <span class="home-ledger-amount-wrap">${amountHtml}</span>
        <span class="home-ledger-arrow" aria-hidden="true">${ACTION_SVGS.chevronRight}</span>
      </button>
    `;
  }

  // Compact Custom Purpose Ledger Card
  return `
    <button
      type="button"
      class="home-custom-ledger-card"
      style="${styleAttr}"
      onclick="openLedgerFromHome('${escapeJsArg(ledger.id)}')"
    >
      <span class="home-custom-avatar">${getLedgerIconSvg(ledger.iconKey)}</span>
      <span class="home-custom-info">
        <span class="home-custom-title-row">
          <strong>${escapeHtml(ledger.name)}</strong>
          <span class="home-ledger-tag">${escapeHtml(typeMeta.label)}</span>
        </span>
        <span class="home-custom-meta">${
          isHomeDataReady()
            ? `${formatKRW(item.currTotal)}${statLine ? ` · ${escapeHtml(statLine)}` : ''}`
            : escapeHtml(desc || statLine)
        }</span>
      </span>
      <span class="home-ledger-arrow" aria-hidden="true">${ACTION_SVGS.chevronRight}</span>
    </button>
  `;
}

function buildHomeCardTrackingHtml(m, ym, isDark) {
  const ct = m.cardTracking || { paymentSummary: {}, totalCardTracked: 0, cardItems: [] };
  const ps = ct.paymentSummary || {};
  const registeredCardsCount = getCardsList().length;

  const cardTip = helpTipHtml('등록된 카드와 결제수단별 당월 지출 현황입니다.');
  // Empty state: no registered cards & no tracked items
  if (registeredCardsCount === 0 && ct.cardItems.length === 0) {
    return `
      <div class="home-card-empty-slim">
        <div class="home-card-empty-slim-left">
          <span class="home-card-tracking-icon">${ACTION_SVGS.cardSm}</span>
          <span class="home-card-empty-slim-title">카드 · 결제수단</span>
          ${cardTip}
          <span class="home-card-empty-slim-sub">등록된 카드 없음</span>
        </div>
        <button type="button" class="btn btn-outline btn-sm" onclick="openCardManageModal({ openForm: true })">+ 카드 등록</button>
      </div>
    `;
  }

  const expanded = Boolean(state.homeCardExpanded);
  const cardAmt = Number(ps.card?.amount || 0);
  const cashAmt = Number(ps.cash?.amount || 0);
  const unspecAmt = Number(ps.unspecified?.amount || 0);
  const pmTotal = cardAmt + cashAmt + unspecAmt;
  const cardPct = pmTotal > 0 ? Math.round((cardAmt / pmTotal) * 100) : 0;
  const cashPct = pmTotal > 0 ? Math.round((cashAmt / pmTotal) * 100) : 0;

  // Target status summary mini chips
  let achievedCount = 0;
  let nearCount = 0;
  ct.cardItems.forEach((item) => {
    if (item.monthlyTarget > 0) {
      const pct = Number(item.targetPct || 0);
      if (pct >= 100) achievedCount += 1;
      else if (pct >= 80) nearCount += 1;
    }
  });
  const statusChips = [];
  if (achievedCount > 0) {
    statusChips.push(`<span class="home-card-mini-chip is-achieved">달성 ${achievedCount}</span>`);
  }
  if (nearCount > 0) {
    statusChips.push(`<span class="home-card-mini-chip is-near">임박 ${nearCount}</span>`);
  }

  let bodyHtml = '';
  if (expanded) {
    const summaryChips = [
      ps.card,
      ps.cash,
      ps.unspecified && ps.unspecified.amount > 0 ? ps.unspecified : null
    ].filter(Boolean);

    const chipsHtml = summaryChips
      .map((chip) => {
        const isZero = chip.amount <= 0;
        const pctVal = pmTotal > 0 ? Math.round((chip.amount / pmTotal) * 100) : 0;
        return `
          <div class="home-pm-chip is-${escapeHtml(chip.key)} ${isZero ? 'is-zero' : ''}">
            <span class="home-pm-chip-label">${escapeHtml(chip.label)}</span>
            <strong class="home-pm-chip-val">${formatKRW(chip.amount)}</strong>
            <span class="home-pm-chip-cnt">${pctVal}%</span>
          </div>
        `;
      })
      .join('');

    const cardTypeFilter = state.homeCardTypeFilter || 'ALL';
    const filteredCardItems =
      cardTypeFilter === 'credit' || cardTypeFilter === 'check'
        ? ct.cardItems.filter((item) => !item.isUnassigned && item.cardType === cardTypeFilter)
        : ct.cardItems;

    let cardsGridHtml = '';
    if (filteredCardItems.length === 0) {
      cardsGridHtml = `
        <div class="home-empty-box home-card-empty-box">
          <span class="home-empty-icon">${ACTION_SVGS.cardSm}</span>
          <span>해당 종류 카드 없음</span>
        </div>
      `;
    } else {
      cardsGridHtml = `
        <div class="home-card-track-grid">
          ${filteredCardItems
            .map((item) => {
              const isZero = item.amount <= 0;
              const typeBadge = item.isDeleted
                ? `<span class="card-type-badge is-deleted">삭제됨</span>`
                : item.isUnassigned
                ? `<span class="card-type-badge is-deleted">미지정</span>`
                : `<span class="card-type-badge ${item.cardType === 'check' ? 'is-check' : 'is-credit'}">${item.cardType === 'check' ? '체크' : '신용'}</span>`;

              let barHtml = '';
              if (item.monthlyTarget > 0) {
                const pct = item.targetPct || 0;
                const fillW = Math.min(100, Math.max(0, Math.round(pct)));
                const remain = Math.max(0, item.monthlyTarget - item.amount);
                let toneCls = 'is-progress';
                let statusTxt = `남은 ${formatKRW(remain)}`;
                if (pct >= 100) {
                  toneCls = 'is-achieved';
                  statusTxt = `달성 (${pct}%)`;
                } else if (pct >= 80) {
                  toneCls = 'is-near';
                  statusTxt = `임박 · ${formatKRW(remain)}`;
                }
                barHtml = `
                  <div class="home-kpi-budget-wrap">
                    <div class="home-kpi-budget-track">
                      <div class="home-kpi-budget-fill ${toneCls}" style="width:${fillW}%;"></div>
                    </div>
                    <div class="home-kpi-budget-meta">
                      <span>목표 ${formatKRW(item.monthlyTarget)} · <strong>${pct}%</strong></span>
                      <span class="home-card-status-txt ${toneCls}">${escapeHtml(statusTxt)}</span>
                    </div>
                  </div>
                `;
              } else {
                const shareW = Math.min(100, Math.max(item.amount > 0 ? 4 : 0, Math.round(item.sharePct || 0)));
                barHtml = `
                  <div class="home-kpi-budget-wrap">
                    <div class="home-kpi-budget-track">
                      <div class="home-kpi-budget-fill" style="width:${shareW}%; background:${escapeHtml(item.color)};"></div>
                    </div>
                    <div class="home-kpi-budget-meta">
                      <span>비중 <strong>${item.sharePct}%</strong></span>
                      <span class="home-kpi-target-none">목표 없음</span>
                    </div>
                  </div>
                `;
              }

              const ledgerChipsHtml =
                item.ledgerBreakdown && item.ledgerBreakdown.length > 0
                  ? `<div class="home-card-ledger-chips">${item.ledgerBreakdown
                      .map((lb) => {
                        const pal = computeLedgerPalette(lb.ledgerColor, isDark);
                        return `<button type="button" class="home-card-ledger-chip" onclick="openLedgerFromHome('${escapeJsArg(lb.ledgerId)}', '${escapeJsArg(ym)}', 'tab-expenses')">
                          <span class="color-dot" style="background:${pal.accent}; width:7px; height:7px;"></span>
                          <span>${escapeHtml(lb.ledgerName)}</span>
                          <strong>${formatKRW(lb.amount)}</strong>
                        </button>`;
                      })
                      .join('')}</div>`
                  : '';

              return `
                <div class="home-card-track-item ${isZero ? 'is-zero' : ''}">
                  <div class="home-card-track-top">
                    <div class="home-card-track-id">
                      <span class="card-mini-plate" style="background:${escapeHtml(item.color)};"></span>
                      <div class="home-card-track-name-wrap">
                        <div class="home-card-track-name-row">
                          <strong class="home-card-track-name">${escapeHtml(item.name)}</strong>
                          ${typeBadge}
                        </div>
                        ${item.issuer || item.last4 ? `<span class="home-card-track-sub">${escapeHtml([item.issuer, item.last4 ? `끝 ${item.last4}` : ''].filter(Boolean).join(' · '))}</span>` : ''}
                      </div>
                    </div>
                    <div class="home-card-track-amt-wrap">
                      <strong class="home-card-track-amt">${formatKRW(item.amount)}</strong>
                    </div>
                  </div>
                  ${barHtml}
                  ${ledgerChipsHtml}
                </div>
              `;
            })
            .join('')}
        </div>
      `;
    }

    bodyHtml = `
      <div class="home-card-accordion-body">
        <div class="home-card-tracking-head">
          <div class="slide-view-switcher card-type-filter-switcher" id="homeCardTypeFilter" role="group" aria-label="카드 종류">
            <button type="button" class="slide-pill-btn ${cardTypeFilter === 'ALL' ? 'active' : ''}" onclick="selectHomeCardTypeFilter('ALL')">전체</button>
            <button type="button" class="slide-pill-btn ${cardTypeFilter === 'credit' ? 'active' : ''}" onclick="selectHomeCardTypeFilter('credit')">신용</button>
            <button type="button" class="slide-pill-btn ${cardTypeFilter === 'check' ? 'active' : ''}" onclick="selectHomeCardTypeFilter('check')">체크</button>
          </div>
          <button type="button" class="btn btn-outline btn-sm" onclick="openCardManageModal()">카드 관리</button>
        </div>
        <div class="home-pm-summary-row">${chipsHtml}</div>
        ${cardsGridHtml}
      </div>
    `;
  }

  return `
    <div
      role="button"
      tabindex="0"
      class="home-card-accordion-head ${expanded ? 'is-expanded' : ''}"
      onclick="if(event.target.closest('.help-tip-btn')) return; toggleHomeCardExpanded()"
      onkeydown="if(event.target.closest('.help-tip-btn')) return; if(event.key==='Enter'||event.key===' '){event.preventDefault(); toggleHomeCardExpanded();}"
      aria-expanded="${expanded ? 'true' : 'false'}"
    >
      <span class="home-card-accordion-left">
        <span class="home-card-tracking-icon" aria-hidden="true">${ACTION_SVGS.cardSm}</span>
        <span class="home-card-accordion-text">
          <span class="home-card-accordion-title-row">
            <strong class="home-card-accordion-title">카드 · 결제수단</strong>
            ${cardTip}
            ${statusChips.join('')}
          </span>
          <span class="home-card-accordion-summary">카드 ${formatKRW(cardAmt)}(${cardPct}%) · 현금 ${formatKRW(cashAmt)}(${cashPct}%)</span>
        </span>
      </span>
      <span class="home-card-accordion-toggle">
        <span>${expanded ? '접기' : '자세히'}</span>
        <span class="home-card-chevron ${expanded ? 'is-open' : ''}" aria-hidden="true">${ACTION_SVGS.chevronDown}</span>
      </span>
    </div>
    ${bodyHtml}
  `;
}

function buildHomeSkeletonHtml() {
  return {
    hero: `
      <div class="home-hero-dual is-skeleton">
        <div class="home-hero-pane is-spend">
          <div class="home-hero-top">
            <span class="home-skeleton-shimmer home-skel-label" style="width:120px;"></span>
            <span class="home-skeleton-shimmer home-skel-sub" style="width:84px;"></span>
          </div>
          <div class="home-hero-amount-wrap">
            <span class="home-skeleton-shimmer home-skel-val-lg" style="width:190px; height:34px;"></span>
          </div>
          <span class="home-skeleton-shimmer home-skel-sub" style="width:160px;"></span>
        </div>
        <div class="home-hero-pane is-saving">
          <div class="home-hero-top">
            <span class="home-skeleton-shimmer home-skel-label" style="width:112px;"></span>
            <span class="home-skeleton-shimmer home-skel-sub" style="width:72px;"></span>
          </div>
          <div class="home-hero-amount-wrap">
            <span class="home-skeleton-shimmer home-skel-val-lg" style="width:180px; height:34px;"></span>
          </div>
          <span class="home-skeleton-shimmer home-skel-sub" style="width:130px;"></span>
        </div>
      </div>
      <div class="home-hero-metrics is-skeleton">
        <div class="home-hero-metric"><span class="home-skeleton-shimmer home-skel-sub" style="width:52px;"></span><span class="home-skeleton-shimmer home-skel-val" style="width:92px; height:18px;"></span><span class="home-skeleton-shimmer home-skel-sub" style="width:76px;"></span></div>
        <div class="home-hero-metric"><span class="home-skeleton-shimmer home-skel-sub" style="width:52px;"></span><span class="home-skeleton-shimmer home-skel-val" style="width:92px; height:18px;"></span><span class="home-skeleton-shimmer home-skel-sub" style="width:68px;"></span></div>
      </div>
    `,
    categories: Array.from({ length: 3 })
      .map(
        () => `
        <div class="home-top-cat-row">
          <span class="home-skeleton-shimmer home-skel-icon"></span>
          <div class="home-top-cat-body"><span class="home-skeleton-shimmer home-skel-label"></span><span class="home-skeleton-shimmer home-skel-bar"></span></div>
        </div>
      `
      )
      .join(''),
    recent: Array.from({ length: 3 })
      .map(
        () => `
        <div class="home-recent-exp-row is-skeleton">
          <span class="home-skeleton-shimmer home-skel-icon"></span>
          <div class="home-recent-exp-body"><span class="home-skeleton-shimmer home-skel-label"></span><span class="home-skeleton-shimmer home-skel-sub"></span></div>
        </div>
      `
      )
      .join('')
  };
}

function renderHomeDashboard() {
  const shell = document.getElementById('homeShell');
  if (!shell) return;

  const ym = getHomeMonth();
  const currYm = getCurrentYearMonth();
  const maxYm = getHomeMaxNavigableYearMonth();
  const isDark = typeof isDarkModeActive === 'function' ? isDarkModeActive() : false;
  const isReady = isHomeDataReady();
  const pendingCount = Number(state.inboxData?.counts?.pending ?? state.inboxPendingCount ?? 0);

  // Month Stepper
  const monthLabelEl = document.getElementById('homeMonthLabel');
  if (monthLabelEl) {
    monthLabelEl.textContent = ym > currYm ? `${formatMonthLabel(ym)} (예정)` : formatMonthLabel(ym);
  }
  const nextBtn = document.getElementById('homeNextMonthBtn');
  if (nextBtn) {
    const isMax = ym >= maxYm;
    nextBtn.disabled = isMax;
    nextBtn.classList.toggle('disabled', isMax);
  }
  const currBtn = document.getElementById('homeCurrMonthBtn');
  if (currBtn) {
    const isCurrentMonth = ym === currYm;
    currBtn.classList.remove('hidden');
    currBtn.disabled = isCurrentMonth;
    currBtn.setAttribute('aria-disabled', isCurrentMonth ? 'true' : 'false');
    currBtn.classList.toggle('disabled', isCurrentMonth);
  }

  // Theme Toggle Label Sync
  const homeThemeBtn = document.getElementById('homeThemeToggleBtn');
  if (homeThemeBtn) {
    homeThemeBtn.title = isDark ? '라이트 모드로 전환' : '다크 모드로 전환';
    homeThemeBtn.setAttribute('aria-label', homeThemeBtn.title);
  }

  const m = aggregateHomeMetrics(ym, state.homeScope);

  // Intro Bar: Headline & Scope Switcher
  const heroTitleEl = document.getElementById('homeHeroTitle');
  if (heroTitleEl) {
    const monthNum = Number(ym.slice(5, 7));
    heroTitleEl.textContent = `${monthNum}월 우리 가계`;
  }
  const scopeWrap = document.getElementById('homeScopeWrap');
  const scopeSwitcher = document.getElementById('homeScopeSwitcher');
  if (scopeWrap) {
    scopeWrap.classList.toggle('hidden', !m.hasCustomLedgers);
  }
  if (scopeSwitcher) {
    scopeSwitcher.querySelectorAll('[data-home-scope]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.homeScope === m.effectiveScope);
    });
  }

  // Quick Action 4-Slot Dock (Always clickable even before loading / on error)
  const quickActionsEl = document.getElementById('homeQuickActions');
  if (quickActionsEl) {
    quickActionsEl.innerHTML = buildHomeQuickActionsHtml(ym, pendingCount, isReady);
  }

  const errorEl = document.getElementById('homeErrorState');
  const heroContentEl = document.getElementById('homeHeroContent');
  const instChipEl = document.getElementById('homeInstallmentChip');
  const cardTrackEl = document.getElementById('homeCardTrackingSection');
  const recentEl = document.getElementById('homeRecentExpensesList');
  const topCatEl = document.getElementById('homeTopCategoriesList');

  if (!isReady && state.homeDataError) {
    if (errorEl) {
      errorEl.classList.remove('hidden');
      errorEl.innerHTML = `
        <div class="home-error-icon">${ACTION_SVGS.warning}</div>
        <div class="home-error-texts">
          <strong>가계 현황을 불러오지 못했어요</strong>
          <span>${escapeHtml(state.homeDataError)}</span>
        </div>
        <button type="button" class="btn btn-primary btn-sm" onclick="retryLoadHomeState()">다시 시도</button>
      `;
    }
    if (heroContentEl) heroContentEl.innerHTML = '';
    if (instChipEl) {
      instChipEl.classList.add('hidden');
      instChipEl.innerHTML = '';
    }
    if (cardTrackEl) cardTrackEl.innerHTML = '';
    if (recentEl) recentEl.innerHTML = '';
    if (topCatEl) topCatEl.innerHTML = '';
  } else if (!isReady) {
    if (errorEl) errorEl.classList.add('hidden');
    const skel = buildHomeSkeletonHtml();
    if (heroContentEl) heroContentEl.innerHTML = skel.hero;
    if (instChipEl) {
      instChipEl.classList.add('hidden');
      instChipEl.innerHTML = '';
    }
    if (cardTrackEl) cardTrackEl.innerHTML = '';
    if (recentEl) recentEl.innerHTML = skel.recent;
    if (topCatEl) topCatEl.innerHTML = skel.categories;
  } else {
    if (errorEl) errorEl.classList.add('hidden');

    // Layer 3: Signature Monthly Hero
    if (heroContentEl) {
      heroContentEl.innerHTML = buildHomeHeroHtml(m, ym);
    }

    // 1-Line Installment Meta Chip (only if active/upcoming)
    if (instChipEl) {
      if (m.currInstCount > 0 || m.nextInstCount > 0 || m.futureInstSum > 0) {
        const parts = [];
        if (m.currInstCount > 0) {
          parts.push(`진행 할부 <strong>${formatKRW(m.currInstSum)}</strong>`);
        }
        if (m.nextInstCount > 0) {
          parts.push(`다음 달 예정 <strong>${formatKRW(m.nextInstSum)}</strong>`);
        }
        if (m.futureInstSum > 0) {
          parts.push(`이후 잔여 <strong>${formatKRW(m.futureInstSum)}</strong>`);
        }
        instChipEl.innerHTML = `
          <span class="home-inst-tag">할부</span>
          <span class="home-inst-text">${parts.join('<span class="home-inst-sep">·</span>')}</span>
        `;
        instChipEl.classList.remove('hidden');
      } else {
        instChipEl.classList.add('hidden');
        instChipEl.innerHTML = '';
      }
    }

    // Layer 6: Card & Payment Method Accordion
    if (cardTrackEl) {
      cardTrackEl.innerHTML = buildHomeCardTrackingHtml(m, ym, isDark);
    }

    // Layer 7 Left (Mobile Top): Recent Expenses (max 3 by default, expandable up to 5)
    if (recentEl) {
      if (m.recentExpenses.length === 0) {
        recentEl.innerHTML = `
          <div class="home-empty-box">
            <span class="home-empty-icon">${ACTION_SVGS.folderEmpty}</span>
            <span>내역 없음</span>
          </div>
        `;
      } else {
        const recentExpanded = Boolean(state.homeRecentExpanded);
        const visibleRecent = recentExpanded
          ? m.recentExpenses
          : m.recentExpenses.slice(0, 3);
        const rowsHtml = visibleRecent
          .map((row) => {
            const e = row.expense;
            const theme = getCategoryTheme(e.category1 || '기타');
            const pal = computeLedgerPalette(row.ledgerColor, isDark);
            const expYm = String(e.datetime || '').slice(0, 7) || ym;
            const instMonths = Number(e.installmentMonths || 1);
            const instCurr = Number(e.installmentCurrent || 1);
            const instBadge =
              instMonths > 1
                ? `<span class="home-recent-inst-badge">할부 ${instCurr}/${instMonths}</span>`
                : '';

            return `
              <button
                type="button"
                class="home-recent-exp-row"
                onclick="openLedgerFromHome('${escapeJsArg(row.ledgerId)}', '${escapeJsArg(expYm)}', 'tab-expenses')"
                title="${escapeHtml(row.ledgerName)} 가계부에서 보기"
              >
                <span class="cat-svg-avatar sm" style="background:${theme.softBg}; color:${theme.color};">${theme.svg}</span>
                <span class="home-recent-exp-body">
                  <span class="home-recent-exp-title-row">
                    <strong>${escapeHtml(e.title || e.category2 || e.category1)}</strong>
                    ${instBadge}
                  </span>
                  <span class="home-recent-exp-meta">
                    <span class="home-recent-ledger-dot" style="background:${pal.accent};" aria-hidden="true"></span>
                    <span>${escapeHtml(row.ledgerName)}</span>
                    <span>·</span>
                    <span>${escapeHtml(formatShortDatetime(e.datetime))}</span>
                  </span>
                </span>
                <strong class="home-recent-exp-amt">${formatKRW(e.amount)}</strong>
              </button>
            `;
          })
          .join('');

        const moreCount = m.recentExpenses.length - 3;
        const toggleBtnHtml =
          moreCount > 0
            ? `<button type="button" class="home-recent-more-btn" onclick="toggleHomeRecentExpanded()" aria-expanded="${recentExpanded ? 'true' : 'false'}">
                <span>${recentExpanded ? '접기' : `더 보기 (${moreCount}건 더)`}</span>
                <span class="home-recent-more-chevron ${recentExpanded ? 'is-open' : ''}" aria-hidden="true">${ACTION_SVGS.chevronDown}</span>
              </button>`
            : '';

        recentEl.innerHTML = rowsHtml + toggleBtnHtml;
      }
    }

    // Layer 7 Right (Mobile Bottom): TOP 3 Categories (no rank numbers)
    if (topCatEl) {
      const top3 = m.topCategories.slice(0, 3);
      if (top3.length === 0) {
        topCatEl.innerHTML = `
          <div class="home-empty-box">
            <span class="home-empty-icon">${ACTION_SVGS.folderEmpty}</span>
            <span>내역 없음</span>
          </div>
        `;
      } else {
        const maxAmt = top3[0].amount || 1;
        topCatEl.innerHTML = top3
          .map((cat) => {
            const barWidth = Math.max(4, Math.round((cat.amount / maxAmt) * 100));
            return `
              <div class="home-top-cat-row">
                <span class="cat-svg-avatar sm" style="background:${cat.theme.softBg}; color:${cat.theme.color};">${cat.theme.svg}</span>
                <div class="home-top-cat-body">
                  <div class="home-top-cat-meta">
                    <span class="home-top-cat-name"><strong>${escapeHtml(cat.cat1)}</strong></span>
                    <span class="home-top-cat-val"><strong>${formatKRW(cat.amount)}</strong><small>${cat.pct}%</small></span>
                  </div>
                  <div class="home-top-cat-track">
                    <div class="home-top-cat-fill" style="width:${barWidth}%; background:${cat.theme.color};"></div>
                  </div>
                </div>
              </div>
            `;
          })
          .join('');
      }
    }
  }

  // Layer 5: Ledger Launcher Hub (Always rendered — uses DEFAULT_LEDGERS_FALLBACK before /api/state)
  const defaultGridEl = document.getElementById('homeDefaultLedgerGrid');
  const customSectionEl = document.getElementById('homeCustomLedgerSection');
  const customGridEl = document.getElementById('homeCustomLedgerGrid');

  const defaultItems = m.ledgerCards.filter((it) => it.isDefault);
  const customItems = m.ledgerCards.filter((it) => !it.isDefault);

  if (defaultGridEl) {
    defaultGridEl.innerHTML = defaultItems
      .map((it) => buildHomeLedgerCardHtml(it, isDark, true))
      .join('');
  }

  if (customSectionEl) {
    customSectionEl.classList.toggle('hidden', customItems.length === 0);
  }
  if (customGridEl) {
    customGridEl.innerHTML = customItems
      .map((it) => buildHomeLedgerCardHtml(it, isDark, false))
      .join('');
  }
}

window.shiftHomeMonth = function (delta) {
  const maxYm = getHomeMaxNavigableYearMonth();
  const nextYm = shiftMonth(getHomeMonth(), delta);
  if (nextYm > maxYm) return;
  state.homeMonth = nextYm;
  renderHomeDashboard();
};

window.resetHomeMonthToCurrent = function () {
  state.homeMonth = getCurrentYearMonth();
  renderHomeDashboard();
};

window.selectHomeScope = function (scope) {
  state.homeScope = scope === 'all' ? 'all' : 'default';
  renderHomeDashboard();
};

window.selectHomeCardTypeFilter = function (typeKey = 'ALL') {
  state.homeCardTypeFilter = typeKey === 'credit' || typeKey === 'check' ? typeKey : 'ALL';
  renderHomeDashboard();
};

window.toggleHomeCardExpanded = function () {
  state.homeCardExpanded = !state.homeCardExpanded;
  renderHomeDashboard();
};

window.toggleHomeRecentExpanded = function () {
  state.homeRecentExpanded = !state.homeRecentExpanded;
  renderHomeDashboard();
};

window.openLedgerFromHome = async function (ledgerId, targetMonth = '', targetTab = 'tab-expenses') {
  const resolvedMonth =
    targetMonth && /^\d{4}-\d{2}$/.test(targetMonth)
      ? targetMonth
      : getHomeMonth();
  await window.selectFinlogUser(ledgerId, {
    month: resolvedMonth,
    tab: targetTab || 'tab-expenses'
  });
};

window.openAllLedgersFromHome = async function (targetMonth = '', targetTab = 'tab-expenses') {
  const resolvedMonth =
    targetMonth && /^\d{4}-\d{2}$/.test(targetMonth)
      ? targetMonth
      : getHomeMonth();
  await window.selectFinlogUser(ALL_LEDGERS_KEY, {
    month: resolvedMonth,
    tab: targetTab || 'tab-expenses'
  });
};

window.handleHomeHeroPaneKeydown = function (e, targetMonth = '', targetTab = 'tab-expenses') {
  if (!e || (e.key !== 'Enter' && e.key !== ' ')) return;
  if (e.target && e.target.closest?.('.help-tip-btn')) return;
  e.preventDefault();
  window.openAllLedgersFromHome(targetMonth, targetTab);
};

window.retryLoadHomeState = async function () {
  state.homeDataError = '';
  renderHomeDashboard();
  try {
    const db = await apiCall(`/api/state?user=${encodeURIComponent(state.currentUser || 'heehwan')}`);
    applyServerState(db);
  } catch (err) {
    state.homeDataError = err?.message || '서버 연결에 실패했습니다.';
    renderHomeDashboard();
  }
};

window.scrollHomeToTop = function () {
  window.scrollTo({ top: 0, behavior: 'smooth' });
};
