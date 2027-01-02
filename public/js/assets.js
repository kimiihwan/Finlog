const ASSET_TYPE_ICON_KEY_MAP = {
  '예금/비상금': 'shield',
  '정기적금': 'coin',
  '자유적금': 'piggy',
  '주택청약': 'home',
  '주식/ETF': 'chart',
  '연금저축': 'gift',
  '기타자산': 'card'
};

const INVEST_DEFAULT_ASSET_TYPES = ['주식/ETF', '연금저축'];

function getAssetTypeSvg(type = '') {
  const iconKey = ASSET_TYPE_ICON_KEY_MAP[type];
  if (iconKey && FINLOG_ICON_MAP[iconKey]) {
    return FINLOG_ICON_MAP[iconKey];
  }
  return ACTION_SVGS.bank;
}

function formatDateDot(dateStr = '') {
  const clean = String(dateStr || '').slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(clean)) return '';
  return clean.replace(/-/g, '.');
}

function parseLocalDate(dateStr = '') {
  const clean = String(dateStr || '').slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(clean)) return null;
  const [y, m, d] = clean.split('-').map(Number);
  return new Date(y, m - 1, d);
}

function getDiffMonthsInclusive(startDateStr, endDateOrYm) {
  const startYm = String(startDateStr || '').slice(0, 7);
  const endYm = String(endDateOrYm || '').slice(0, 7);
  if (!/^\d{4}-\d{2}$/.test(startYm) || !/^\d{4}-\d{2}$/.test(endYm)) return 0;
  const [sy, sm] = startYm.split('-').map(Number);
  const [ey, em] = endYm.split('-').map(Number);
  return (ey - sy) * 12 + (em - sm) + 1;
}

function getMaturityBadgeInfo(maturityDate = '') {
  const target = parseLocalDate(maturityDate);
  if (!target) return null;
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const diffDays = Math.round((target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
  const remainingMonths = Math.max(0, Math.ceil(diffDays / 30.4375));
  if (diffDays < 0) {
    return { text: '만기 완료', statusClass: 'is-done', diffDays, remainingMonths: 0 };
  }
  if (diffDays === 0) {
    return { text: 'D-Day', statusClass: 'is-soon', diffDays: 0, remainingMonths: 0 };
  }
  return {
    text: `D-${diffDays}`,
    statusClass: diffDays <= 30 ? 'is-soon' : '',
    diffDays,
    remainingMonths
  };
}

function findAssetByIdAndOwner(id, ownerKey = '') {
  if (!id) return null;
  const resolvedOwner = ownerKey && ownerKey !== ALL_LEDGERS_KEY ? ownerKey : '';
  return (
    state.assets.find((a) => a.id === id && (!resolvedOwner || a._ownerKey === resolvedOwner)) ||
    state.assets.find((a) => a.id === id) ||
    null
  );
}

function getReturnSumUpTo(asset, upToYm = '', excludeYm = '') {
  if (!asset || !asset.isInvestment) return 0;
  const mr = asset.monthlyReturns && typeof asset.monthlyReturns === 'object' ? asset.monthlyReturns : {};
  let sum = 0;
  Object.entries(mr).forEach(([k, v]) => {
    if (excludeYm && k === excludeYm) return;
    if (upToYm && k > upToYm) return;
    sum += Number(v || 0);
  });
  return sum;
}

function getAccountPrincipalUpTo(assetId, ownerKey, upToYm = '') {
  const expenses = Array.isArray(state.expenses) ? state.expenses : [];
  const resolvedOwner = ownerKey && ownerKey !== ALL_LEDGERS_KEY ? ownerKey : '';
  let sum = 0;
  expenses.forEach((e) => {
    if (!isSavingTransfer(e)) return;
    if (e.linkedAssetId !== assetId) return;
    if (resolvedOwner && e._ownerKey && e._ownerKey !== resolvedOwner) return;
    const expYm = (e.datetime || '').slice(0, 7);
    if (upToYm && expYm > upToYm) return;
    sum += Number(e.amount || 0);
  });
  return sum;
}

// Compute current savings & investment evaluation per account id (as of upToYm)
function getAccountAccumulationMap(upToYm = state.selectedMonth) {
  const map = {};
  state.assets.forEach((a) => {
    const isInvestment = Boolean(a.isInvestment);
    const cumulativeReturn = getReturnSumUpTo(a, upToYm);
    const hasMonthReturn =
      isInvestment &&
      a.monthlyReturns &&
      typeof a.monthlyReturns === 'object' &&
      Object.prototype.hasOwnProperty.call(a.monthlyReturns, upToYm);
    const monthReturn = hasMonthReturn ? Number(a.monthlyReturns[upToYm]) : null;
    map[a.id] = {
      asset: a,
      principal: 0,
      savingSum: 0,
      monthSavingSum: 0,
      savingCount: 0,
      earliestTxDate: '',
      effectiveFirstDepositDate: a.firstDepositDate || '',
      isInvestment,
      cumulativeReturn,
      monthReturn,
      evaluatedAmount: cumulativeReturn,
      totalAmount: cumulativeReturn,
      returnRatePct: null,
      monthlyTarget: Math.max(0, Number(a.monthlyTarget || 0)),
      isMonthlyGoalActive: false,
      monthlyGoalPct: null,
      targetAmount: Math.max(0, Number(a.targetAmount || 0)),
      targetGoalPct: null,
      maturityInfo: getMaturityBadgeInfo(a.maturityDate)
    };
  });

  state.expenses
    .filter((e) => isSavingTransfer(e))
    .forEach((e) => {
      const expYm = (e.datetime || '').slice(0, 7);
      if (upToYm && expYm > upToYm) return;
      const amt = Number(e.amount || 0);
      const isCurrMonth = expYm === upToYm;
      const txDate = String(e.datetime || '').slice(0, 10);
      if (e.linkedAssetId && map[e.linkedAssetId]) {
        const entry = map[e.linkedAssetId];
        entry.principal += amt;
        entry.savingSum += amt;
        entry.savingCount += 1;
        if (!e.isLegacyInitial && isCurrMonth) {
          entry.monthSavingSum += amt;
        }
        if (/^\d{4}-\d{2}-\d{2}$/.test(txDate)) {
          if (!entry.earliestTxDate || txDate < entry.earliestTxDate) {
            entry.earliestTxDate = txDate;
          }
        }
      }
    });

  Object.values(map).forEach((entry) => {
    const a = entry.asset;
    entry.effectiveFirstDepositDate = a.firstDepositDate || entry.earliestTxDate || '';
    entry.evaluatedAmount = entry.principal + entry.cumulativeReturn;
    entry.totalAmount = entry.evaluatedAmount;
    entry.returnRatePct =
      entry.principal > 0
        ? Math.round((entry.cumulativeReturn / entry.principal) * 1000) / 10
        : null;

    const firstYm = entry.effectiveFirstDepositDate ? entry.effectiveFirstDepositDate.slice(0, 7) : '';
    const matYm = a.maturityDate ? String(a.maturityDate).slice(0, 7) : '';
    entry.isMonthlyGoalActive =
      entry.monthlyTarget > 0 &&
      (!firstYm || !upToYm || firstYm <= upToYm) &&
      (!matYm || !upToYm || matYm >= upToYm);
    entry.monthlyGoalPct = entry.isMonthlyGoalActive
      ? Math.round((entry.monthSavingSum / entry.monthlyTarget) * 1000) / 10
      : null;

    // Final target progress MUST be based on principal
    entry.targetGoalPct =
      entry.targetAmount > 0
        ? Math.round((entry.principal / entry.targetAmount) * 1000) / 10
        : null;
  });

  return map;
}

function getReturnToneClass(val) {
  const n = Number(val || 0);
  if (n > 0) return 'is-plus';
  if (n < 0) return 'is-minus';
  return 'is-flat';
}

// 4. Assets Accumulation & Investment Tab
function renderAssetsTab() {
  const ym = state.selectedMonth || getCurrentYearMonth();
  const monthNum = Number(String(ym).split('-')[1] || 0);
  const allSavingExpenses = state.expenses
    .filter((e) => isSavingTransfer(e))
    .sort((a, b) => (b.datetime || '').localeCompare(a.datetime || ''));

  const savingExpenses = allSavingExpenses.filter(
    (e) => !ym || (e.datetime || '').slice(0, 7) <= ym
  );

  const accMap = getAccountAccumulationMap(ym);
  let unlinkedSavingSum = 0;
  let unlinkedMonthSavingSum = 0;
  savingExpenses.forEach((e) => {
    if (!e.linkedAssetId || !accMap[e.linkedAssetId]) {
      const amt = Number(e.amount || 0);
      unlinkedSavingSum += amt;
      if (!e.isLegacyInitial && (e.datetime || '').slice(0, 7) === ym) {
        unlinkedMonthSavingSum += amt;
      }
    }
  });

  const totalAccountPrincipal = Object.values(accMap).reduce((s, info) => s + info.principal, 0);
  const totalPrincipalAsset = totalAccountPrincipal + unlinkedSavingSum;
  const totalInvestReturn = Object.values(accMap).reduce((s, info) => s + info.cumulativeReturn, 0);
  const totalEvalAsset = totalPrincipalAsset + totalInvestReturn;

  const currMonthSaving = savingExpenses
    .filter((e) => !e.isLegacyInitial && (e.datetime || '').slice(0, 7) === ym)
    .reduce((s, e) => s + Number(e.amount || 0), 0);

  let activeMonthlyTargetSum = 0;
  let activeMonthlyActualSum = 0;
  let hasAnyMonthReturn = false;
  let monthReturnSum = 0;

  Object.values(accMap).forEach((info) => {
    if (info.isMonthlyGoalActive) {
      activeMonthlyTargetSum += info.monthlyTarget;
      activeMonthlyActualSum += info.monthSavingSum;
    }
    if (info.isInvestment && info.monthReturn !== null) {
      hasAnyMonthReturn = true;
      monthReturnSum += info.monthReturn;
    }
  });

  const hasAnyInvestment = state.assets.some((a) => Boolean(a.isInvestment));

  // Hero KPIs
  const heroTotalEl = document.getElementById('assetHeroTotal');
  if (heroTotalEl) heroTotalEl.textContent = formatKRW(totalEvalAsset);
  const heroPrincipalEl = document.getElementById('assetHeroPrincipalSum');
  if (heroPrincipalEl) heroPrincipalEl.textContent = formatKRW(totalPrincipalAsset);
  const heroMonthSavingEl = document.getElementById('assetHeroMonthSaving');
  if (heroMonthSavingEl) heroMonthSavingEl.textContent = `+${formatKRW(currMonthSaving)}`;

  const monthGoalSubEl = document.getElementById('assetHeroMonthGoalSub');
  if (monthGoalSubEl) {
    if (activeMonthlyTargetSum > 0) {
      const pct = Math.round((activeMonthlyActualSum / activeMonthlyTargetSum) * 1000) / 10;
      monthGoalSubEl.textContent = `목표 ${formatKRW(activeMonthlyTargetSum)} · ${pct}%`;
      monthGoalSubEl.classList.remove('hidden');
    } else {
      monthGoalSubEl.textContent = '';
      monthGoalSubEl.classList.add('hidden');
    }
  }

  const returnChipEl = document.getElementById('assetHeroReturnChip');
  const returnSumEl = document.getElementById('assetHeroReturnSum');
  const monthReturnSubEl = document.getElementById('assetHeroMonthReturnSub');
  if (returnChipEl && returnSumEl) {
    returnChipEl.classList.toggle('hidden', !hasAnyInvestment);
    if (hasAnyInvestment) {
      returnChipEl.classList.remove('emerald', 'rose', 'neutral');
      returnChipEl.classList.add(
        totalInvestReturn > 0 ? 'emerald' : totalInvestReturn < 0 ? 'rose' : 'neutral'
      );
      returnSumEl.textContent = formatSignedKRW(totalInvestReturn);
      if (monthReturnSubEl) {
        monthReturnSubEl.textContent = hasAnyMonthReturn
          ? `${monthNum}월 ${formatSignedKRW(monthReturnSum)}`
          : `${monthNum}월 미입력`;
      }
    }
  }

  const isAllMode = typeof isAllLedgersMode === 'function' && isAllLedgersMode();

  // Build share entries with 0-clamping for share % denominator (prevents negative values breaking donut/bar)
  const rawShareEntries = state.assets.map((a, idx) => {
    const info = accMap[a.id];
    return {
      id: a.id,
      name: a.name,
      rawName: a.rawName || a.name,
      type: a.type,
      memo: a.memo,
      ownerKey: a._ownerKey || state.currentUser,
      ownerLabel: a._ownerLabel || getLedgerLabel(a._ownerKey || state.currentUser),
      ownerColor: a._ownerColor || getLedgerById(a._ownerKey || state.currentUser)?.color || '#4f46e5',
      principal: info.principal,
      cumulativeReturn: info.cumulativeReturn,
      monthReturn: info.monthReturn,
      returnRatePct: info.returnRatePct,
      isInvestment: info.isInvestment,
      effectiveFirstDepositDate: info.effectiveFirstDepositDate,
      maturityDate: a.maturityDate || '',
      maturityInfo: info.maturityInfo,
      monthlyTarget: info.monthlyTarget,
      isMonthlyGoalActive: info.isMonthlyGoalActive,
      monthlyGoalPct: info.monthlyGoalPct,
      amount: info.evaluatedAmount,
      targetAmount: info.targetAmount,
      targetGoalPct: info.targetGoalPct,
      monthSavingSum: info.monthSavingSum,
      pct: 0,
      color: CHART_COLORS[idx % CHART_COLORS.length]
    };
  });

  if (unlinkedSavingSum > 0) {
    rawShareEntries.push({
      id: 'UNLINKED',
      name: '미지정 저축',
      rawName: '미지정 저축',
      type: '미지정',
      memo: '',
      ownerKey: state.currentUser,
      ownerLabel: '',
      ownerColor: '#94a3b8',
      principal: unlinkedSavingSum,
      cumulativeReturn: 0,
      monthReturn: null,
      returnRatePct: null,
      isInvestment: false,
      effectiveFirstDepositDate: '',
      maturityDate: '',
      maturityInfo: null,
      monthlyTarget: 0,
      isMonthlyGoalActive: false,
      monthlyGoalPct: null,
      amount: unlinkedSavingSum,
      targetAmount: 0,
      targetGoalPct: null,
      monthSavingSum: unlinkedMonthSavingSum,
      pct: 0,
      color: '#94a3b8'
    });
  }

  const shareDenominator = rawShareEntries.reduce((s, e) => s + Math.max(0, e.amount), 0);
  const shareEntries = rawShareEntries.map((entry) => ({
    ...entry,
    pct:
      shareDenominator > 0 && entry.amount > 0
        ? Math.round((Math.max(0, entry.amount) / shareDenominator) * 1000) / 10
        : 0
  }));

  // Case A vs Case B empty state visibility
  const isCaseAEmpty = state.assets.length === 0 && savingExpenses.length === 0;
  const nonZeroEntries = [...shareEntries].filter((e) => e.amount > 0).sort((a, b) => b.amount - a.amount);
  const shareBarSection = document.querySelector('#tab-assets .total-share-bar-section');
  const analyticsGridEl = document.querySelector('#tab-assets .analytics-grid-2');

  if (shareBarSection) {
    shareBarSection.classList.toggle('hidden', isCaseAEmpty || nonZeroEntries.length <= 1);
  }
  if (analyticsGridEl) {
    analyticsGridEl.classList.toggle('hidden', isCaseAEmpty);
  }

  // Render Top Hero Multi-Account Share Bar & Legend
  const shareBarEl = document.getElementById('heroAccountShareBar');
  const shareLegendEl = document.getElementById('heroAccountShareLegend');
  if (shareBarEl && shareLegendEl) {
    if (nonZeroEntries.length === 0) {
      shareBarEl.innerHTML = `<div class="hero-share-seg" style="width:100%; background:var(--border-color);"></div>`;
      shareLegendEl.innerHTML = `<span style="color:var(--text-muted);">보유 자산 내역 없음</span>`;
    } else {
      shareBarEl.innerHTML = nonZeroEntries
        .map(
          (item) => `
          <div class="hero-share-seg" style="width:${item.pct}%; background:${item.color};" title="${escapeHtml(item.name)}: ${formatKRW(item.amount)} (${item.pct}%)"></div>
        `
        )
        .join('');

      shareLegendEl.innerHTML = nonZeroEntries
        .map(
          (item) => `
          <span class="hero-legend-item">
            <span class="color-dot" style="background:${item.color}"></span>
            <strong>${escapeHtml(item.name)}</strong>
            <span class="hero-legend-pct">${item.pct}%</span>
          </span>
        `
        )
        .join('');
    }
  }

  // Render 3-tier Account Cards
  const cardsContainer = document.getElementById('assetCardsList');
  let cardsHtml = shareEntries
    .map((item) => {
      const isSelected = state.selectedAccountFilter === item.id;
      const isUnlinked = item.id === 'UNLINKED';
      const unlinkedTip =
        isUnlinked && typeof helpTipHtml === 'function'
          ? helpTipHtml('연결 계좌가 없는 기존 저축 내역입니다. 계좌 추가 후 아래 내역을 눌러 연결하세요.')
          : '';
      const ownerTagHtml =
        isAllMode && !isUnlinked
          ? `<span class="ledger-origin-tag"><span class="ledger-origin-dot" style="background:${escapeHtml(item.ownerColor)};" aria-hidden="true"></span><span>${escapeHtml(item.ownerLabel)}</span></span>`
          : '';
      const maturityBadgeHtml =
        !isUnlinked && item.maturityInfo
          ? `<span class="account-maturity-badge ${item.maturityInfo.statusClass}">${escapeHtml(item.maturityInfo.text)}</span>`
          : '';

      const subParts = [];
      if (item.effectiveFirstDepositDate) {
        subParts.push(`첫 납입 ${formatDateDot(item.effectiveFirstDepositDate)}`);
      }
      if (item.memo) {
        subParts.push(item.memo);
      }
      const headSubHtml = subParts.length
        ? `<p class="account-head-sub">${escapeHtml(subParts.join(' · '))}</p>`
        : '';

      const safeId = escapeJsArg(item.id);
      const safeOwner = escapeJsArg(item.ownerKey || state.currentUser);

      // Tier 2: Main amount
      const rateSuffix =
        item.principal > 0 && item.returnRatePct !== null
          ? ` (${item.returnRatePct > 0 ? '+' : ''}${item.returnRatePct}%)`
          : '';
      const cumRetTone = getReturnToneClass(item.cumulativeReturn);
      const tier2Html = item.isInvestment
        ? `
          <div class="account-total-highlight is-invest">
            <div class="account-total-row">
              <strong class="account-total-value">${formatKRW(item.amount)}</strong>
              ${item.monthSavingSum > 0 ? `<span class="account-month-saving-pill">이달 +${formatKRW(item.monthSavingSum)}</span>` : ''}
            </div>
            <div class="account-invest-sub">
              원금 <strong>${formatKRW(item.principal)}</strong>
              <span>·</span>
              누적 <strong class="${cumRetTone}">${formatSignedKRW(item.cumulativeReturn)}${escapeHtml(rateSuffix)}</strong>
            </div>
          </div>
        `
        : `
          <div class="account-total-highlight">
            <strong class="account-total-value">${formatKRW(item.amount)}</strong>
            ${item.monthSavingSum > 0 ? `<span class="account-month-saving-pill">이달 +${formatKRW(item.monthSavingSum)}</span>` : ''}
          </div>
        `;

      // Tier 3: Conditional tracking stack
      const trackBlocks = [];

      if (!isUnlinked && item.isMonthlyGoalActive) {
        const pct = item.monthlyGoalPct || 0;
        const barW = Math.min(100, Math.max(pct > 0 ? 3 : 0, Math.round(pct)));
        const isDone = item.monthSavingSum >= item.monthlyTarget;
        const remain = Math.max(0, item.monthlyTarget - item.monthSavingSum);
        trackBlocks.push(`
          <div class="account-monthly-goal-box ${isDone ? 'is-done' : ''}">
            <div class="account-track-meta">
              <span>${monthNum}월 목표 ${formatKRW(item.monthlyTarget)}</span>
              <strong>${isDone ? `<span class="inline-goal-done">${ACTION_SVGS.check} 달성 ${pct}%</span>` : `${formatKRW(item.monthSavingSum)} · 잔여 ${formatKRW(remain)}`}</strong>
            </div>
            <div class="account-goal-bar">
              <div class="account-goal-fill is-monthly ${isDone ? 'is-done' : ''}" style="width:${barW}%;"></div>
            </div>
          </div>
        `);
      }

      if (!isUnlinked && (item.targetAmount > 0 || item.maturityDate)) {
        if (item.targetAmount > 0) {
          const pct = item.targetGoalPct || 0;
          const barW = Math.min(100, Math.max(pct > 0 ? 3 : 0, Math.round(pct)));
          const isDone = item.principal >= item.targetAmount;
          const remain = Math.max(0, item.targetAmount - item.principal);
          const matText = item.maturityDate ? `만기 ${formatDateDot(item.maturityDate)} · ` : '';
          trackBlocks.push(`
            <div class="account-final-goal-box">
              <div class="account-track-meta">
                <span>${escapeHtml(matText)}원금 목표 ${formatKRW(item.targetAmount)}</span>
                <strong>${pct}% ${isDone ? `<span class="inline-goal-done">${ACTION_SVGS.trophy} 달성</span>` : `(잔여 ${formatKRW(remain)})`}</strong>
              </div>
              <div class="account-goal-bar">
                <div class="account-goal-fill" style="width:${barW}%;"></div>
              </div>
            </div>
          `);
        } else {
          trackBlocks.push(`
            <div class="account-final-goal-box is-date-only">
              <div class="account-track-meta">
                <span>만기일</span>
                <strong>${escapeHtml(formatDateDot(item.maturityDate))}${item.maturityInfo ? ` (${escapeHtml(item.maturityInfo.text)})` : ''}</strong>
              </div>
            </div>
          `);
        }
      }

      if (!isUnlinked && item.isInvestment) {
        const hasMonthRet = item.monthReturn !== null;
        const retTone = hasMonthRet ? getReturnToneClass(item.monthReturn) : 'is-empty';
        const retLabel = hasMonthRet ? formatSignedKRW(item.monthReturn) : '미입력 · 눌러서 기록';
        trackBlocks.push(`
          <button type="button" class="account-return-strip ${retTone}" onclick="event.stopPropagation(); openAssetReturnModal('${safeId}', '${safeOwner}')">
            <span class="return-strip-label">${monthNum}월 투자 수익</span>
            <strong class="return-strip-value">${escapeHtml(retLabel)}</strong>
          </button>
        `);
      }

      const tier3Html = trackBlocks.length
        ? `<div class="account-track-stack">${trackBlocks.join('')}</div>`
        : '';

      const actionsHtml = !isUnlinked
        ? `
          <div class="account-card-actions" onclick="event.stopPropagation()">
            <button type="button" class="account-card-action-btn primary" onclick="openQuickDepositForAsset('${safeId}', '${safeOwner}')">+ 납입 기록</button>
            ${
              item.isInvestment
                ? `<button type="button" class="account-card-action-btn" onclick="openAssetReturnModal('${safeId}', '${safeOwner}')">월별 수익</button>`
                : ''
            }
          </div>
        `
        : '';

      return `
        <div class="account-card-rich ${isSelected ? 'selected' : ''} ${isUnlinked ? 'is-unlinked' : ''}" onclick="selectAccountFilter('${safeId}')">
          <div class="account-card-head">
            <div class="account-head-left">
              <div class="cat-svg-avatar sm" style="background:${item.color}18; color:${item.color};">
                ${getAssetTypeSvg(item.type)}
              </div>
              <div class="account-head-texts">
                <div class="account-head-title-row">
                  <span class="asset-item-name">${escapeHtml(item.name)}</span>
                  ${unlinkedTip}
                  <span class="kpi-badge">${escapeHtml(item.type)}</span>
                  ${ownerTagHtml}
                  ${maturityBadgeHtml}
                </div>
                ${headSubHtml}
              </div>
            </div>

            <div class="account-head-right" onclick="event.stopPropagation()">
              <span class="account-share-badge-lg">${item.pct}%</span>
              ${
                !isUnlinked
                  ? `
                <button type="button" class="action-icon-btn" title="수정" onclick="startEditAsset('${safeId}', '${safeOwner}')">${ACTION_SVGS.edit}</button>
                <button type="button" class="action-icon-btn del" title="삭제" onclick="deleteAsset('${safeId}', '${safeOwner}')">${ACTION_SVGS.del}</button>
              `
                  : ''
              }
            </div>
          </div>

          ${tier2Html}
          ${tier3Html}
          ${actionsHtml}
        </div>
      `;
    })
    .join('');

  if (!cardsHtml) {
    cardsHtml = `
      <div class="empty-feed-state asset-empty-compact" style="grid-column: 1 / -1;">
        <div class="cat-svg-avatar sm" style="background:var(--user-accent-soft, #eef2ff); color:var(--user-accent-text, #4f46e5);">
          ${ACTION_SVGS.bank}
        </div>
        <div class="asset-empty-text">등록된 자산 계좌 없음</div>
        <button type="button" class="btn btn-primary btn-sm" onclick="openNewAssetModal()">+ 계좌 추가</button>
      </div>
    `;
  }
  cardsContainer.innerHTML = cardsHtml;

  // Sync chart mode switcher visibility
  const chartSwitcher = document.getElementById('assetChartModeSwitcher');
  if (!hasAnyInvestment) {
    state.assetChartMode = 'growth';
  }
  if (chartSwitcher) {
    chartSwitcher.classList.toggle('hidden', !hasAnyInvestment);
    chartSwitcher.querySelectorAll('[data-asset-chart-mode]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.assetChartMode === state.assetChartMode);
    });
  }

  if (!isCaseAEmpty) {
    renderAccountFilteredSavingsTable(savingExpenses, accMap, unlinkedSavingSum, totalEvalAsset, shareEntries);
    renderAccountSharePieChart(shareEntries, totalEvalAsset, shareDenominator);
    renderAssetGrowthOrReturnsChart(allSavingExpenses, hasAnyInvestment);
  }
}

window.selectAccountFilter = function (filterVal) {
  if (state.selectedAccountFilter === filterVal && filterVal !== 'ALL') {
    state.selectedAccountFilter = 'ALL';
  } else {
    state.selectedAccountFilter = filterVal;
  }
  renderAssetsTab();
};

window.selectAssetChartMode = function (mode) {
  const hasAnyInvestment = state.assets.some((a) => Boolean(a.isInvestment));
  state.assetChartMode = mode === 'returns' && hasAnyInvestment ? 'returns' : 'growth';
  renderAssetsTab();
};

function renderAccountFilteredSavingsTable(savingExpenses, accMap, unlinkedSavingSum, totalEvalAsset, shareEntries = []) {
  const pillsEl = document.getElementById('accountFilterPills');
  const bannerEl = document.getElementById('selectedAccountSummaryBanner');
  const assetNameMap = new Map(state.assets.map((a) => [a.id, a.name]));
  const assetTypeMap = new Map(state.assets.map((a) => [a.id, a.type]));
  const sharePctMap = new Map(shareEntries.map((s) => [s.id, s.pct]));

  if (
    state.selectedAccountFilter !== 'ALL' &&
    state.selectedAccountFilter !== 'UNLINKED' &&
    !accMap[state.selectedAccountFilter]
  ) {
    state.selectedAccountFilter = 'ALL';
  }

  let pillsHtml = `
    <button type="button" class="acc-pill-btn ${state.selectedAccountFilter === 'ALL' ? 'active' : ''}" onclick="selectAccountFilter('ALL')">
      전체 (100%)
    </button>
  `;

  const isAllMode = typeof isAllLedgersMode === 'function' && isAllLedgersMode();
  state.assets.forEach((a) => {
    const pct = sharePctMap.get(a.id) ?? 0;
    const active = state.selectedAccountFilter === a.id;
    const ownerPrefix = isAllMode && a._ownerLabel ? `${escapeHtml(a._ownerLabel)} · ` : '';
    pillsHtml += `
      <button type="button" class="acc-pill-btn ${active ? 'active' : ''}" onclick="selectAccountFilter('${escapeJsArg(a.id)}')">
        ${ownerPrefix}${escapeHtml(a.name)} (${pct}%)
      </button>
    `;
  });

  if (unlinkedSavingSum > 0) {
    const pct = sharePctMap.get('UNLINKED') ?? 0;
    const active = state.selectedAccountFilter === 'UNLINKED';
    pillsHtml += `
      <button type="button" class="acc-pill-btn ${active ? 'active' : ''}" onclick="selectAccountFilter('UNLINKED')">
        미지정 (${pct}%)
      </button>
    `;
  }
  pillsEl.innerHTML = pillsHtml;

  let filteredRecords = savingExpenses;
  if (state.selectedAccountFilter === 'ALL') {
    const totalPrincipal = Object.values(accMap).reduce((s, info) => s + info.principal, 0) + unlinkedSavingSum;
    const totalReturn = Object.values(accMap).reduce((s, info) => s + info.cumulativeReturn, 0);
    const hasInv = state.assets.some((a) => Boolean(a.isInvestment));
    const subParts = [`누적 원금 ${formatKRW(totalPrincipal)}`];
    if (hasInv) {
      subParts.push(`누적 수익 ${formatSignedKRW(totalReturn)}`);
    }
    bannerEl.innerHTML = `
      <div>
        <strong>전체 자산</strong>
        <span class="banner-sub-meta">${escapeHtml(subParts.join(' · '))}</span>
      </div>
      <div class="banner-total-accent saving">${formatKRW(totalEvalAsset)} (100%)</div>
    `;
  } else if (state.selectedAccountFilter === 'UNLINKED') {
    filteredRecords = savingExpenses.filter((e) => !e.linkedAssetId || !accMap[e.linkedAssetId]);
    const pct = sharePctMap.get('UNLINKED') ?? 0;
    bannerEl.innerHTML = `
      <div>
        <strong>미지정 저축</strong>
        <span class="banner-sub-meta">누적 원금 ${formatKRW(unlinkedSavingSum)}</span>
      </div>
      <div class="banner-total-accent saving">${formatKRW(unlinkedSavingSum)} (${pct}%)</div>
    `;
  } else {
    const info = accMap[state.selectedAccountFilter];
    const pct = sharePctMap.get(info.asset.id) ?? 0;
    filteredRecords = savingExpenses.filter((e) => e.linkedAssetId === state.selectedAccountFilter);
    const subParts = [];
    if (info.effectiveFirstDepositDate) {
      subParts.push(`첫 납입 ${formatDateDot(info.effectiveFirstDepositDate)}`);
    }
    subParts.push(`누적 원금 ${formatKRW(info.principal)}`);
    if (info.isInvestment) {
      subParts.push(`누적 수익 ${formatSignedKRW(info.cumulativeReturn)}`);
    }
    const safeId = escapeJsArg(info.asset.id);
    const safeOwner = escapeJsArg(info.asset._ownerKey || state.currentUser);
    bannerEl.innerHTML = `
      <div class="selected-banner-info">
        <strong>${escapeHtml(info.asset.name)}</strong>
        <span class="banner-sub-meta">${escapeHtml(subParts.join(' · '))}</span>
      </div>
      <div class="selected-banner-right">
        <div class="banner-total-accent primary">${formatKRW(info.evaluatedAmount)} (${pct}%)</div>
        <button type="button" class="btn btn-outline btn-xs" onclick="openAssetBackfillModal('${safeId}', '${safeOwner}')">과거 납입 등록</button>
      </div>
    `;
  }

  const savingTbody = document.getElementById('savingRecordsTableBody');
  if (filteredRecords.length === 0) {
    savingTbody.innerHTML = `<tr><td colspan="4" class="text-center saving-empty-cell">내역 없음</td></tr>`;
  } else {
    savingTbody.innerHTML = filteredRecords
      .map((e) => {
        const linkedName =
          e.linkedAssetId && assetNameMap.has(e.linkedAssetId)
            ? assetNameMap.get(e.linkedAssetId)
            : '미지정';
        const linkedType = e.linkedAssetId && assetTypeMap.has(e.linkedAssetId)
          ? assetTypeMap.get(e.linkedAssetId)
          : '';
        const ownerKeyArg = escapeJsArg(e._ownerKey || state.currentUser);
        const ownerTagHtml = isAllMode
          ? `<span class="ledger-origin-tag"><span class="ledger-origin-dot" style="background:${escapeHtml(e._ownerColor || getLedgerById(e._ownerKey)?.color || '#4f46e5')};" aria-hidden="true"></span><span>${escapeHtml(e._ownerLabel || getLedgerLabel(e._ownerKey))}</span></span>`
          : '';
        const legacyBadge = e.isLegacyInitial ? `<span class="saving-legacy-badge">초기 잔액</span>` : '';
        return `
          <tr class="clickable-row" style="cursor:pointer;" onclick="startEditExpense('${escapeJsArg(e.id)}', '${ownerKeyArg}')" title="클릭하여 납입 내역 수정">
            <td class="saving-row-date">${escapeHtml(formatShortDatetime(e.datetime))}</td>
            <td>
              <div class="saving-row-title-wrap">
                <span class="saving-row-title">${escapeHtml(e.title)}</span>
                ${legacyBadge}
              </div>
              <div class="saving-row-sub saving-row-sub-with-origin">${ownerTagHtml}<span>${escapeHtml(e.category2)}</span></div>
            </td>
            <td><span class="account-badge-inline">${getAssetTypeSvg(linkedType)}<span>${escapeHtml(linkedName)}</span></span></td>
            <td class="text-right saving-row-amount">+${formatKRW(e.amount)}</td>
          </tr>
        `;
      })
      .join('');
  }
}

function renderAccountSharePieChart(shareEntries, totalEvalAsset, shareDenominator = 0) {
  const sorted = [...shareEntries].sort((a, b) => b.amount - a.amount);
  const listEl = document.getElementById('accountShareBreakdownList');
  const activeFilter = state.selectedAccountFilter || 'ALL';
  const selectedEntry =
    activeFilter !== 'ALL' ? sorted.find((s) => s.id === activeFilter) || null : null;

  const centerLabelEl = document.getElementById('accountShareCenterLabel');
  const centerValueEl = document.getElementById('accountShareCenterValue');
  const centerPctEl = document.getElementById('accountShareCenterPct');

  if (selectedEntry) {
    if (centerLabelEl) centerLabelEl.textContent = selectedEntry.name;
    if (centerValueEl) centerValueEl.textContent = formatKRW(selectedEntry.amount);
    if (centerPctEl) centerPctEl.textContent = `비중 ${selectedEntry.pct}%`;
  } else {
    const activeEntries = sorted.filter((s) => s.amount > 0);
    const activeRealAccounts = activeEntries.filter((s) => s.id !== 'UNLINKED');
    const isUnlinkedOnly = activeRealAccounts.length === 0 && activeEntries.length === 1 && activeEntries[0].id === 'UNLINKED';
    if (centerLabelEl) centerLabelEl.textContent = isUnlinkedOnly ? '미지정 저축' : '전체 자산';
    if (centerValueEl) centerValueEl.textContent = formatKRW(totalEvalAsset);
    if (centerPctEl) {
      centerPctEl.textContent = isUnlinkedOnly
        ? '미지정 · 100%'
        : activeEntries.length > 0
        ? `${activeEntries.length}계좌 · 100%`
        : '0%';
    }
  }

  if (sorted.length === 0 || (shareDenominator === 0 && totalEvalAsset === 0)) {
    listEl.innerHTML = `<div class="saving-empty-cell" style="font-size:13px; padding:16px;">내역 없음</div>`;
  } else {
    listEl.innerHTML = sorted
      .map((item) => {
        const isSelected = activeFilter === item.id;
        const isDimmed = activeFilter !== 'ALL' && !isSelected;
        const barW = item.amount > 0 ? Math.min(100, Math.max(4, item.pct)) : 0;
        return `
          <div class="breakdown-item clickable asset-share-item ${isSelected ? 'active' : ''} ${isDimmed ? 'dimmed' : ''}" onclick="selectAccountFilter('${escapeJsArg(item.id)}')">
            <div class="asset-share-row-top">
              <div class="breakdown-left">
                <span class="color-dot" style="background:${item.color}"></span>
                <strong>${escapeHtml(item.name)}</strong>
              </div>
              <div class="breakdown-right">
                <span class="asset-share-amt">${formatKRW(item.amount)}</span>
                <span class="breakdown-pct">${item.pct}%</span>
              </div>
            </div>
            <div class="asset-share-mini-track">
              <div class="asset-share-mini-fill" style="width:${barW}%; background:${item.color};"></div>
            </div>
          </div>
        `;
      })
      .join('');
  }

  const canvasEl = document.getElementById('accountSharePieChart');
  const ctx = canvasEl.getContext('2d');
  const isDark = isDarkModeActive();
  const donutBorderColor = isDark ? '#1e293b' : '#ffffff';
  const emptyRingColor = isDark ? '#334155' : '#e2e8f0';
  const hasData = sorted.some((s) => s.amount > 0);
  const nextLabels = hasData ? sorted.map((i) => i.name) : ['없음'];
  const nextData = hasData ? sorted.map((i) => Math.max(0, i.amount)) : [1];
  const nextBgColors = hasData
    ? sorted.map((i) => (activeFilter !== 'ALL' && activeFilter !== i.id ? i.color + '38' : i.color))
    : [emptyRingColor];
  const formatShareTooltip = (context) => {
    if (!hasData) return '내역 없음';
    const item = sorted[context.dataIndex];
    return item ? ` ${item.name}: ${formatKRW(item.amount)} (${item.pct}%)` : '';
  };
  const handleAssetDonutClick = (_evt, elements) => {
    if (!hasData || !elements || !elements.length) {
      if (activeFilter !== 'ALL') {
        window.selectAccountFilter('ALL');
      }
      return;
    }
    const clickedItem = sorted[elements[0].index];
    if (clickedItem) {
      window.selectAccountFilter(clickedItem.id);
    }
  };

  if (accountSharePieChartInstance && accountSharePieChartInstance.canvas === canvasEl) {
    accountSharePieChartInstance.data.labels = nextLabels;
    accountSharePieChartInstance.data.datasets[0].data = nextData;
    accountSharePieChartInstance.data.datasets[0].backgroundColor = nextBgColors;
    accountSharePieChartInstance.data.datasets[0].borderColor = donutBorderColor;
    accountSharePieChartInstance.options.onClick = handleAssetDonutClick;
    accountSharePieChartInstance.options.plugins.tooltip.callbacks.label = formatShareTooltip;
    accountSharePieChartInstance.update();
    return;
  }

  if (accountSharePieChartInstance) accountSharePieChartInstance.destroy();

  accountSharePieChartInstance = new Chart(ctx, {
    type: 'doughnut',
    data: {
      labels: nextLabels,
      datasets: [
        {
          data: nextData,
          backgroundColor: nextBgColors,
          borderWidth: 2.5,
          borderRadius: 4,
          borderColor: donutBorderColor,
          hoverOffset: 7
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      animation: { duration: 280 },
      cutout: '64%',
      onClick: handleAssetDonutClick,
      plugins: {
        legend: { display: false },
        tooltip: {
          callbacks: {
            label: formatShareTooltip
          }
        }
      }
    }
  });
}

function renderAssetGrowthOrReturnsChart(allSavingExpenses, hasAnyInvestment) {
  const mode = state.assetChartMode === 'returns' && hasAnyInvestment ? 'returns' : 'growth';
  const titleEl = document.getElementById('assetGrowthChartTitle');
  const canvasEl = document.getElementById('assetGrowthChart');
  if (!canvasEl) return;
  const ctx = canvasEl.getContext('2d');
  const isDark = isDarkModeActive();
  const accentHex = getCurrentUserAccentHex();
  const gridColor = isDark ? 'rgba(148, 163, 184, 0.14)' : 'rgba(226, 232, 240, 0.8)';
  const tickColor = isDark ? '#94a3b8' : '#64748b';
  const principalLineColor = isDark ? '#94a3b8' : '#64748b';

  const formatYTick = (val) => {
    const abs = Math.abs(val);
    if (abs >= 10000) return Math.round(val / 10000).toLocaleString() + '만';
    return val.toLocaleString();
  };

  if (mode === 'returns') {
    const selectedFilter = state.selectedAccountFilter || 'ALL';
    const selectedAsset =
      selectedFilter !== 'ALL' && selectedFilter !== 'UNLINKED'
        ? state.assets.find((a) => a.id === selectedFilter && a.isInvestment)
        : null;
    const targetAssets = selectedAsset
      ? [selectedAsset]
      : state.assets.filter((a) => Boolean(a.isInvestment));

    if (titleEl) {
      titleEl.textContent = selectedAsset
        ? `월별 투자 수익 · ${selectedAsset.name}`
        : '월별 투자 수익 (전체)';
    }

    const retMonthMap = {};
    targetAssets.forEach((a) => {
      const mr = a.monthlyReturns && typeof a.monthlyReturns === 'object' ? a.monthlyReturns : {};
      Object.entries(mr).forEach(([k, v]) => {
        if (!/^\d{4}-\d{2}$/.test(k)) return;
        retMonthMap[k] = (retMonthMap[k] || 0) + Number(v || 0);
      });
    });

    const months = Object.keys(retMonthMap).sort();
    if (months.length === 0) {
      months.push(state.selectedMonth || getCurrentYearMonth());
      retMonthMap[months[0]] = 0;
    }

    const labels = months.map((ym) => formatMonthLabel(ym));
    const retData = months.map((ym) => retMonthMap[ym] || 0);
    const barColors = retData.map((v) =>
      v > 0
        ? isDark
          ? '#34d399'
          : '#10b981'
        : v < 0
        ? isDark
          ? '#fb7185'
          : '#f43f5e'
        : isDark
        ? '#475569'
        : '#cbd5e1'
    );

    if (assetGrowthChartInstance) assetGrowthChartInstance.destroy();
    assetGrowthChartInstance = new Chart(ctx, {
      type: 'bar',
      data: {
        labels,
        datasets: [
          {
            label: '월별 투자 수익',
            data: retData,
            backgroundColor: barColors,
            borderRadius: 6,
            barThickness: 26
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        animation: { duration: 260 },
        scales: {
          x: {
            grid: { display: false },
            ticks: { color: tickColor }
          },
          y: {
            grid: { color: gridColor },
            ticks: {
              color: tickColor,
              callback: formatYTick
            }
          }
        },
        plugins: {
          legend: { display: false },
          tooltip: {
            callbacks: {
              label: (c) => ` 월별 수익: ${formatSignedKRW(c.raw)}`
            }
          }
        }
      }
    });
    return;
  }

  // Growth mode
  if (titleEl) {
    titleEl.textContent = '월별 자산 추이';
  }

  const monthPrincipalMap = {};
  const monthDepositBarMap = {};
  const monthReturnMap = {};
  const allMonthsSet = new Set();
  const upToYm = state.selectedMonth || '';

  allSavingExpenses.forEach((e) => {
    const ym = (e.datetime || '').slice(0, 7);
    if (!ym || (upToYm && ym > upToYm)) return;
    const amt = Number(e.amount || 0);
    allMonthsSet.add(ym);
    monthPrincipalMap[ym] = (monthPrincipalMap[ym] || 0) + amt;
    // Exclude migration initial balance from monthly deposit bar
    if (!e.isLegacyInitial) {
      monthDepositBarMap[ym] = (monthDepositBarMap[ym] || 0) + amt;
    }
  });

  if (hasAnyInvestment) {
    state.assets.forEach((a) => {
      if (!a.isInvestment) return;
      const mr = a.monthlyReturns && typeof a.monthlyReturns === 'object' ? a.monthlyReturns : {};
      Object.entries(mr).forEach(([k, v]) => {
        if (!/^\d{4}-\d{2}$/.test(k)) return;
        if (upToYm && k > upToYm) return;
        allMonthsSet.add(k);
        monthReturnMap[k] = (monthReturnMap[k] || 0) + Number(v || 0);
      });
    });
  }

  const months = Array.from(allMonthsSet).sort();
  if (months.length === 0) {
    months.push(state.selectedMonth || getCurrentYearMonth());
  }

  let runningPrincipal = 0;
  let runningReturn = 0;
  const labels = [];
  const evalSeries = [];
  const principalSeries = [];
  const monthlySavingData = [];

  months.forEach((ym) => {
    runningPrincipal += monthPrincipalMap[ym] || 0;
    runningReturn += monthReturnMap[ym] || 0;
    labels.push(formatMonthLabel(ym));
    principalSeries.push(runningPrincipal);
    evalSeries.push(runningPrincipal + runningReturn);
    monthlySavingData.push(monthDepositBarMap[ym] || 0);
  });

  const datasets = hasAnyInvestment
    ? [
        {
          type: 'line',
          label: '누적 평가액',
          data: evalSeries,
          borderColor: accentHex,
          backgroundColor: accentHex + '1a',
          borderWidth: 2.5,
          tension: 0.25,
          fill: true,
          yAxisID: 'y'
        },
        {
          type: 'line',
          label: '누적 원금',
          data: principalSeries,
          borderColor: principalLineColor,
          backgroundColor: 'transparent',
          borderWidth: 2,
          borderDash: [5, 4],
          tension: 0.25,
          fill: false,
          pointRadius: 2.5,
          yAxisID: 'y'
        },
        {
          type: 'bar',
          label: '월 납입',
          data: monthlySavingData,
          backgroundColor: '#10b981',
          borderRadius: 6,
          barThickness: 22,
          yAxisID: 'y'
        }
      ]
    : [
        {
          type: 'line',
          label: '누적 자산',
          data: principalSeries,
          borderColor: accentHex,
          backgroundColor: accentHex + '1f',
          borderWidth: 2.5,
          tension: 0.25,
          fill: true,
          yAxisID: 'y'
        },
        {
          type: 'bar',
          label: '월 납입',
          data: monthlySavingData,
          backgroundColor: '#10b981',
          borderRadius: 6,
          barThickness: 24,
          yAxisID: 'y'
        }
      ];

  if (assetGrowthChartInstance) assetGrowthChartInstance.destroy();

  assetGrowthChartInstance = new Chart(ctx, {
    type: 'bar',
    data: {
      labels,
      datasets
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      animation: { duration: 280 },
      scales: {
        x: {
          grid: { display: false },
          ticks: { color: tickColor }
        },
        y: {
          beginAtZero: true,
          grid: { color: gridColor },
          ticks: {
            color: tickColor,
            callback: formatYTick
          }
        }
      },
      plugins: {
        legend: {
          labels: { color: tickColor }
        },
        tooltip: {
          callbacks: {
            label: (c) => ` ${c.dataset.label}: ${formatKRW(c.raw)}`
          }
        }
      }
    }
  });
}

// === Asset Create / Edit Modal ===
function resetAssetForm() {
  const isAllMode = typeof isAllLedgersMode === 'function' && isAllLedgersMode();
  const ledgers = getLedgersList();
  const defaultOwner = isAllMode ? ledgers[0]?.id || 'heehwan' : state.currentUser;
  const formEl = document.getElementById('assetForm');
  if (formEl) {
    formEl.dataset.ownerKey = defaultOwner;
  }
  const ownerRow = document.getElementById('assetOwnerLedgerRow');
  const ownerSel = document.getElementById('assetOwnerLedger');
  if (ownerSel) {
    ownerSel.innerHTML = ledgers
      .map((l) => `<option value="${escapeHtml(l.id)}">${escapeHtml(l.name)}</option>`)
      .join('');
    ownerSel.value = defaultOwner;
  }
  if (ownerRow) {
    ownerRow.classList.toggle('hidden', !isAllMode);
  }
  const setVal = (id, val) => {
    const el = document.getElementById(id);
    if (el) el.value = val;
  };
  setVal('assetId', '');
  setVal('assetName', '');
  setVal('assetType', '예금/비상금');
  setVal('assetFirstDepositDate', getTodayDateStr());
  setVal('assetMonthlyTarget', '');
  setVal('assetMaturityDate', '');
  setVal('assetTargetAmount', '');
  setVal('assetMemo', '');

  const isInvEl = document.getElementById('assetIsInvestment');
  if (isInvEl) isInvEl.checked = false;
  state.assetIsInvestmentManual = false;

  const afterBackfillChk = document.getElementById('assetOpenBackfillAfterSave');
  if (afterBackfillChk) afterBackfillChk.checked = false;
  document.getElementById('assetOpenBackfillRow')?.classList.add('hidden');
  document.getElementById('openBackfillFromEditBtn')?.classList.add('hidden');

  const titleEl = document.getElementById('assetFormTitle');
  if (titleEl) titleEl.textContent = '저축·투자 계좌 등록';
  const submitBtn = document.getElementById('assetSubmitBtn');
  if (submitBtn) submitBtn.textContent = '저장';

  updateAssetGoalSuggestion();
  syncAssetOpenBackfillRow();
  closeAllCustomSelects();
  if (typeof closeCustomDatePicker === 'function') closeCustomDatePicker();
  syncAllCustomSelects();
  if (typeof syncAllCustomDatePickers === 'function') syncAllCustomDatePickers();
}

window.openNewAssetModal = function () {
  resetAssetForm();
  const modal = document.getElementById('assetModal');
  if (modal) modal.classList.remove('hidden');
  setTimeout(() => {
    document.getElementById('assetName')?.focus();
  }, 40);
};

window.closeAssetModal = function () {
  closeAllCustomSelects();
  if (typeof closeCustomDatePicker === 'function') closeCustomDatePicker();
  const modal = document.getElementById('assetModal');
  if (modal) modal.classList.add('hidden');
};

window.startEditAsset = function (id, ownerKey = state.currentUser) {
  const asset = findAssetByIdAndOwner(id, ownerKey);
  if (!asset) return;

  const formEl = document.getElementById('assetForm');
  const exactOwner = asset._ownerKey || ownerKey || state.currentUser;
  const isAllMode = typeof isAllLedgersMode === 'function' && isAllLedgersMode();
  if (formEl) formEl.dataset.ownerKey = exactOwner;
  document.getElementById('assetOwnerLedgerRow')?.classList.add('hidden');

  const setVal = (elId, val) => {
    const el = document.getElementById(elId);
    if (el) el.value = val;
  };
  setVal('assetId', asset.id);
  setVal('assetName', asset.rawName || asset.name);
  setVal('assetType', asset.type || '예금/비상금');
  setVal('assetFirstDepositDate', asset.firstDepositDate || '');
  const mTarget = Number(asset.monthlyTarget || 0);
  setVal('assetMonthlyTarget', mTarget > 0 ? formatCommaNumber(mTarget) : '');
  setVal('assetMaturityDate', asset.maturityDate || '');
  const tAmt = Number(asset.targetAmount || 0);
  setVal('assetTargetAmount', tAmt > 0 ? formatCommaNumber(tAmt) : '');
  setVal('assetMemo', asset.memo || '');

  const isInvEl = document.getElementById('assetIsInvestment');
  if (isInvEl) isInvEl.checked = Boolean(asset.isInvestment);
  state.assetIsInvestmentManual = true;

  document.getElementById('assetOpenBackfillRow')?.classList.add('hidden');
  document.getElementById('openBackfillFromEditBtn')?.classList.remove('hidden');

  const ownerSuffix = isAllMode ? ` · ${asset._ownerLabel || getLedgerLabel(exactOwner)}` : '';
  const titleEl = document.getElementById('assetFormTitle');
  if (titleEl) titleEl.textContent = `계좌 수정${ownerSuffix}`;
  const submitBtn = document.getElementById('assetSubmitBtn');
  if (submitBtn) submitBtn.textContent = '저장';

  updateAssetGoalSuggestion();
  syncAllCustomSelects();
  if (typeof syncAllCustomDatePickers === 'function') syncAllCustomDatePickers();
  document.getElementById('assetModal')?.classList.remove('hidden');
  setTimeout(() => {
    document.getElementById('assetName')?.focus();
  }, 40);
};

window.updateAssetGoalSuggestion = function () {
  const bar = document.getElementById('assetGoalSuggestBar');
  if (!bar) return;
  const firstDate = document.getElementById('assetFirstDepositDate')?.value || '';
  const maturityDate = document.getElementById('assetMaturityDate')?.value || '';
  const monthlyTarget = parseCommaNumber(document.getElementById('assetMonthlyTarget')?.value || '');

  if (!firstDate || !maturityDate || monthlyTarget <= 0 || maturityDate < firstDate) {
    bar.classList.add('hidden');
    bar.innerHTML = '';
    return;
  }

  const months = getDiffMonthsInclusive(firstDate, maturityDate);
  if (months <= 0) {
    bar.classList.add('hidden');
    bar.innerHTML = '';
    return;
  }

  const suggested = months * monthlyTarget;
  bar.classList.remove('hidden');
  bar.innerHTML = `
    <span class="goal-suggest-text">${months}개월 × ${formatKRW(monthlyTarget)} = <strong>${formatKRW(suggested)}</strong></span>
    <button type="button" class="btn btn-outline btn-xs" onclick="applySuggestedAssetGoal(${suggested})">목표액 적용</button>
  `;
};

window.applySuggestedAssetGoal = function (amount) {
  const inp = document.getElementById('assetTargetAmount');
  if (!inp) return;
  inp.value = formatCommaNumber(Math.round(Number(amount) || 0));
  showToast('예상 최종 목표 금액이 적용되었습니다.');
};

window.syncAssetOpenBackfillRow = function () {
  const row = document.getElementById('assetOpenBackfillRow');
  const id = document.getElementById('assetId')?.value || '';
  const firstDate = document.getElementById('assetFirstDepositDate')?.value || '';
  if (!row) return;
  const isNew = !id;
  const isPast = Boolean(firstDate && firstDate.slice(0, 7) < getCurrentYearMonth());
  const shouldShow = isNew && isPast;
  row.classList.toggle('hidden', !shouldShow);
  if (!shouldShow) {
    const chk = document.getElementById('assetOpenBackfillAfterSave');
    if (chk) chk.checked = false;
  }
};

window.openQuickDepositForAsset = function (id, ownerKey = state.currentUser) {
  const asset = findAssetByIdAndOwner(id, ownerKey);
  if (!asset) return;
  const accMap = getAccountAccumulationMap(state.selectedMonth);
  const info = accMap[asset.id];
  const remainMonthly =
    info && info.monthlyTarget > 0
      ? Math.max(0, info.monthlyTarget - info.monthSavingSum)
      : 0;
  if (typeof openNewExpenseModal === 'function') {
    openNewExpenseModal({
      txType: 'saving',
      context: 'ledger',
      month: state.selectedMonth,
      presetLinkedAssetId: asset.id,
      presetAmount: remainMonthly,
      presetOwnerKey: asset._ownerKey || ownerKey || state.currentUser
    });
  }
};

// === Asset Backfill Modal ===
window.openAssetBackfillModal = function (id, ownerKey = state.currentUser) {
  const asset = findAssetByIdAndOwner(id, ownerKey);
  if (!asset) return;
  const exactOwner = asset._ownerKey || ownerKey || state.currentUser;
  state.backfillModalAssetId = asset.id;
  state.backfillModalOwnerKey = exactOwner;
  state.backfillMode = 'monthly';

  const badgeEl = document.getElementById('backfillAccountBadge');
  if (badgeEl) {
    const ownerLabel =
      typeof isAllLedgersMode === 'function' && isAllLedgersMode()
        ? ` · ${escapeHtml(asset._ownerLabel || getLedgerLabel(exactOwner))}`
        : '';
    badgeEl.innerHTML = `<span class="asset-modal-badge-icon">${getAssetTypeSvg(asset.type)}</span><strong>${escapeHtml(asset.rawName || asset.name)}</strong><span class="kpi-badge">${escapeHtml(asset.type)}</span><span class="asset-modal-badge-meta">${ownerLabel}</span>`;
  }

  const prevYm = getPrevMonth(getCurrentYearMonth());
  const defaultStart = asset.firstDepositDate || `${prevYm}-01`;
  const startInp = document.getElementById('backfillStartDate');
  const endInp = document.getElementById('backfillEndMonth');
  const mAmtInp = document.getElementById('backfillMonthlyAmount');
  const skipChk = document.getElementById('backfillSkipExisting');
  const sDateInp = document.getElementById('backfillSingleDate');
  const sAmtInp = document.getElementById('backfillSingleAmount');
  const sTitleInp = document.getElementById('backfillSingleTitle');

  if (startInp) startInp.value = defaultStart;
  if (endInp) endInp.value = prevYm;
  if (mAmtInp) {
    const mt = Number(asset.monthlyTarget || 0);
    mAmtInp.value = mt > 0 ? formatCommaNumber(mt) : '';
  }
  if (skipChk) skipChk.checked = true;
  if (sDateInp) sDateInp.value = defaultStart;
  if (sAmtInp) sAmtInp.value = '';
  if (sTitleInp) sTitleInp.value = `${asset.rawName || asset.name} 기납입 합계`;

  if (typeof syncAllCustomDatePickers === 'function') syncAllCustomDatePickers();
  window.setBackfillMode('monthly');
  document.getElementById('assetBackfillModal')?.classList.remove('hidden');
};

window.closeAssetBackfillModal = function () {
  if (typeof closeCustomDatePicker === 'function') closeCustomDatePicker();
  document.getElementById('assetBackfillModal')?.classList.add('hidden');
  state.backfillModalAssetId = '';
  state.backfillModalOwnerKey = '';
};

window.setBackfillMode = function (mode) {
  state.backfillMode = mode === 'single' ? 'single' : 'monthly';
  const switcher = document.getElementById('backfillModeSwitcher');
  if (switcher) {
    switcher.querySelectorAll('[data-backfill-mode]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.backfillMode === state.backfillMode);
    });
  }
  document.getElementById('backfillMonthlyPane')?.classList.toggle('hidden', state.backfillMode !== 'monthly');
  document.getElementById('backfillSinglePane')?.classList.toggle('hidden', state.backfillMode !== 'single');
  window.updateBackfillPreview();
};

function getExistingSavingMonthsForAsset(assetId, ownerKey) {
  const set = new Set();
  const resolvedOwner = ownerKey && ownerKey !== ALL_LEDGERS_KEY ? ownerKey : '';
  (state.expenses || []).forEach((e) => {
    if (!isSavingTransfer(e)) return;
    if (e.linkedAssetId !== assetId) return;
    if (resolvedOwner && e._ownerKey && e._ownerKey !== resolvedOwner) return;
    const ym = String(e.datetime || '').slice(0, 7);
    if (/^\d{4}-\d{2}$/.test(ym)) set.add(ym);
  });
  return set;
}

window.updateBackfillPreview = function () {
  const box = document.getElementById('backfillPreviewBox');
  if (!box) return;
  const assetId = state.backfillModalAssetId;
  const ownerKey = state.backfillModalOwnerKey;

  if (state.backfillMode === 'single') {
    const dateVal = document.getElementById('backfillSingleDate')?.value || '';
    const amount = parseCommaNumber(document.getElementById('backfillSingleAmount')?.value || '');
    if (!dateVal || amount <= 0) {
      box.className = 'asset-backfill-preview is-muted';
      box.textContent = '납입일과 총 기납입 금액을 입력하면 미리보기가 표시됩니다.';
      return;
    }
    box.className = 'asset-backfill-preview';
    box.innerHTML = `<strong>${escapeHtml(formatDateDot(dateVal))}</strong> 기준 <strong>${formatKRW(amount)}</strong> 1건으로 등록됩니다.`;
    return;
  }

  const startDate = document.getElementById('backfillStartDate')?.value || '';
  const endMonth = document.getElementById('backfillEndMonth')?.value || '';
  const monthlyAmount = parseCommaNumber(document.getElementById('backfillMonthlyAmount')?.value || '');
  const skipExisting = Boolean(document.getElementById('backfillSkipExisting')?.checked);

  if (!startDate || !endMonth) {
    box.className = 'asset-backfill-preview is-muted';
    box.textContent = '시작일과 종료 월을 선택하세요.';
    return;
  }
  const startYm = startDate.slice(0, 7);
  if (endMonth < startYm) {
    box.className = 'asset-backfill-preview is-warn';
    box.textContent = '종료 월은 시작일보다 빠를 수 없습니다.';
    return;
  }
  const totalMonths = getDiffMonthsInclusive(startYm, endMonth);
  if (totalMonths > 120) {
    box.className = 'asset-backfill-preview is-warn';
    box.textContent = `최대 120개월까지만 일괄 등록할 수 있습니다. (현재 ${totalMonths}개월)`;
    return;
  }

  const existingSet = getExistingSavingMonthsForAsset(assetId, ownerKey);
  let willCreate = 0;
  let willSkip = 0;
  let cursor = startYm;
  for (let i = 0; i < totalMonths; i++) {
    if (skipExisting && existingSet.has(cursor)) {
      willSkip += 1;
    } else {
      willCreate += 1;
    }
    cursor = shiftMonth(cursor, 1);
  }

  const sumAmt = willCreate * monthlyAmount;
  box.className = 'asset-backfill-preview';
  if (monthlyAmount <= 0) {
    box.innerHTML = `총 <strong>${totalMonths}개월</strong> 범위 · 생성 예정 <strong>${willCreate}건</strong>${willSkip > 0 ? ` (중복 건너뛰기 ${willSkip}개월)` : ''}`;
  } else {
    box.innerHTML = `총 <strong>${willCreate}건</strong> 생성${willSkip > 0 ? ` · 기존 ${willSkip}개월 건너뜀` : ''} · 합계 <strong>${formatKRW(sumAmt)}</strong>`;
  }
};

// === Asset Monthly Investment Return Modal ===
window.openAssetReturnModal = function (id, ownerKey = state.currentUser, targetYm = '') {
  const asset = findAssetByIdAndOwner(id, ownerKey);
  if (!asset || !asset.isInvestment) return;
  const exactOwner = asset._ownerKey || ownerKey || state.currentUser;
  const resolvedYm =
    targetYm && /^\d{4}-\d{2}$/.test(targetYm)
      ? targetYm
      : state.selectedMonth || getCurrentYearMonth();

  state.returnModalAssetId = asset.id;
  state.returnModalOwnerKey = exactOwner;
  state.returnModalYm = resolvedYm;

  const badgeEl = document.getElementById('returnAccountBadge');
  if (badgeEl) {
    const ownerLabel =
      typeof isAllLedgersMode === 'function' && isAllLedgersMode()
        ? ` · ${escapeHtml(asset._ownerLabel || getLedgerLabel(exactOwner))}`
        : '';
    badgeEl.innerHTML = `<span class="asset-modal-badge-icon">${getAssetTypeSvg(asset.type)}</span><strong>${escapeHtml(asset.rawName || asset.name)}</strong><span class="kpi-badge">${escapeHtml(asset.type)}</span><span class="asset-modal-badge-meta">${ownerLabel}</span>`;
  }

  document.getElementById('valuationCalcPanel')?.classList.add('hidden');
  const valInp = document.getElementById('valuationCurrentInput');
  if (valInp) valInp.value = '';

  syncReturnModalContent();
  document.getElementById('assetReturnModal')?.classList.remove('hidden');
  setTimeout(() => {
    document.getElementById('returnAmountInput')?.focus();
  }, 40);
};

window.closeAssetReturnModal = function () {
  document.getElementById('assetReturnModal')?.classList.add('hidden');
  state.returnModalAssetId = '';
  state.returnModalOwnerKey = '';
  state.returnModalYm = '';
};

window.shiftReturnModalMonth = function (delta) {
  if (!state.returnModalYm) return;
  state.returnModalYm = shiftMonth(state.returnModalYm, delta);
  syncReturnModalContent();
};

window.setReturnSign = function (sign) {
  state.returnSign = sign === 'minus' ? 'minus' : 'plus';
  const switcher = document.getElementById('returnSignSwitcher');
  if (switcher) {
    switcher.querySelectorAll('[data-return-sign]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.returnSign === state.returnSign);
    });
  }
};

function syncReturnModalContent() {
  const asset = findAssetByIdAndOwner(state.returnModalAssetId, state.returnModalOwnerKey);
  if (!asset) return;
  const ym = state.returnModalYm || state.selectedMonth || getCurrentYearMonth();
  const labelEl = document.getElementById('returnMonthLabel');
  if (labelEl) labelEl.textContent = formatMonthLabel(ym);

  const mr = asset.monthlyReturns && typeof asset.monthlyReturns === 'object' ? asset.monthlyReturns : {};
  const hasRecord = Object.prototype.hasOwnProperty.call(mr, ym);
  const existingVal = hasRecord ? Number(mr[ym] || 0) : null;

  const amtInp = document.getElementById('returnAmountInput');
  if (existingVal !== null) {
    if (existingVal < 0) {
      window.setReturnSign('minus');
      if (amtInp) amtInp.value = formatCommaNumber(Math.abs(existingVal));
    } else if (existingVal > 0) {
      window.setReturnSign('plus');
      if (amtInp) amtInp.value = formatCommaNumber(existingVal);
    } else {
      window.setReturnSign('plus');
      if (amtInp) amtInp.value = '0';
    }
  } else {
    window.setReturnSign('plus');
    if (amtInp) amtInp.value = '';
  }

  document.getElementById('returnDeleteCurrentBtn')?.classList.toggle('hidden', !hasRecord);
  updateValuationCalcPreview();
  renderReturnHistoryList(asset);
}

function getReturnModalBaseline(asset, ym) {
  const principalUpTo = getAccountPrincipalUpTo(asset.id, asset._ownerKey || state.returnModalOwnerKey, ym);
  const prevReturnSum = getReturnSumUpTo(asset, ym, ym);
  return {
    principalUpTo,
    prevReturnSum,
    baseline: principalUpTo + prevReturnSum
  };
}

window.toggleValuationCalcPanel = function () {
  const panel = document.getElementById('valuationCalcPanel');
  if (!panel) return;
  const willOpen = panel.classList.contains('hidden');
  panel.classList.toggle('hidden', !willOpen);
  if (willOpen) {
    updateValuationCalcPreview();
    setTimeout(() => {
      document.getElementById('valuationCurrentInput')?.focus();
    }, 20);
  }
};

window.updateValuationCalcPreview = function () {
  const asset = findAssetByIdAndOwner(state.returnModalAssetId, state.returnModalOwnerKey);
  if (!asset) return;
  const ym = state.returnModalYm || state.selectedMonth || getCurrentYearMonth();
  const baseEl = document.getElementById('valuationBaselineText');
  const resEl = document.getElementById('valuationCalcResultText');
  const valInp = document.getElementById('valuationCurrentInput');
  const info = getReturnModalBaseline(asset, ym);

  if (baseEl) {
    baseEl.textContent = `기준 금액(원금+기존 수익): ${formatKRW(info.baseline)} (원금 ${formatKRW(info.principalUpTo)} + 타월 수익 ${formatSignedKRW(info.prevReturnSum)})`;
  }
  if (!resEl) return;
  const rawStr = (valInp?.value || '').trim();
  if (!rawStr) {
    resEl.className = 'valuation-calc-result';
    resEl.textContent = '평가금액을 입력하면 이달 수익이 자동 계산됩니다.';
    return;
  }
  const currentVal = parseCommaNumber(rawStr);
  const diff = currentVal - info.baseline;
  const tone = getReturnToneClass(diff);
  resEl.className = `valuation-calc-result ${tone}`;
  resEl.innerHTML = `계산된 ${Number(ym.slice(5, 7))}월 수익: <strong>${formatSignedKRW(diff)}</strong>`;
};

window.applyValuationCalcResult = function () {
  const asset = findAssetByIdAndOwner(state.returnModalAssetId, state.returnModalOwnerKey);
  if (!asset) return;
  const ym = state.returnModalYm || state.selectedMonth || getCurrentYearMonth();
  const valInp = document.getElementById('valuationCurrentInput');
  const rawStr = (valInp?.value || '').trim();
  if (!rawStr) {
    showToast('현재 총 평가금액을 입력해주세요.');
    valInp?.focus();
    return;
  }
  const currentVal = parseCommaNumber(rawStr);
  const info = getReturnModalBaseline(asset, ym);
  const diff = currentVal - info.baseline;
  const amtInp = document.getElementById('returnAmountInput');
  if (diff < 0) {
    window.setReturnSign('minus');
    if (amtInp) amtInp.value = formatCommaNumber(Math.abs(diff));
  } else {
    window.setReturnSign('plus');
    if (amtInp) amtInp.value = diff === 0 ? '0' : formatCommaNumber(diff);
  }
  showToast(`${formatMonthLabel(ym)} 수익(${formatSignedKRW(diff)})이 입력되었습니다.`);
};

function renderReturnHistoryList(asset) {
  const listEl = document.getElementById('returnHistoryList');
  if (!listEl) return;
  const mr = asset.monthlyReturns && typeof asset.monthlyReturns === 'object' ? asset.monthlyReturns : {};
  const entries = Object.entries(mr)
    .filter(([k]) => /^\d{4}-\d{2}$/.test(k))
    .sort(([a], [b]) => b.localeCompare(a));

  if (entries.length === 0) {
    listEl.innerHTML = `<div class="return-history-empty">기록된 월별 수익이 없습니다.</div>`;
    return;
  }

  const safeId = escapeJsArg(asset.id);
  const safeOwner = escapeJsArg(asset._ownerKey || state.returnModalOwnerKey || state.currentUser);

  listEl.innerHTML = entries
    .map(([k, v]) => {
      const val = Number(v || 0);
      const tone = getReturnToneClass(val);
      const isActive = k === state.returnModalYm;
      const safeYm = escapeJsArg(k);
      return `
        <div class="return-history-row ${isActive ? 'is-active' : ''}" onclick="selectReturnHistoryMonth('${safeYm}')">
          <span class="return-history-month">${escapeHtml(formatMonthLabel(k))}</span>
          <div class="return-history-right">
            <strong class="return-history-val ${tone}">${escapeHtml(formatSignedKRW(val))}</strong>
            <button type="button" class="action-icon-btn del" title="${escapeHtml(formatMonthLabel(k))} 삭제" onclick="event.stopPropagation(); deleteAssetReturn('${safeId}', '${safeOwner}', '${safeYm}')">${ACTION_SVGS.del}</button>
          </div>
        </div>
      `;
    })
    .join('');
}

window.selectReturnHistoryMonth = function (ym) {
  if (!/^\d{4}-\d{2}$/.test(ym)) return;
  state.returnModalYm = ym;
  syncReturnModalContent();
};

window.deleteAssetReturn = async function (assetId, ownerKey, ym) {
  const asset = findAssetByIdAndOwner(assetId, ownerKey);
  if (!asset || !ym) return;
  const targetUser = asset._ownerKey || ownerKey || state.currentUser;
  try {
    const res = await apiCall(
      `/api/assets/${encodeURIComponent(assetId)}/returns/${encodeURIComponent(ym)}`,
      {
        method: 'DELETE',
        headers: { 'X-Finlog-User': targetUser }
      }
    );
    applyServerState(res.state);
    if (!document.getElementById('assetReturnModal')?.classList.contains('hidden')) {
      syncReturnModalContent();
    }
    showToast(`${formatMonthLabel(ym)} 수익 기록이 삭제되었습니다.`);
  } catch (err) {
    showToast(err.message);
  }
};

window.deleteAsset = async function (id, ownerKey = state.currentUser) {
  const asset = findAssetByIdAndOwner(id, ownerKey);
  const hasReturnData = Boolean(
    asset?.isInvestment ||
      (asset?.monthlyReturns && Object.keys(asset.monthlyReturns).length > 0)
  );
  const extraMsg = hasReturnData
    ? '연동된 저축 내역은 유지되며, 계좌별 월별 투자 수익 기록은 함께 삭제됩니다.'
    : '계좌에 연동된 저축 내역은 삭제되지 않고 유지됩니다.';
  const confirmed = await showConfirmModal({
    title: '자산 계좌 삭제',
    message: `'${asset?.rawName || asset?.name || '이 계좌'}'를 삭제하시겠습니까?\n${extraMsg}`,
    confirmText: '계좌 삭제'
  });
  if (!confirmed) return;
  const targetUser = asset?._ownerKey || ownerKey || state.currentUser;
  try {
    const res = await apiCall(`/api/assets/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: { 'X-Finlog-User': targetUser }
    });
    applyServerState(res.state);
    showToast('계좌가 삭제되었습니다.');
  } catch (err) {
    showToast(err.message);
  }
};
