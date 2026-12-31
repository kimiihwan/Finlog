const ASSET_TYPE_ICON_KEY_MAP = {
  '예금/비상금': 'shield',
  '정기적금': 'coin',
  '자유적금': 'piggy',
  '주택청약': 'home',
  '주식/ETF': 'chart',
  '연금저축': 'gift',
  '기타자산': 'card'
};

function getAssetTypeSvg(type = '') {
  const iconKey = ASSET_TYPE_ICON_KEY_MAP[type];
  if (iconKey && FINLOG_ICON_MAP[iconKey]) {
    return FINLOG_ICON_MAP[iconKey];
  }
  return ACTION_SVGS.bank;
}

// Compute current savings accumulation per account id (as of selectedMonth, including initialAmount before ledger)
function getAccountAccumulationMap(upToYm = state.selectedMonth) {
  const map = {};
  state.assets.forEach((a) => {
    const initAmt = Number(a.initialAmount || 0);
    map[a.id] = {
      asset: a,
      initialAmount: initAmt,
      savingSum: 0,
      monthSavingSum: 0,
      savingCount: 0,
      totalAmount: initAmt
    };
  });

  state.expenses
    .filter((e) => isSavingTransfer(e))
    .forEach((e) => {
      const expYm = (e.datetime || '').slice(0, 7);
      if (upToYm && expYm > upToYm) return;
      const amt = Number(e.amount || 0);
      const isCurrMonth = expYm === state.selectedMonth;
      if (e.linkedAssetId && map[e.linkedAssetId]) {
        map[e.linkedAssetId].savingSum += amt;
        map[e.linkedAssetId].savingCount += 1;
        if (isCurrMonth) map[e.linkedAssetId].monthSavingSum += amt;
        map[e.linkedAssetId].totalAmount += amt;
      }
    });

  return map;
}


// 4. Assets Accumulation Tab (Account-by-Account Accumulation & Share %)
function renderAssetsTab() {
  const allSavingExpenses = state.expenses
    .filter((e) => isSavingTransfer(e))
    .sort((a, b) => (b.datetime || '').localeCompare(a.datetime || ''));

  const savingExpenses = allSavingExpenses.filter(
    (e) => !state.selectedMonth || (e.datetime || '').slice(0, 7) <= state.selectedMonth
  );

  const totalInitialAsset = state.assets.reduce((s, a) => s + Number(a.initialAmount || 0), 0);
  const totalLedgerSaving = savingExpenses.reduce((s, e) => s + Number(e.amount || 0), 0);
  const totalSavingAsset = totalInitialAsset + totalLedgerSaving;

  const currMonthSaving = savingExpenses
    .filter((e) => (e.datetime || '').slice(0, 7) === state.selectedMonth)
    .reduce((s, e) => s + Number(e.amount || 0), 0);

  document.getElementById('assetHeroTotal').textContent = formatKRW(totalSavingAsset);
  document.getElementById('assetHeroInitialSum').textContent = formatKRW(totalInitialAsset);
  document.getElementById('assetHeroMonthSaving').textContent = `+${formatKRW(currMonthSaving)}`;

  const accMap = getAccountAccumulationMap(state.selectedMonth);
  let unlinkedSavingSum = 0;
  savingExpenses.forEach((e) => {
    if (!e.linkedAssetId || !accMap[e.linkedAssetId]) {
      unlinkedSavingSum += Number(e.amount || 0);
    }
  });

  const isAllMode = typeof isAllLedgersMode === 'function' && isAllLedgersMode();
  const shareEntries = state.assets.map((a, idx) => {
    const info = accMap[a.id];
    const amt = info.totalAmount;
    const pct = totalSavingAsset > 0 ? Math.round((amt / totalSavingAsset) * 1000) / 10 : 0;
    const targetAmt = Math.max(0, Number(a.targetAmount || 0));
    const goalPct = targetAmt > 0 ? Math.round((amt / targetAmt) * 1000) / 10 : null;
    return {
      id: a.id,
      name: a.name,
      type: a.type,
      memo: a.memo,
      ownerKey: a._ownerKey || state.currentUser,
      ownerLabel: a._ownerLabel || getLedgerLabel(a._ownerKey || state.currentUser),
      ownerColor: a._ownerColor || getLedgerById(a._ownerKey || state.currentUser)?.color || '#4f46e5',
      initialAmount: info.initialAmount,
      savingSum: info.savingSum,
      amount: amt,
      targetAmount: targetAmt,
      goalPct,
      monthSavingSum: info.monthSavingSum,
      pct,
      color: CHART_COLORS[idx % CHART_COLORS.length]
    };
  });

  if (unlinkedSavingSum > 0) {
    const pct = totalSavingAsset > 0 ? Math.round((unlinkedSavingSum / totalSavingAsset) * 1000) / 10 : 0;
    shareEntries.push({
      id: 'UNLINKED',
      name: '미지정 저축',
      type: '미지정',
      memo: '',
      ownerKey: state.currentUser,
      ownerLabel: '',
      ownerColor: '#94a3b8',
      initialAmount: 0,
      savingSum: unlinkedSavingSum,
      amount: unlinkedSavingSum,
      monthSavingSum: 0,
      pct,
      color: '#94a3b8'
    });
  }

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

  if (nonZeroEntries.length === 0) {
    shareBarEl.innerHTML = `<div class="hero-share-seg" style="width:100%; background:var(--border-color);"></div>`;
    shareLegendEl.innerHTML = `<span style="color:var(--text-muted);">저축 내역 없음</span>`;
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
          <span style="color:var(--user-accent-text, var(--user-accent)); font-weight:700;">${item.pct}%</span>
        </span>
      `
      )
      .join('');
  }

  // Render Account Cards with custom icons & minimal text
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

      return `
        <div class="account-card-rich ${isSelected ? 'selected' : ''}" style="${isUnlinked ? 'border-style:dashed;' : ''}" onclick="selectAccountFilter('${escapeJsArg(item.id)}')">
          <div class="account-card-head">
            <div class="account-head-left">
              <div class="cat-svg-avatar sm" style="background:${item.color}18; color:${item.color};">
                ${getAssetTypeSvg(item.type)}
              </div>
              <div>
                <div style="display:flex; align-items:center; gap:6px; flex-wrap:wrap;">
                  <span class="asset-item-name">${escapeHtml(item.name)}</span>
                  ${unlinkedTip}
                  <span class="kpi-badge">${escapeHtml(item.type)}</span>
                  ${ownerTagHtml}
                </div>
                ${item.memo ? `<p class="asset-item-memo">${escapeHtml(item.memo)}</p>` : ''}
              </div>
            </div>

            <div style="display:flex; align-items:center; gap:4px;" onclick="event.stopPropagation()">
              <span class="account-share-badge-lg">${item.pct}%</span>
              ${
                !isUnlinked
                  ? `
                <button type="button" class="action-icon-btn" title="수정" onclick="startEditAsset('${escapeJsArg(item.id)}', '${escapeJsArg(item.ownerKey || state.currentUser)}')">${ACTION_SVGS.edit}</button>
                <button type="button" class="action-icon-btn del" title="삭제" onclick="deleteAsset('${escapeJsArg(item.id)}', '${escapeJsArg(item.ownerKey || state.currentUser)}')">${ACTION_SVGS.del}</button>
              `
                  : ''
              }
            </div>
          </div>

          <div class="account-total-highlight">
            <strong class="account-total-value">${formatKRW(item.amount)}</strong>
          </div>

          <div class="account-progress-wrap">
            <div class="account-progress-bar">
              <div class="progress-seg-share" style="width:${item.pct}%; background:${item.color};"></div>
            </div>
            <div class="account-meta-pills">
              <span>시작 전 <strong>${formatKRW(item.initialAmount)}</strong></span>
              <span>가계부 저축 <strong class="text-emerald">+${formatKRW(item.savingSum)}</strong></span>
              ${item.monthSavingSum > 0 ? `<span class="account-month-saving-pill">이달 +${formatKRW(item.monthSavingSum)}</span>` : ''}
            </div>
            ${
              item.targetAmount > 0
                ? `
              <div class="account-goal-box">
                <div class="account-goal-meta">
                  <span>목표 ${formatKRW(item.targetAmount)}</span>
                  <strong>달성 ${item.goalPct}% ${item.amount >= item.targetAmount ? `<span class="inline-goal-done">${ACTION_SVGS.trophy} 목표 달성</span>` : `(잔여 ${formatKRW(Math.max(0, item.targetAmount - item.amount))})`}</strong>
                </div>
                <div class="account-goal-bar">
                  <div class="account-goal-fill" style="width:${Math.min(100, Math.max(2, Math.round(item.goalPct)))}%;"></div>
                </div>
              </div>
            `
                : ''
            }
          </div>
        </div>
      `;
    })
    .join('');

  if (!cardsHtml) {
    cardsHtml = `
      <div class="empty-feed-state asset-empty-compact" style="grid-column: 1 / -1;">
        <div class="cat-svg-avatar sm" style="background:var(--user-accent-soft, #eef2ff); color:var(--user-accent, #4f46e5);">
          ${ACTION_SVGS.bank}
        </div>
        <div class="asset-empty-text">등록된 저축 계좌 없음</div>
        <button type="button" class="btn btn-primary btn-sm" onclick="document.getElementById('toggleAssetFormBtn')?.click()">+ 계좌 추가</button>
      </div>
    `;
  }
  cardsContainer.innerHTML = cardsHtml;

  if (!isCaseAEmpty) {
    renderAccountFilteredSavingsTable(savingExpenses, accMap, unlinkedSavingSum, totalSavingAsset);
    renderAccountSharePieChart(shareEntries, totalSavingAsset);
    renderAssetGrowthChart(allSavingExpenses, totalInitialAsset);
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

function renderAccountFilteredSavingsTable(savingExpenses, accMap, unlinkedSavingSum, totalSavingAsset) {
  const pillsEl = document.getElementById('accountFilterPills');
  const bannerEl = document.getElementById('selectedAccountSummaryBanner');
  const assetNameMap = new Map(state.assets.map((a) => [a.id, a.name]));
  const assetTypeMap = new Map(state.assets.map((a) => [a.id, a.type]));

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
    const info = accMap[a.id];
    const pct = totalSavingAsset > 0 ? Math.round((info.totalAmount / totalSavingAsset) * 1000) / 10 : 0;
    const active = state.selectedAccountFilter === a.id;
    const ownerPrefix = isAllMode && a._ownerLabel ? `${escapeHtml(a._ownerLabel)} · ` : '';
    pillsHtml += `
      <button type="button" class="acc-pill-btn ${active ? 'active' : ''}" onclick="selectAccountFilter('${escapeJsArg(a.id)}')">
        ${ownerPrefix}${escapeHtml(a.name)} (${pct}%)
      </button>
    `;
  });

  if (unlinkedSavingSum > 0) {
    const pct = totalSavingAsset > 0 ? Math.round((unlinkedSavingSum / totalSavingAsset) * 1000) / 10 : 0;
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
    const totalInitialSum = state.assets.reduce((s, a) => s + Number(a.initialAmount || 0), 0);
    const totalLedgerSavingSum = savingExpenses.reduce((s, e) => s + Number(e.amount || 0), 0);
    bannerEl.innerHTML = `
      <div>
        <strong>전체 저축 자산</strong>
        <span class="banner-sub-meta">시작 전 ${formatKRW(totalInitialSum)} + 누적 저축 ${formatKRW(totalLedgerSavingSum)}</span>
      </div>
      <div class="banner-total-accent saving">${formatKRW(totalSavingAsset)} (100%)</div>
    `;
  } else if (state.selectedAccountFilter === 'UNLINKED') {
    filteredRecords = savingExpenses.filter((e) => !e.linkedAssetId || !accMap[e.linkedAssetId]);
    const pct = totalSavingAsset > 0 ? Math.round((unlinkedSavingSum / totalSavingAsset) * 1000) / 10 : 0;
    bannerEl.innerHTML = `
      <div>
        <strong>미지정 저축</strong>
        <span class="banner-sub-meta">시작 전 0원 + 누적 저축 ${formatKRW(unlinkedSavingSum)}</span>
      </div>
      <div class="banner-total-accent saving">${formatKRW(unlinkedSavingSum)} (${pct}%)</div>
    `;
  } else {
    const info = accMap[state.selectedAccountFilter];
    const pct = totalSavingAsset > 0 ? Math.round((info.totalAmount / totalSavingAsset) * 1000) / 10 : 0;
    filteredRecords = savingExpenses.filter((e) => e.linkedAssetId === state.selectedAccountFilter);
    bannerEl.innerHTML = `
      <div>
        <strong>${escapeHtml(info.asset.name)}</strong>
        <span class="banner-sub-meta">시작 전 ${formatKRW(info.initialAmount)} + 저축 ${formatKRW(info.savingSum)}</span>
      </div>
      <div class="banner-total-accent primary">${formatKRW(info.totalAmount)} (${pct}%)</div>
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
        return `
          <tr class="clickable-row" style="cursor:pointer;" onclick="startEditExpense('${escapeJsArg(e.id)}', '${ownerKeyArg}')" title="클릭하여 저축 내역 수정">
            <td class="saving-row-date">${escapeHtml(formatShortDatetime(e.datetime))}</td>
            <td>
              <div class="saving-row-title">${escapeHtml(e.title)}</div>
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

function renderAccountSharePieChart(shareEntries, totalSavingAsset) {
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
    if (centerLabelEl) centerLabelEl.textContent = isUnlinkedOnly ? '미지정 저축' : '전체 저축';
    if (centerValueEl) centerValueEl.textContent = formatKRW(totalSavingAsset);
    if (centerPctEl) {
      centerPctEl.textContent = isUnlinkedOnly
        ? '미지정 · 100%'
        : activeEntries.length > 0
        ? `${activeEntries.length}계좌 · 100%`
        : '0%';
    }
  }

  if (sorted.length === 0 || totalSavingAsset === 0) {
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
  const nextData = hasData ? sorted.map((i) => i.amount) : [1];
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

function renderAssetGrowthChart(savingExpenses, totalInitialAsset = 0) {
  const monthMap = {};
  savingExpenses.forEach((e) => {
    const ym = (e.datetime || '').slice(0, 7);
    if (ym) {
      monthMap[ym] = (monthMap[ym] || 0) + Number(e.amount || 0);
    }
  });

  const months = Object.keys(monthMap).sort();
  if (months.length === 0) {
    months.push(state.selectedMonth);
    monthMap[state.selectedMonth] = 0;
  }

  let runningSaving = Number(totalInitialAsset || 0);
  const labels = [];
  const cumulativeData = [];
  const monthlySavingData = [];

  months.forEach((ym) => {
    runningSaving += monthMap[ym] || 0;
    labels.push(formatMonthLabel(ym));
    cumulativeData.push(runningSaving);
    monthlySavingData.push(monthMap[ym] || 0);
  });

  const canvasEl = document.getElementById('assetGrowthChart');
  const ctx = canvasEl.getContext('2d');
  const isDark = isDarkModeActive();
  const accentHex = getCurrentUserAccentHex();
  const gridColor = isDark ? 'rgba(148, 163, 184, 0.14)' : 'rgba(226, 232, 240, 0.8)';
  const tickColor = isDark ? '#94a3b8' : '#64748b';

  if (assetGrowthChartInstance && assetGrowthChartInstance.canvas === canvasEl) {
    assetGrowthChartInstance.data.labels = labels;
    assetGrowthChartInstance.data.datasets[0].data = cumulativeData;
    assetGrowthChartInstance.data.datasets[0].borderColor = accentHex;
    assetGrowthChartInstance.data.datasets[0].backgroundColor = accentHex + '1f';
    assetGrowthChartInstance.data.datasets[1].data = monthlySavingData;
    if (assetGrowthChartInstance.options.scales?.y) {
      assetGrowthChartInstance.options.scales.y.grid = { color: gridColor };
      assetGrowthChartInstance.options.scales.y.ticks.color = tickColor;
    }
    if (assetGrowthChartInstance.options.scales?.x) {
      assetGrowthChartInstance.options.scales.x.grid = { display: false };
      assetGrowthChartInstance.options.scales.x.ticks = { color: tickColor };
    }
    if (!assetGrowthChartInstance.options.plugins) assetGrowthChartInstance.options.plugins = {};
    if (!assetGrowthChartInstance.options.plugins.legend) assetGrowthChartInstance.options.plugins.legend = {};
    if (!assetGrowthChartInstance.options.plugins.legend.labels) assetGrowthChartInstance.options.plugins.legend.labels = {};
    assetGrowthChartInstance.options.plugins.legend.labels.color = tickColor;
    assetGrowthChartInstance.update();
    return;
  }

  if (assetGrowthChartInstance) assetGrowthChartInstance.destroy();

  assetGrowthChartInstance = new Chart(ctx, {
    type: 'bar',
    data: {
      labels,
      datasets: [
        {
          type: 'line',
          label: '총 누적 자산',
          data: cumulativeData,
          borderColor: accentHex,
          backgroundColor: accentHex + '1f',
          borderWidth: 2.5,
          tension: 0.25,
          fill: true,
          yAxisID: 'y'
        },
        {
          type: 'bar',
          label: '월 저축',
          data: monthlySavingData,
          backgroundColor: '#10b981',
          borderRadius: 6,
          barThickness: 24,
          yAxisID: 'y'
        }
      ]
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
            callback: (val) => (val >= 10000 ? Math.round(val / 10000).toLocaleString() + '만' : val)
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


window.startEditAsset = function (id, ownerKey = state.currentUser) {
  const asset = state.assets.find(
    (a) => a.id === id && (!ownerKey || ownerKey === ALL_LEDGERS_KEY || a._ownerKey === ownerKey)
  );
  if (!asset) return;

  const formEl = document.getElementById('assetForm');
  const exactOwner = asset._ownerKey || ownerKey || state.currentUser;
  const isAllMode = typeof isAllLedgersMode === 'function' && isAllLedgersMode();
  formEl.classList.remove('hidden');
  formEl.dataset.ownerKey = exactOwner;
  const ownerRow = document.getElementById('assetOwnerLedgerRow');
  if (ownerRow) ownerRow.classList.add('hidden');
  document.getElementById('assetId').value = asset.id;
  document.getElementById('assetName').value = asset.rawName || asset.name;
  document.getElementById('assetType').value = asset.type;
  document.getElementById('assetInitialAmount').value = formatCommaNumber(Number(asset.initialAmount || 0)) || '0';
  const targetInp = document.getElementById('assetTargetAmount');
  if (targetInp) {
    const tAmt = Number(asset.targetAmount || 0);
    targetInp.value = tAmt > 0 ? formatCommaNumber(tAmt) : '';
  }
  document.getElementById('assetMemo').value = asset.memo || '';
  syncAllCustomSelects();

  const ownerSuffix = isAllMode ? ` · ${asset._ownerLabel || getLedgerLabel(exactOwner)}` : '';
  document.getElementById('assetFormTitle').textContent = `계좌 수정${ownerSuffix}`;
  document.getElementById('assetSubmitBtn').textContent = '저장';
  document.getElementById('assetName').focus();
};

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
  document.getElementById('assetId').value = '';
  document.getElementById('assetName').value = '';
  document.getElementById('assetInitialAmount').value = '0';
  const targetInp = document.getElementById('assetTargetAmount');
  if (targetInp) {
    targetInp.value = '';
  }
  document.getElementById('assetMemo').value = '';

  document.getElementById('assetFormTitle').textContent = '저축 계좌 등록';
  document.getElementById('assetSubmitBtn').textContent = '저장';
  document.getElementById('assetForm').classList.add('hidden');
  closeAllCustomSelects();
  syncAllCustomSelects();
}

window.deleteAsset = async function (id, ownerKey = state.currentUser) {
  const asset = state.assets.find(
    (a) => a.id === id && (!ownerKey || ownerKey === ALL_LEDGERS_KEY || a._ownerKey === ownerKey)
  );
  const confirmed = await showConfirmModal({
    title: '저축 계좌 삭제',
    message: `'${asset?.rawName || asset?.name || '이 계좌'}'를 삭제하시겠습니까?\n계좌에 연동된 저축 내역은 삭제되지 않고 유지됩니다.`,
    confirmText: '계좌 삭제'
  });
  if (!confirmed) return;
  const targetUser = asset?._ownerKey || ownerKey || state.currentUser;
  try {
    const res = await apiCall(`/api/assets/${id}`, {
      method: 'DELETE',
      headers: { 'X-Finlog-User': targetUser }
    });
    applyServerState(res.state);
    showToast('계좌가 삭제되었습니다.');
  } catch (err) {
    showToast(err.message);
  }
};

