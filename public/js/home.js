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

    const lInitialAsset = assets.reduce((s, a) => s + Number(a.initialAmount || 0), 0);

    expenses.forEach((e) => {
      const amt = Number(e.amount || 0);
      const dt = String(e.datetime || '');
      const expYm = dt.slice(0, 7);
      const expDate = dt.slice(0, 10);
      const isSaving = isSavingTransfer(e);
      const isNormTransfer = isNormalTransfer(e);
      if (isNormTransfer) return;

      const instMonths = Number(e.installmentMonths || 1);
      const isInst = !isSaving && instMonths > 1;

      if (isSaving && (!ym || expYm <= ym)) {
        lSavingUpToYm += amt;
      }

      if (expYm === ym) {
        lCurrTotal += amt;
        lMonthExpCount += 1;
        if (isSaving) {
          lCurrSaving += amt;
        }
        if (isIncluded && !isSaving) {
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
        if (isIncluded && isInst) {
          currInstCount += 1;
          currInstSum += amt;
          if (e.installmentGroupId) instGroupIds.add(`${ledger.id}:${e.installmentGroupId}`);
          else instGroupIds.add(`${ledger.id}:${e.id}`);
        }
      } else if (expYm === prevYm) {
        lPrevTotal += amt;
        if (isSaving) {
          lPrevSaving += amt;
        }
      }

      if (isIncluded && isInst) {
        if (expYm === nextYm) {
          nextInstCount += 1;
          nextInstSum += amt;
        }
        if (expYm > ym) {
          futureInstSum += amt;
        }
      }

      if (isIncluded) {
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
    const lAssetBalance = lInitialAsset + lSavingUpToYm;

    if (isIncluded) {
      currTotal += lCurrTotal;
      prevTotal += lPrevTotal;
      currSaving += lCurrSaving;
      prevSaving += lPrevSaving;
      totalSavingAsset += lAssetBalance;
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

function buildHomeBanksaladCardHtml() {
  const isReady = isHomeDataReady() || Boolean(state.inboxData);
  const pendingCount = Number(state.inboxData?.counts?.pending ?? state.inboxPendingCount ?? 0);
  const badgeText = !isReady
    ? '연동됨'
    : pendingCount > 0
    ? '검수 대기'
    : '모두 확정됨';
  const badgeClass = !isReady ? 'is-neutral' : pendingCount > 0 ? 'has-pending' : 'is-done';

  return `
    <button type="button" class="home-banksalad-card" onclick="openBanksaladFromLanding()">
      <span class="home-banksalad-left">
        <span class="user-profile-avatar banksalad-avatar">${ACTION_SVGS.banksalad}</span>
        <span class="home-banksalad-texts">
          <span class="home-banksalad-title-row">
            <strong>뱅크샐러드 가계부</strong>
            <span class="user-profile-tag banksalad-badge">연동</span>
            <span class="banksalad-pending-pill ${badgeClass}">${escapeHtml(badgeText)}</span>
          </span>
        </span>
      </span>
      <span class="home-banksalad-cta inline-svg-link">
        <span>열기</span>
        ${ACTION_SVGS.chevronRight}
      </span>
    </button>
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
        const txt = item.momDiff === 0 ? '전월 동일' : `${arrow} ${Math.abs(item.momDiffPct)}%`;
        momBadgeHtml = `<span class="home-ledger-mom ${tone}">${escapeHtml(txt)}</span>`;
      } else if (item.currConsume > 0) {
        momBadgeHtml = `<span class="home-ledger-mom new">신규</span>`;
      } else {
        momBadgeHtml = `<span class="home-ledger-mom same">-</span>`;
      }
    }

    const shareVal = Math.min(100, Math.max(0, Math.round(item.sharePct || 0)));

    return `
      <button
        type="button"
        class="home-ledger-card"
        style="${styleAttr}"
        onclick="openLedgerFromHome('${escapeJsArg(ledger.id)}')"
      >
        <div class="home-ledger-card-top">
          <div class="home-ledger-identity">
            <span class="home-ledger-avatar">${getLedgerIconSvg(ledger.iconKey)}</span>
            <div class="home-ledger-name-wrap">
              <div class="home-ledger-name-row">
                <strong class="home-ledger-name">${escapeHtml(ledger.name)}</strong>
                <span class="home-ledger-tag">${escapeHtml(typeMeta.label)}</span>
              </div>
              <span class="home-ledger-desc">${escapeHtml(desc || statLine)}</span>
            </div>
          </div>
          <span class="home-ledger-arrow">${ACTION_SVGS.chevronRight}</span>
        </div>

        <div class="home-ledger-metric-row">
          ${
            isHomeDataReady()
              ? `
                <div class="home-ledger-spend-block">
                  <span class="home-ledger-metric-label">당월 순수 소비</span>
                  <strong class="home-ledger-spend">${formatKRW(item.currConsume)}</strong>
                </div>
                <div class="home-ledger-side-badges">
                  ${momBadgeHtml}
                  ${item.currSaving > 0 ? `<span class="home-ledger-saving-chip">저축 +${formatKRW(item.currSaving)}</span>` : ''}
                </div>
              `
              : `
                <div class="home-ledger-spend-block">
                  <span class="home-ledger-metric-label">당월 순수 소비</span>
                  <span class="home-skeleton-shimmer home-skel-sm"></span>
                </div>
              `
          }
        </div>

        <div class="home-ledger-progress-wrap">
          <div class="home-ledger-progress-track">
            <div class="home-ledger-progress-fill" style="width:${isHomeDataReady() ? shareVal : 0}%; background:${pal.accent};"></div>
          </div>
          <div class="home-ledger-foot">
            <span>${escapeHtml(statLine)}</span>
            <span>${isHomeDataReady() ? `비중 ${item.sharePct}%` : '불러오는 중'}</span>
          </div>
        </div>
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
            ? `${formatKRW(item.currTotal)} · ${escapeHtml(statLine)}`
            : escapeHtml(desc || statLine)
        }</span>
      </span>
      <span class="home-ledger-arrow">${ACTION_SVGS.chevronRight}</span>
    </button>
  `;
}

function buildHomeSkeletonHtml() {
  return {
    kpis: `
      <div class="home-kpi-card is-primary-kpi"><span class="home-skeleton-shimmer home-skel-label"></span><span class="home-skeleton-shimmer home-skel-val-lg"></span><span class="home-skeleton-shimmer home-skel-bar"></span></div>
      <div class="home-kpi-card"><span class="home-skeleton-shimmer home-skel-label"></span><span class="home-skeleton-shimmer home-skel-val"></span><span class="home-skeleton-shimmer home-skel-sub"></span></div>
      <div class="home-kpi-card"><span class="home-skeleton-shimmer home-skel-label"></span><span class="home-skeleton-shimmer home-skel-val"></span><span class="home-skeleton-shimmer home-skel-sub"></span></div>
      <div class="home-kpi-card"><span class="home-skeleton-shimmer home-skel-label"></span><span class="home-skeleton-shimmer home-skel-val"></span><span class="home-skeleton-shimmer home-skel-sub"></span></div>
    `,
    share: `
      <div class="hero-share-bar"><div class="hero-share-seg home-skeleton-shimmer" style="width:100%;"></div></div>
    `,
    categories: Array.from({ length: 4 })
      .map(
        () => `
        <div class="home-top-cat-row">
          <span class="home-skeleton-shimmer home-skel-icon"></span>
          <div class="home-top-cat-body"><span class="home-skeleton-shimmer home-skel-label"></span><span class="home-skeleton-shimmer home-skel-bar"></span></div>
        </div>
      `
      )
      .join(''),
    recent: Array.from({ length: 4 })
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
    currBtn.classList.toggle('hidden', ym === currYm);
  }

  // Theme Toggle Label Sync
  const homeThemeBtn = document.getElementById('homeThemeToggleBtn');
  if (homeThemeBtn) {
    homeThemeBtn.title = isDark ? '라이트 모드로 전환' : '다크 모드로 전환';
    homeThemeBtn.setAttribute('aria-label', homeThemeBtn.title);
  }

  // Conditional Banksalad Pending Strip
  const pendingStrip = document.getElementById('homeInboxPendingStrip');
  const pendingText = document.getElementById('homeInboxPendingText');
  const pendingCount = Number(state.inboxData?.counts?.pending ?? state.inboxPendingCount ?? 0);
  if (pendingStrip) {
    if (isReady && pendingCount > 0) {
      if (pendingText) {
        pendingText.textContent = '검수 대기 중인 뱅크샐러드 내역이 있어요';
      }
      pendingStrip.classList.remove('hidden');
    } else {
      pendingStrip.classList.add('hidden');
    }
  }

  const m = aggregateHomeMetrics(ym, state.homeScope);

  // Hero Header & Scope Switcher
  const heroTitleEl = document.getElementById('homeHeroTitle');
  if (heroTitleEl) {
    heroTitleEl.textContent = `${formatMonthLabel(ym)} 우리 가계 현황`;
  }
  const heroBadgeEl = document.getElementById('homeHeroCountBadge');
  if (heroBadgeEl) {
    const scopeLabel = m.effectiveScope === 'all' ? '전체' : '기본';
    heroBadgeEl.textContent = `${scopeLabel} ${m.includedLedgers.length}개`;
  }
  const scopeSwitcher = document.getElementById('homeScopeSwitcher');
  if (scopeSwitcher) {
    scopeSwitcher.classList.toggle('hidden', !m.hasCustomLedgers);
    scopeSwitcher.querySelectorAll('[data-home-scope]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.homeScope === m.effectiveScope);
    });
  }

  // Error State
  const errorEl = document.getElementById('homeErrorState');
  const cashflowEl = document.getElementById('homeCashflowStrip');
  const kpiGridEl = document.getElementById('homeKpiGrid');
  const shareEl = document.getElementById('homeLedgerShareSection');
  const instChipEl = document.getElementById('homeInstallmentChip');
  const cardTrackEl = document.getElementById('homeCardTrackingSection');
  const topCatEl = document.getElementById('homeTopCategoriesList');
  const recentEl = document.getElementById('homeRecentExpensesList');
  const recentSubEl = document.getElementById('homeRecentExpensesSub');

  if (recentSubEl) {
    recentSubEl.textContent = '';
    recentSubEl.classList.add('hidden');
  }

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
    if (cashflowEl) cashflowEl.classList.add('hidden');
    if (kpiGridEl) kpiGridEl.innerHTML = '';
    if (shareEl) shareEl.innerHTML = '';
    if (instChipEl) instChipEl.classList.add('hidden');
    if (cardTrackEl) cardTrackEl.innerHTML = '';
  } else if (!isReady) {
    if (errorEl) errorEl.classList.add('hidden');
    if (cashflowEl) cashflowEl.classList.add('hidden');
    const skel = buildHomeSkeletonHtml();
    if (kpiGridEl) kpiGridEl.innerHTML = skel.kpis;
    if (shareEl) shareEl.innerHTML = skel.share;
    if (instChipEl) instChipEl.classList.add('hidden');
    if (topCatEl) topCatEl.innerHTML = skel.categories;
    if (recentEl) recentEl.innerHTML = skel.recent;
    if (cardTrackEl) cardTrackEl.innerHTML = '';
  } else {
    if (errorEl) errorEl.classList.add('hidden');

    // Home Cashflow Strip (C1안: 이달 수입 + 순수지 + 가용액)
    if (cashflowEl) {
      cashflowEl.classList.remove('hidden');
      if (m.currIncome <= 0) {
        cashflowEl.innerHTML = `
          <div class="home-cf-main">
            <span class="home-cf-label-pill is-empty">이달 수입</span>
            <span class="home-cf-empty-text">미등록</span>
          </div>
          <button type="button" class="btn btn-sm home-cf-btn is-empty-cta" onclick="openNewExpenseModal({ txType: 'income', context: 'home', month: '${escapeJsArg(ym)}' })">
            + 기록
          </button>
        `;
      } else {
        const netTone = m.netConsume >= 0 ? 'is-ok' : 'is-over';
        const availTone = m.netTotal >= 0 ? 'is-ok' : m.netConsume >= 0 ? 'is-warn' : 'is-over';
        cashflowEl.innerHTML = `
          <div class="home-cf-main">
            <span class="home-cf-label-pill is-income">이달 수입</span>
            <strong class="home-cf-val is-income">${formatKRW(m.currIncome)}</strong>
            <span class="home-cf-sep">·</span>
            <span class="home-cf-net-group">
              <span class="home-cf-net-label">순수지</span>
              <strong class="home-cf-val ${netTone}">${formatSignedKRW(m.netConsume)}</strong>
            </span>
            <span class="home-cf-avail ${availTone}">가용 ${formatSignedKRW(m.netTotal)}</span>
          </div>
          <button type="button" class="btn btn-outline btn-sm home-cf-btn" onclick="openNewExpenseModal({ txType: 'income', context: 'home', month: '${escapeJsArg(ym)}' })">
            + 기록
          </button>
        `;
      }
    }

    // KPI 1: 순수 소비 (대표 강조: MoM + 목표 진행바 + 일평균 서브)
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
        ? `일평균 ${formatKRW(m.dailyAvgConsume)} (${m.dailyAvgBasisLabel})`
        : '예정 월 집계';

    let targetBarHtml = '';
    if (m.consumeTarget > 0) {
      const fillWidth = Math.min(100, Math.max(0, Math.round(m.budgetPct || 0)));
      const remainTxt =
        m.budgetRemain >= 0
          ? `잔여 ${formatKRW(m.budgetRemain)}`
          : `초과 +${formatKRW(Math.abs(m.budgetRemain))}`;
      targetBarHtml = `
        <div class="home-kpi-budget-wrap">
          <div class="home-kpi-budget-track">
            <div class="home-kpi-budget-fill ${m.budgetTone}" style="width:${fillWidth}%;"></div>
          </div>
          <div class="home-kpi-budget-meta">
            <span>목표 ${formatKRW(m.consumeTarget)} 대비 <strong>${m.budgetPct}%</strong></span>
            <span class="home-kpi-remain ${m.budgetTone}">${escapeHtml(remainTxt)}</span>
          </div>
        </div>
      `;
    } else {
      targetBarHtml = `
        <div class="home-kpi-sub-row">
          <span>${escapeHtml(dailyText)}</span>
          <span class="home-kpi-target-none">목표 미설정</span>
        </div>
      `;
    }

    // KPI 3: 이달 저축 (증가 시 에메랄드 긍정 톤)
    let savingSub = '전월 저축 내역 없음';
    if (m.prevSaving > 0) {
      if (m.savingDiff > 0) savingSub = `전월 대비 +${formatKRW(m.savingDiff)}`;
      else if (m.savingDiff < 0) savingSub = `전월 대비 ${formatKRW(m.savingDiff)}`;
      else savingSub = '전월과 동일';
    } else if (m.currSaving > 0) {
      savingSub = '꾸준히 적립 중';
    }

    if (kpiGridEl) {
      kpiGridEl.innerHTML = `
        <div class="home-kpi-card is-primary-kpi">
          <div class="home-kpi-head">
            <span class="home-kpi-label">순수 소비</span>
            ${momPillHtml}
          </div>
          <strong class="home-kpi-value is-primary">${formatKRW(m.currConsume)}</strong>
          ${m.consumeTarget > 0 ? `<span class="home-kpi-daily">${escapeHtml(dailyText)}</span>` : ''}
          ${targetBarHtml}
        </div>

        <div class="home-kpi-card">
          <div class="home-kpi-head">
            <span class="home-kpi-label">총 지출</span>
            <span class="home-kpi-chip neutral">저축 포함</span>
          </div>
          <strong class="home-kpi-value">${formatKRW(m.currTotal)}</strong>
          <span class="home-kpi-sub">전월 ${formatKRW(m.prevTotal)}</span>
        </div>

        <div class="home-kpi-card is-saving-kpi">
          <div class="home-kpi-head">
            <span class="home-kpi-label">이달 저축</span>
            <span class="home-kpi-chip emerald">${m.currSaving > 0 ? '적립' : '대기'}</span>
          </div>
          <strong class="home-kpi-value text-emerald">+${formatKRW(m.currSaving)}</strong>
          <span class="home-kpi-sub">${escapeHtml(savingSub)}</span>
        </div>

        <div class="home-kpi-card is-asset-kpi">
          <div class="home-kpi-head">
            <span class="home-kpi-label">총 저축 자산</span>
            <span class="home-kpi-chip violet">${m.totalAccountsCount}계좌</span>
          </div>
          <strong class="home-kpi-value home-kpi-violet">${formatKRW(m.totalSavingAsset)}</strong>
          <span class="home-kpi-sub">${escapeHtml(formatMonthLabel(ym))} 누적 기준</span>
        </div>
      `;
    }

    // Share Bar across Included Ledgers
    if (shareEl) {
      const shareBase = m.currConsume > 0 ? m.currConsume : m.currTotal;
      const nonZeroLedgers = m.ledgerCards
        .filter((it) => it.isIncluded && (m.currConsume > 0 ? it.currConsume : it.currTotal) > 0)
        .sort(
          (a, b) =>
            (m.currConsume > 0 ? b.currConsume : b.currTotal) -
            (m.currConsume > 0 ? a.currConsume : a.currTotal)
        );

      if (nonZeroLedgers.length === 0 || shareBase <= 0) {
        shareEl.innerHTML = `
          <div class="hero-share-bar"><div class="hero-share-seg home-share-empty" style="width:100%;"></div></div>
          <div class="hero-share-legend"><span class="home-share-empty-text">내역 없음</span></div>
        `;
      } else {
        const segsHtml = nonZeroLedgers
          .map((it) => {
            const val = m.currConsume > 0 ? it.currConsume : it.currTotal;
            const pal = computeLedgerPalette(it.ledger.color, isDark);
            return `<div class="hero-share-seg" style="width:${it.sharePct}%; background:${pal.accent};" title="${escapeHtml(it.ledger.name)}: ${formatKRW(val)} (${it.sharePct}%)"></div>`;
          })
          .join('');
        const legendsHtml = nonZeroLedgers
          .map((it) => {
            const val = m.currConsume > 0 ? it.currConsume : it.currTotal;
            const pal = computeLedgerPalette(it.ledger.color, isDark);
            return `
              <button type="button" class="home-share-legend-btn" onclick="openLedgerFromHome('${escapeJsArg(it.id)}')">
                <span class="color-dot" style="background:${pal.accent};"></span>
                <strong>${escapeHtml(it.ledger.name)}</strong>
                <span class="home-share-legend-amt">${formatKRW(val)}</span>
                <span class="home-share-legend-pct" style="color:${pal.text};">${it.sharePct}%</span>
              </button>
            `;
          })
          .join('');
        shareEl.innerHTML = `
          <div class="hero-share-bar">${segsHtml}</div>
          <div class="hero-share-legend home-share-legend">${legendsHtml}</div>
        `;
      }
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

    // Card & Payment Method Tracking Section
    if (cardTrackEl) {
      const ct = m.cardTracking || { paymentSummary: {}, totalCardTracked: 0, cardItems: [] };
      const ps = ct.paymentSummary || {};
      const registeredCardsCount = getCardsList().length;
      const pmTotal = (ps.card?.amount || 0) + (ps.cash?.amount || 0) + (ps.unspecified?.amount || 0);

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

      let cardsBodyHtml = '';
      if (ct.cardItems.length === 0) {
        cardsBodyHtml = `
          <div class="home-empty-box home-card-empty-box">
            <span class="home-empty-icon">${ACTION_SVGS.cardSm}</span>
            <span>등록된 카드 없음</span>
            <button type="button" class="btn btn-primary btn-sm" onclick="openCardManageModal({ openForm: true })">+ 카드 등록</button>
          </div>
        `;
      } else if (filteredCardItems.length === 0) {
        cardsBodyHtml = `
          <div class="home-empty-box home-card-empty-box">
            <span class="home-empty-icon">${ACTION_SVGS.cardSm}</span>
            <span>해당 종류 카드 없음</span>
          </div>
        `;
      } else {
        cardsBodyHtml = `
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

      cardTrackEl.innerHTML = `
        <div class="home-card-tracking-head">
          <div class="home-card-tracking-title-group">
            <span class="home-card-tracking-icon">${ACTION_SVGS.cardSm}</span>
            <h2 class="home-section-title">카드 · 결제수단</h2>
            <span class="count-pill">${registeredCardsCount}장 · ${formatKRW(ct.totalCardTracked)}</span>
          </div>
          <div class="home-card-tracking-controls">
            <div class="slide-view-switcher card-type-filter-switcher" id="homeCardTypeFilter" role="group" aria-label="카드 종류">
              <button type="button" class="slide-pill-btn ${cardTypeFilter === 'ALL' ? 'active' : ''}" onclick="selectHomeCardTypeFilter('ALL')">전체</button>
              <button type="button" class="slide-pill-btn ${cardTypeFilter === 'credit' ? 'active' : ''}" onclick="selectHomeCardTypeFilter('credit')">신용</button>
              <button type="button" class="slide-pill-btn ${cardTypeFilter === 'check' ? 'active' : ''}" onclick="selectHomeCardTypeFilter('check')">체크</button>
            </div>
            <button type="button" class="btn btn-outline btn-sm" onclick="openCardManageModal()">카드 관리</button>
          </div>
        </div>
        <div class="home-pm-summary-row">${chipsHtml}</div>
        ${cardsBodyHtml}
      `;
    }

    // TOP 5 Categories (Pure CSS Bars)
    if (topCatEl) {
      if (m.topCategories.length === 0) {
        topCatEl.innerHTML = `
          <div class="home-empty-box">
            <span class="home-empty-icon">${ACTION_SVGS.folderEmpty}</span>
            <span>내역 없음</span>
          </div>
        `;
      } else {
        const maxAmt = m.topCategories[0].amount || 1;
        topCatEl.innerHTML = m.topCategories
          .map((cat, idx) => {
            const barWidth = Math.max(4, Math.round((cat.amount / maxAmt) * 100));
            return `
              <div class="home-top-cat-row">
                <span class="home-top-cat-rank">${idx + 1}</span>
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

    // Recent 5 Expenses (clickable → corresponding ledger & month)
    if (recentEl) {
      if (m.recentExpenses.length === 0) {
        recentEl.innerHTML = `
          <div class="home-empty-box">
            <span class="home-empty-icon">${ACTION_SVGS.folderEmpty}</span>
            <span>내역 없음</span>
          </div>
        `;
      } else {
        recentEl.innerHTML = m.recentExpenses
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
            const pmBadgeHtml = typeof formatExpensePaymentBadgeHtml === 'function' ? formatExpensePaymentBadgeHtml(e) : '';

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
                    <span class="home-recent-ledger-pill" style="background:${pal.soft}; color:${pal.text}; border-color:${pal.border};">${escapeHtml(row.ledgerName)}</span>
                    ${pmBadgeHtml}
                    <span>${escapeHtml(formatShortDatetime(e.datetime))}</span>
                    <span>·</span>
                    <span>${escapeHtml(e.category1 || '기타')}</span>
                  </span>
                </span>
                <strong class="home-recent-exp-amt">${formatKRW(e.amount)}</strong>
              </button>
            `;
          })
          .join('');
      }
    }
  }

  // Ledger Selection Hub (Always rendered — uses DEFAULT_LEDGERS_FALLBACK before /api/state)
  const defaultGridEl = document.getElementById('homeDefaultLedgerGrid');
  const customGridEl = document.getElementById('homeCustomLedgerGrid');
  const banksaladSlotEl = document.getElementById('homeBanksaladSlot');
  const hubMetaEl = document.getElementById('homeLedgerHubMeta');

  const defaultItems = m.ledgerCards.filter((it) => it.isDefault);
  const customItems = m.ledgerCards.filter((it) => !it.isDefault);

  if (hubMetaEl) {
    hubMetaEl.textContent =
      customItems.length > 0
        ? `기본 ${defaultItems.length}개 · 목적별 ${customItems.length}개`
        : `기본 ${defaultItems.length}개`;
  }

  if (defaultGridEl) {
    defaultGridEl.innerHTML = defaultItems
      .map((it) => buildHomeLedgerCardHtml(it, isDark, true))
      .join('');
  }

  if (customGridEl) {
    const customHtml = customItems
      .map((it) => buildHomeLedgerCardHtml(it, isDark, false))
      .join('');
    const addCardHtml = `
      <button type="button" id="homeCreateLedgerBtn" class="home-add-ledger-card" onclick="openCreateLedgerModal({ fromLanding: true })">
        <span class="home-add-ledger-icon">${ACTION_SVGS.plus}</span>
        <span>새 가계부 만들기</span>
      </button>
    `;
    customGridEl.innerHTML = customHtml + addCardHtml;
  }

  if (banksaladSlotEl) {
    banksaladSlotEl.innerHTML = buildHomeBanksaladCardHtml();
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
