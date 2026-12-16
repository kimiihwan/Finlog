// 3. Monthly Analytics & Multi-Period Comparison Report Tab
function isMonthCompleted(ym) {
  const now = new Date();
  const currentYM = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  return ym < currentYM;
}

function getComparisonBaselineData(ym, periodKey) {
  const [y, m] = ym.split('-').map(Number);
  let months = [];
  let periodTitle = '';
  let shortLabel = '';
  let detailLabel = '';

  if (periodKey === 'qoq') {
    const currQ = Math.ceil(m / 3);
    const prevQ = currQ === 1 ? 4 : currQ - 1;
    const prevQYear = currQ === 1 ? y - 1 : y;
    const startM = (prevQ - 1) * 3 + 1;
    months = [
      `${prevQYear}-${String(startM).padStart(2, '0')}`,
      `${prevQYear}-${String(startM + 1).padStart(2, '0')}`,
      `${prevQYear}-${String(startM + 2).padStart(2, '0')}`
    ];
    periodTitle = '전 분기 대비';
    shortLabel = '전 분기';
    detailLabel = `${prevQYear}년 ${prevQ}분기 월평균`;
  } else if (periodKey === 'hoh') {
    const currH = m <= 6 ? 1 : 2;
    const prevH = currH === 1 ? 2 : 1;
    const prevHYear = currH === 1 ? y - 1 : y;
    const startM = prevH === 1 ? 1 : 7;
    for (let i = 0; i < 6; i++) {
      months.push(`${prevHYear}-${String(startM + i).padStart(2, '0')}`);
    }
    const halfName = prevH === 1 ? '상반기' : '하반기';
    periodTitle = '전 반기 대비';
    shortLabel = '전 반기';
    detailLabel = `${prevHYear}년 ${halfName} 월평균`;
  } else if (periodKey === 'yoy') {
    const prevY = y - 1;
    const sameMonthLastYear = `${prevY}-${String(m).padStart(2, '0')}`;
    const sameMonthExps = getMonthExpenses(sameMonthLastYear);
    if (sameMonthExps.length > 0) {
      months = [sameMonthLastYear];
      detailLabel = `${prevY}년 ${m}월 (전년 동월)`;
    } else {
      for (let i = 1; i <= 12; i++) {
        months.push(`${prevY}-${String(i).padStart(2, '0')}`);
      }
      detailLabel = `${prevY}년 월평균`;
    }
    periodTitle = '전 년도 대비';
    shortLabel = '전 년도';
  } else {
    const prevYm = getPrevMonth(ym);
    months = [prevYm];
    periodTitle = '전월 대비';
    shortLabel = '전월';
    detailLabel = formatMonthLabel(prevYm);
  }

  const matchingExps = [];
  const activeMonthsSet = new Set();
  months.forEach((mYm) => {
    const mExps = getMonthExpenses(mYm);
    if (mExps.length > 0) {
      activeMonthsSet.add(mYm);
      matchingExps.push(...mExps);
    }
  });
  const divisor = months.length === 1 ? 1 : Math.max(1, activeMonthsSet.size || months.length);

  const basisMonths =
    months.length === 1
      ? months
      : activeMonthsSet.size > 0
      ? Array.from(activeMonthsSet)
      : months;
  const totalDaysInBasis = basisMonths.reduce((s, mYm) => s + getDaysInMonth(mYm), 0);
  const daysInPeriod = Math.max(1, Math.round(totalDaysInBasis / Math.max(1, basisMonths.length)));

  const rawTotal = matchingExps.reduce((s, e) => s + Number(e.amount || 0), 0);
  const rawSaving = matchingExps
    .filter((e) => e.category1 === '저축')
    .reduce((s, e) => s + Number(e.amount || 0), 0);
  const rawConsume = rawTotal - rawSaving;

  const total = Math.round(rawTotal / divisor);
  const saving = Math.round(rawSaving / divisor);
  const consume = Math.round(rawConsume / divisor);

  const catMap = {};
  matchingExps.forEach((e) => {
    if (state.analyticsScope === 'consume' && e.category1 === '저축') return;
    catMap[e.category1] = (catMap[e.category1] || 0) + Number(e.amount || 0);
  });
  Object.keys(catMap).forEach((k) => {
    catMap[k] = Math.round(catMap[k] / divisor);
  });

  return {
    periodKey,
    periodTitle,
    shortLabel,
    detailLabel,
    months,
    divisor,
    daysInPeriod,
    rawTotal,
    total,
    saving,
    consume,
    catMap
  };
}

function renderAnalyticsTab(ym, prevYm) {
  const genCard = document.getElementById('analyticsGeneratingState');
  const reportBox = document.getElementById('analyticsCompletedReport');
  const now = new Date();
  const currentYM = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  const monthCompleted = isMonthCompleted(ym);

  if (!monthCompleted && !state.previewCurrentMonthReport) {
    if (genCard) genCard.classList.remove('hidden');
    if (reportBox) reportBox.classList.add('hidden');

    const [y, m] = ym.split('-').map(Number);
    const lastDay = new Date(y, m, 0).getDate();
    const isCurrentMonth = ym === currentYM;
    const todayDate = isCurrentMonth ? now.getDate() : 0;
    const daysLeft = isCurrentMonth ? Math.max(1, lastDay - todayDate + 1) : lastDay;
    const pct = isCurrentMonth ? Math.min(99, Math.max(5, Math.round((todayDate / lastDay) * 100))) : 0;
    const nextYm = shiftMonth(ym, 1);
    const [ny, nm] = nextYm.split('-').map(Number);

    const badgeEl = document.getElementById('reportGenStatusBadgeText');
    const titleEl = document.getElementById('reportGenTitle');
    const progLabel = document.getElementById('reportGenProgressLabel');
    const progDday = document.getElementById('reportGenProgressDday');
    const progFill = document.getElementById('reportGenProgressFill');
    const releaseText = document.getElementById('reportGenReleaseDateText');
    const futureExps = !isCurrentMonth ? getMonthExpenses(ym) : [];
    const futureSum = futureExps.reduce((s, e) => s + Number(e.amount || 0), 0);

    if (badgeEl) {
      badgeEl.textContent = isCurrentMonth ? '집계 중' : '할부 예정월';
    }
    if (titleEl) {
      titleEl.textContent = isCurrentMonth
        ? `${formatMonthLabel(ym)} 결산 집계 중`
        : `${formatMonthLabel(ym)} 예정 할부 집계 대기`;
    }
    if (progLabel) {
      progLabel.textContent = isCurrentMonth
        ? `${m}월 진행률 ${pct}% (${todayDate}/${lastDay}일)`
        : `예정된 할부 ${futureExps.length}건 (${formatKRW(futureSum)}) · ${formatMonthLabel(ym)} 마감 후 발행`;
    }
    if (progDday) {
      progDday.textContent = isCurrentMonth ? `D-${daysLeft}` : `예정 ${futureExps.length}건`;
    }
    if (progFill) {
      progFill.style.width = `${pct}%`;
    }
    if (releaseText) {
      releaseText.textContent = `${ny}.${String(nm).padStart(2, '0')}.01 00:00 자동 발행`;
    }
    return;
  }

  if (genCard) genCard.classList.add('hidden');
  if (reportBox) reportBox.classList.remove('hidden');

  const statusPillEl = document.getElementById('reportCompleteStatusPill');
  const exitPreviewBtn = document.getElementById('exitReportPreviewBtn');
  if (statusPillEl) {
    if (monthCompleted) {
      statusPillEl.className = 'report-complete-pill';
      statusPillEl.innerHTML = `<span class="complete-dot"></span>결산 완료`;
    } else {
      statusPillEl.className = 'report-complete-pill preview-mode';
      statusPillEl.innerHTML = `<span class="complete-dot"></span>실시간 중간 결산`;
    }
  }
  if (exitPreviewBtn) {
    exitPreviewBtn.classList.toggle('hidden', monthCompleted);
  }

  const currExps = getMonthExpenses(ym);
  const scopeExpsCurr =
    state.analyticsScope === 'consume'
      ? currExps.filter((e) => e.category1 !== '저축')
      : currExps;

  renderPeriodSummary4Grid(ym, currExps);

  const activePeriod = state.reportPeriodMode || 'mom';
  const baseline = getComparisonBaselineData(ym, activePeriod);

  const prevInlineEl = document.getElementById('prevMonthTextInline');
  if (prevInlineEl) prevInlineEl.textContent = baseline.detailLabel;

  const activeTitleEl = document.getElementById('activePeriodReportTitle');
  if (activeTitleEl) {
    activeTitleEl.textContent = `${baseline.periodTitle} (${baseline.detailLabel} vs ${formatMonthLabel(ym)})`;
  }

  const legendBaseEl = document.getElementById('momLegendBaselineText');
  if (legendBaseEl) {
    legendBaseEl.textContent = `${baseline.shortLabel} 지출`;
  }

  document.querySelectorAll('#reportPeriodTabBar .report-period-tab').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.period === activePeriod);
  });

  renderComparisonOverview(currExps, baseline, ym);
  renderStackedBridgeComparison(scopeExpsCurr, baseline, ym);
  renderMonthComparisonChartAndTable(scopeExpsCurr, baseline);
}

window.selectReportPeriodMode = function (periodKey) {
  state.reportPeriodMode = periodKey;
  renderAnalyticsTab(state.selectedMonth, getPrevMonth(state.selectedMonth));
};

function renderPeriodSummary4Grid(ym, currExps) {
  const grid = document.getElementById('periodSummary4Grid');
  if (!grid) return;

  const currTotal = currExps.reduce((s, e) => s + Number(e.amount || 0), 0);
  const currSaving = currExps
    .filter((e) => e.category1 === '저축')
    .reduce((s, e) => s + Number(e.amount || 0), 0);
  const currConsume = currTotal - currSaving;
  const currMetric = state.analyticsScope === 'consume' ? currConsume : currTotal;

  const periods = ['mom', 'qoq', 'hoh', 'yoy'];
  grid.innerHTML = periods
    .map((pKey) => {
      const base = getComparisonBaselineData(ym, pKey);
      const baseMetric = state.analyticsScope === 'consume' ? base.consume : base.total;
      const diff = currMetric - baseMetric;
      const pct = baseMetric > 0 ? Math.round((diff / baseMetric) * 100) : currMetric > 0 ? 100 : 0;
      const isSelected = (state.reportPeriodMode || 'mom') === pKey;

      let badgeClass = 'same';
      let badgeText = '변동 없음';
      if (diff > 0) {
        badgeClass = 'up';
        badgeText = baseMetric === 0 ? '신규 지출' : `▲ ${Math.abs(pct)}%`;
      } else if (diff < 0) {
        badgeClass = 'down';
        badgeText = `▼ ${Math.abs(pct)}%`;
      }

      return `
        <button
          type="button"
          class="period-summary-card ${isSelected ? 'active' : ''}"
          onclick="selectReportPeriodMode('${pKey}')"
        >
          <div class="period-card-top">
            <span class="period-card-tag">${escapeHtml(base.periodTitle)}</span>
            <span class="kpi-badge ${badgeClass}">${badgeText}</span>
          </div>
          <div class="period-card-target">${escapeHtml(base.detailLabel)}</div>
          <div class="period-card-amounts">
            <div class="period-amt-row">
              <span>${escapeHtml(base.shortLabel)} 기준</span>
              <strong>${formatKRW(baseMetric)}</strong>
            </div>
            <div class="period-amt-row curr">
              <span>당월 지출</span>
              <strong>${formatKRW(currMetric)}</strong>
            </div>
          </div>
          <div class="period-card-diff ${badgeClass}">
            <span>증감액</span>
            <strong>${formatSignedKRW(diff)}</strong>
          </div>
        </button>
      `;
    })
    .join('');
}

function renderStackedBridgeComparison(currExps, baseline, ym) {
  const container = document.getElementById('stackedBridgeContainer');
  if (!container) return;

  const prevMap = baseline.catMap || {};
  const currMap = {};
  currExps.forEach((e) => {
    currMap[e.category1] = (currMap[e.category1] || 0) + Number(e.amount || 0);
  });

  const allCats = Array.from(
    new Set([...Object.keys(prevMap), ...Object.keys(currMap)])
  );

  const items = allCats
    .map((cat1) => {
      const prevAmt = prevMap[cat1] || 0;
      const currAmt = currMap[cat1] || 0;
      const diff = currAmt - prevAmt;
      const pct =
        prevAmt > 0
          ? Math.round((diff / prevAmt) * 100)
          : currAmt > 0
          ? 100
          : 0;
      const theme = getCategoryTheme(cat1);
      return { cat1, prevAmt, currAmt, diff, pct, color: theme.color };
    })
    .filter((i) => i.prevAmt > 0 || i.currAmt > 0)
    .sort((a, b) => b.currAmt - a.currAmt || b.prevAmt - a.prevAmt);

  const prevTotal = items.reduce((s, i) => s + i.prevAmt, 0);
  const currTotal = items.reduce((s, i) => s + i.currAmt, 0);
  const maxTotal = Math.max(prevTotal, currTotal, 1);
  const totalDiff = currTotal - prevTotal;
  const totalDiffPct = prevTotal > 0 ? Math.round((totalDiff / prevTotal) * 100) : 0;

  if (items.length === 0) {
    container.innerHTML = `
      <div class="empty-feed-state" style="padding: 40px 20px;">
        <div class="cat-svg-avatar" style="background:var(--user-accent-soft, #eef2ff); color:var(--user-accent, #4f46e5); margin:0 auto 10px;">
          ${FINLOG_ICON_MAP.chart}
        </div>
        <div style="font-weight:700; color:var(--text-main); margin-bottom:4px;">비교할 지출 데이터가 없습니다</div>
        <div style="font-size:12.5px; color:var(--text-muted);">기준 기간 또는 당월에 지출 내역이 기록되면 증감 흐름을 자동으로 분석해 드립니다.</div>
      </div>
    `;
    return;
  }

  const prevBarHeightPct =
    prevTotal > 0 ? Math.max(24, Math.round((prevTotal / maxTotal) * 100)) : 0;
  const currBarHeightPct =
    currTotal > 0 ? Math.max(24, Math.round((currTotal / maxTotal) * 100)) : 0;

  const buildBarSegmentsHtml = (side) => {
    const monthTotal = side === 'prev' ? prevTotal : currTotal;
    if (monthTotal <= 0) {
      return `<div style="padding:12px; font-size:11px; color:#94a3b8; text-align:center;">0원</div>`;
    }
    return items
      .map((item, idx) => {
        const amt = side === 'prev' ? item.prevAmt : item.currAmt;
        const pct = monthTotal > 0 ? Math.round((amt / monthTotal) * 100) : 0;
        const showLabel = pct >= 9;
        return `
          <div
            class="stacked-bar-seg"
            data-side="${side}"
            data-cat-idx="${idx}"
            style="flex: ${Math.max(amt, 0)} 1 0%; background: ${item.color}; ${amt === 0 ? 'min-height:0; border:none;' : 'min-height: 4px;'}"
            title="${escapeHtml(item.cat1)}: ${formatKRW(amt)} (${pct}%)"
            onmouseenter="highlightBridgeCategory(${idx})"
            onmouseleave="highlightBridgeCategory(null)"
          >
            ${showLabel ? `<span class="stacked-seg-label">${escapeHtml(item.cat1)} ${pct}%</span>` : ''}
          </div>
        `;
      })
      .join('');
  };

  const centerRowsHtml = items
    .map((item, idx) => {
      const isSaving = item.cat1 === '저축';
      let pillClass = 'same';
      let diffLabel = '변동 없음';
      if (item.diff > 0) {
        pillClass = isSaving ? 'down' : 'up';
        const pctText = item.prevAmt === 0 ? 'NEW' : `▲ ${Math.abs(item.pct)}%`;
        diffLabel = `${formatSignedKRW(item.diff)} (${pctText})`;
      } else if (item.diff < 0) {
        pillClass = isSaving ? 'up' : 'down';
        diffLabel = `${formatSignedKRW(item.diff)} (▼ ${Math.abs(item.pct)}%)`;
      }

      return `
        <div
          class="bridge-delta-row clickable-comp-row"
          data-cat-idx="${idx}"
          onclick="drillDownToCategoryExpenses('${escapeJsArg(item.cat1)}')"
          title="클릭하여 '${escapeHtml(item.cat1)}' 상세 지출 내역 보기"
          onmouseenter="highlightBridgeCategory(${idx})"
          onmouseleave="highlightBridgeCategory(null)"
        >
          <div class="bridge-cat-cell">
            ${renderCatAvatarHtml(item.cat1, 'sm')}
            <strong>${escapeHtml(item.cat1)}</strong>
          </div>
          <div class="bridge-flow-amounts">
            <span class="prev-amt">${formatKRW(item.prevAmt)}</span>
            <span class="flow-arrow">${ACTION_SVGS.chevronRight}</span>
            <span class="curr-amt">${formatKRW(item.currAmt)}</span>
          </div>
          <div style="text-align:right;">
            <span class="bridge-diff-pill ${pillClass}">${diffLabel}</span>
          </div>
        </div>
      `;
    })
    .join('');

  container.innerHTML = `
    <div class="stacked-bridge-stage" id="stackedBridgeStage">
      <svg class="stacked-bridge-svg" id="stackedBridgeSvg"></svg>

      <!-- Left: Baseline Period Stacked Bar -->
      <div class="stacked-bar-col prev">
        <div class="stacked-bar-head">
          <span class="stacked-bar-month-tag">${escapeHtml(baseline.detailLabel)}</span>
          <div class="stacked-bar-total">${formatKRW(prevTotal)}</div>
        </div>
        <div class="stacked-bar-well">
          <div class="stacked-bar-pillar" id="prevStackedPillar" style="height: ${prevBarHeightPct}%;">
            ${buildBarSegmentsHtml('prev')}
          </div>
        </div>
      </div>

      <!-- Center: Category-by-Category Changes & Connecting Flow Ribbons -->
      <div class="stacked-bridge-center">
        <div class="bridge-delta-list" id="bridgeDeltaList">
          ${centerRowsHtml}
        </div>
      </div>

      <!-- Right: Current Month Stacked Bar -->
      <div class="stacked-bar-col curr">
        <div class="stacked-bar-head">
          <span class="stacked-bar-month-tag">${escapeHtml(formatMonthLabel(ym))}</span>
          <div class="stacked-bar-total">${formatKRW(currTotal)}</div>
        </div>
        <div class="stacked-bar-well">
          <div class="stacked-bar-pillar" id="currStackedPillar" style="height: ${currBarHeightPct}%;">
            ${buildBarSegmentsHtml('curr')}
          </div>
        </div>
      </div>
    </div>

    <div class="bridge-footer-bar">
      <span>
        ${escapeHtml(baseline.periodTitle)} 총 변화:
        <strong style="color: ${totalDiff > 0 ? '#e11d48' : totalDiff < 0 ? '#059669' : '#475569'};">
          ${formatSignedKRW(totalDiff)} (${totalDiff > 0 ? '+' : ''}${totalDiffPct}%)
        </strong>
      </span>
      <span style="font-size:12px; color:#64748b;">
        기준: ${escapeHtml(baseline.detailLabel)} vs ${escapeHtml(formatMonthLabel(ym))}
      </span>
    </div>
  `;

  state._bridgeItems = items;
  requestAnimationFrame(drawStackedBridgeRibbons);
}

function drawStackedBridgeRibbons() {
  const stage = document.getElementById('stackedBridgeStage');
  const svg = document.getElementById('stackedBridgeSvg');
  if (!stage || !svg) return;

  const stageRect = stage.getBoundingClientRect();
  if (stageRect.width === 0 || stageRect.height === 0) return;

  svg.setAttribute('viewBox', `0 0 ${stageRect.width} ${stageRect.height}`);

  const items = state._bridgeItems || [];
  let pathsHtml = '';

  items.forEach((item, idx) => {
    const leftSeg = stage.querySelector(`.stacked-bar-seg[data-side="prev"][data-cat-idx="${idx}"]`);
    const rightSeg = stage.querySelector(`.stacked-bar-seg[data-side="curr"][data-cat-idx="${idx}"]`);
    if (!leftSeg || !rightSeg) return;

    const lRect = leftSeg.getBoundingClientRect();
    const rRect = rightSeg.getBoundingClientRect();

    const x1 = lRect.right - stageRect.left;
    const y1Top = lRect.top - stageRect.top;
    const y1Bot = lRect.bottom - stageRect.top;

    const x2 = rRect.left - stageRect.left;
    const y2Top = rRect.top - stageRect.top;
    const y2Bot = rRect.bottom - stageRect.top;

    const midX = x1 + (x2 - x1) * 0.5;

    const d = [
      `M ${x1} ${y1Top}`,
      `C ${midX} ${y1Top}, ${midX} ${y2Top}, ${x2} ${y2Top}`,
      `L ${x2} ${y2Bot}`,
      `C ${midX} ${y2Bot}, ${midX} ${y1Bot}, ${x1} ${y1Bot}`,
      `Z`
    ].join(' ');

    pathsHtml += `
      <path
        class="bridge-ribbon-path"
        data-cat-idx="${idx}"
        d="${d}"
        fill="${item.color}"
        fill-opacity="0.16"
        stroke="${item.color}"
        stroke-opacity="0.35"
        stroke-width="1"
      />
    `;
  });

  svg.innerHTML = pathsHtml;
}

window.highlightBridgeCategory = function (activeIdx) {
  const stage = document.getElementById('stackedBridgeStage');
  if (!stage) return;

  stage.querySelectorAll('.stacked-bar-seg').forEach((seg) => {
    const idx = Number(seg.dataset.catIdx);
    seg.classList.toggle('highlighted', activeIdx !== null && idx === activeIdx);
    seg.style.opacity = activeIdx === null || idx === activeIdx ? '1' : '0.42';
  });

  stage.querySelectorAll('.bridge-delta-row').forEach((row) => {
    const idx = Number(row.dataset.catIdx);
    row.classList.toggle('highlighted', activeIdx !== null && idx === activeIdx);
    row.style.opacity = activeIdx === null || idx === activeIdx ? '1' : '0.55';
  });

  stage.querySelectorAll('.bridge-ribbon-path').forEach((path) => {
    const idx = Number(path.dataset.catIdx);
    if (activeIdx === null) {
      path.setAttribute('fill-opacity', '0.16');
      path.setAttribute('stroke-opacity', '0.35');
      path.setAttribute('stroke-width', '1');
    } else if (idx === activeIdx) {
      path.setAttribute('fill-opacity', '0.38');
      path.setAttribute('stroke-opacity', '0.85');
      path.setAttribute('stroke-width', '2');
    } else {
      path.setAttribute('fill-opacity', '0.04');
      path.setAttribute('stroke-opacity', '0.08');
      path.setAttribute('stroke-width', '1');
    }
  });
};

function renderCat1PieAndList(exps, prevExps = []) {
  const total = exps.reduce((s, e) => s + Number(e.amount || 0), 0);
  const isConsumeOnly = state.analyticsScope === 'consume';

  const map = {};
  exps.forEach((e) => {
    if (!map[e.category1]) map[e.category1] = { amount: 0, count: 0 };
    map[e.category1].amount += Number(e.amount || 0);
    map[e.category1].count += 1;
  });

  const prevMap = {};
  prevExps.forEach((e) => {
    if (!prevMap[e.category1]) prevMap[e.category1] = { amount: 0, count: 0 };
    prevMap[e.category1].amount += Number(e.amount || 0);
    prevMap[e.category1].count += 1;
  });

  // Collect all relevant categories (current spending, previous spending, or target budget)
  const catSet = new Set([
    ...Object.keys(map),
    ...Object.keys(prevMap),
    ...Object.keys(state.budgets || {}).filter(
      (c) => Number(state.budgets[c] || 0) > 0 && state.categories[c] !== undefined
    )
  ]);
  if (isConsumeOnly) {
    catSet.delete('저축');
  }

  const allItems = Array.from(catSet)
    .map((cat1) => {
      const currAmt = Math.round(map[cat1]?.amount || 0);
      const currCount = map[cat1]?.count || 0;
      const prevAmt = Math.round(prevMap[cat1]?.amount || 0);
      const budgetAmt = Math.round(Number((state.budgets && state.budgets[cat1]) || 0));
      const budgetPct = budgetAmt > 0 ? Math.round((currAmt / budgetAmt) * 1000) / 10 : null;
      const sharePct = total > 0 ? Math.round((currAmt / total) * 1000) / 10 : 0;
      const momRatioPct =
        prevAmt > 0 ? Math.round((currAmt / prevAmt) * 1000) / 10 : currAmt > 0 ? 100 : 0;
      const momDiffPct =
        prevAmt > 0 ? Math.round(((currAmt - prevAmt) / prevAmt) * 1000) / 10 : currAmt > 0 ? 100 : 0;

      return {
        cat1,
        amount: currAmt,
        prevAmount: prevAmt,
        budgetAmt,
        budgetPct,
        momRatioPct,
        momDiffPct,
        count: currCount,
        pct: sharePct
      };
    })
    .filter((i) => i.amount > 0 || i.budgetAmt > 0 || i.prevAmount > 0);

  // 도넛차트(메인 그래프): 항상 당월 지출 비중(%) 높은 순 정렬
  const donutItems = allItems
    .filter((i) => i.amount > 0)
    .sort((a, b) => b.pct - a.pct || b.amount - a.amount);

  const isTargetMode = state.expCompareMode === 'target';
  const hasAnyPrev = allItems.some((i) => i.prevAmount > 0);

  // 우측 상세 바차트: 현재 선택된 비교 모드의 %가 높은 순서대로 정렬
  const sorted = [...allItems].sort((a, b) => {
    if (isTargetMode) {
      const aHasBudget = a.budgetPct !== null;
      const bHasBudget = b.budgetPct !== null;
      if (aHasBudget && bHasBudget) {
        return b.budgetPct - a.budgetPct || b.pct - a.pct || b.amount - a.amount;
      }
      if (aHasBudget !== bHasBudget) {
        return aHasBudget ? -1 : 1;
      }
      return b.pct - a.pct || b.amount - a.amount;
    }
    if (hasAnyPrev) {
      const aMomSort = a.prevAmount > 0 ? a.momRatioPct : a.amount > 0 ? 100 + a.pct * 0.01 : -1;
      const bMomSort = b.prevAmount > 0 ? b.momRatioPct : b.amount > 0 ? 100 + b.pct * 0.01 : -1;
      return bMomSort - aMomSort || b.pct - a.pct || b.amount - a.amount;
    }
    return b.pct - a.pct || b.amount - a.amount;
  });

  const activeFilterC1 = document.getElementById('filterCategory1')?.value || 'ALL';
  const activeFilterC2 = document.getElementById('filterCategory2')?.value || 'ALL';
  const centerLabelEl = document.getElementById('cat1DonutCenterLabel');
  const centerValueEl = document.getElementById('cat1DonutCenterValue');
  const centerCountEl = document.getElementById('cat1DonutCenterCount');

  if (activeFilterC1 !== 'ALL' && (map[activeFilterC1] || state.categories[activeFilterC1])) {
    const selInfo = map[activeFilterC1] || { amount: 0, count: 0 };
    const selPct = total > 0 ? Math.round((selInfo.amount / total) * 1000) / 10 : 0;
    if (centerLabelEl) {
      centerLabelEl.textContent =
        activeFilterC2 !== 'ALL'
          ? `${activeFilterC1} › ${activeFilterC2}`
          : `${activeFilterC1} · ${selPct}%`;
    }
    if (centerValueEl) centerValueEl.textContent = formatKRW(selInfo.amount);
    if (centerCountEl) {
      centerCountEl.classList.remove('hidden');
      centerCountEl.textContent =
        activeFilterC2 !== 'ALL' ? `${selInfo.count}건 · 비중 ${selPct}%` : `${selInfo.count}건`;
    }
  } else {
    if (centerLabelEl) {
      centerLabelEl.textContent = isConsumeOnly ? '순수 소비 합계' : '당월 전체 지출';
    }
    if (centerValueEl) centerValueEl.textContent = formatKRW(total);
    if (centerCountEl) {
      centerCountEl.textContent = '';
      centerCountEl.classList.add('hidden');
    }
  }

  const shareLegendEl = document.getElementById('cat1DonutShareLegend');
  if (shareLegendEl) {
    if (donutItems.length === 0) {
      shareLegendEl.innerHTML = '';
    } else {
      shareLegendEl.innerHTML = donutItems
        .slice(0, 6)
        .map((item) => {
          const col = getCategoryTheme(item.cat1).color;
          const isSelected = activeFilterC1 === item.cat1;
          const isDimmed = activeFilterC1 !== 'ALL' && !isSelected;
          return `
            <button
              type="button"
              class="donut-legend-chip ${isSelected ? 'active' : ''} ${isDimmed ? 'dimmed' : ''}"
              onclick="toggleDonutCategoryFilter('${escapeJsArg(item.cat1)}')"
              title="${escapeHtml(item.cat1)} · ${formatKRW(item.amount)} (${item.pct}%)"
            >
              <span class="donut-legend-dot" style="background:${col}"></span>
              <span class="donut-legend-name">${escapeHtml(item.cat1)}</span>
              <span class="donut-legend-pct">${item.pct}%</span>
            </button>
          `;
        })
        .join('');
    }
  }

  const listEl = document.getElementById('cat1BreakdownList');
  const rankedItems = sorted.map((item, idx) => ({ ...item, _rank: idx + 1 }));
  const isFocusedCat =
    activeFilterC1 !== 'ALL' && Boolean(map[activeFilterC1] || state.categories[activeFilterC1]);
  const focusedItem = isFocusedCat
    ? rankedItems.find((i) => i.cat1 === activeFilterC1) || {
        cat1: activeFilterC1,
        amount: 0,
        prevAmount: 0,
        budgetAmt: 0,
        budgetPct: null,
        momRatioPct: 0,
        momDiffPct: 0,
        count: 0,
        pct: 0,
        _rank: '-'
      }
    : null;
  const displayItems = focusedItem ? [focusedItem] : rankedItems;

  const prevFocusedCat = listEl ? listEl.dataset.focusedCat || 'ALL' : 'ALL';
  const nextFocusedCat = focusedItem ? focusedItem.cat1 : 'ALL';
  const prevCompareMode = listEl ? listEl.dataset.compareMode || '' : '';
  const nextCompareMode = state.expCompareMode || 'mom';
  const isModeSwitch = Boolean(
    prevCompareMode &&
      prevCompareMode !== nextCompareMode &&
      prevFocusedCat === 'ALL' &&
      nextFocusedCat === 'ALL'
  );
  const shouldAnimateCards = prevFocusedCat !== nextFocusedCat || isModeSwitch;
  const prevRects = new Map();
  if (listEl && shouldAnimateCards) {
    listEl.querySelectorAll('.breakdown-item[data-cat1]').forEach((el) => {
      if (typeof el.getAnimations === 'function') {
        el.getAnimations().forEach((anim) => anim.cancel());
      }
      prevRects.set(el.dataset.cat1, el.getBoundingClientRect());
    });
  }

  if (listEl) {
    listEl.classList.toggle('focused-single-cat', Boolean(focusedItem));
  }

  if (!focusedItem && sorted.length === 0) {
    listEl.innerHTML = `<div style="color:#94a3b8; font-size:13px; padding:16px; grid-column: 1 / -1; text-align:center;">내역 없음</div>`;
  } else {
    listEl.innerHTML = displayItems
      .map((item) => {
        const isActive = activeFilterC1 === item.cat1;

        let barWidth = 0;
        let toneCls = 'same';
        let modeBadgeText = '';
        let subLeftText = '';
        let subRightHtml = '';

        if (!isTargetMode) {
          // Mode 1: 전월 비교 (퍼센트 기준 통일 색상: <80% ok, 80~100% warn, >100% over, 0원 same)
          subLeftText = `전월 ${formatKRW(item.prevAmount)}`;
          if (item.amount === 0) {
            barWidth = 0;
            toneCls = 'same';
            modeBadgeText = '0%';
            subRightHtml =
              item.prevAmount === 0
                ? `<span class="cat-glance-mom same">전월·당월 0원</span>`
                : `<span class="cat-glance-mom same">▼100% (-${formatKRW(item.prevAmount)})</span>`;
          } else if (item.prevAmount === 0) {
            barWidth = 100;
            toneCls = getUnifiedBarTone(100);
            modeBadgeText = 'NEW';
            subRightHtml = `<span class="cat-glance-mom ${toneCls}">신규 (+${formatKRW(item.amount)})</span>`;
          } else {
            const diff = item.amount - item.prevAmount;
            const absDiffPct = Math.abs(item.momDiffPct);
            barWidth = Math.min(100, Math.max(4, item.momRatioPct));
            toneCls = getUnifiedBarTone(item.momRatioPct);
            modeBadgeText = `${item.momRatioPct}%`;

            if (diff === 0) {
              subRightHtml = `<span class="cat-glance-mom ${toneCls}">전월 동일 (0%)</span>`;
            } else if (diff > 0) {
              subRightHtml = `<span class="cat-glance-mom ${toneCls}">▲${absDiffPct}% (+${formatKRW(Math.abs(diff))})</span>`;
            } else {
              subRightHtml = `<span class="cat-glance-mom ${toneCls}">▼${absDiffPct}% (-${formatKRW(Math.abs(diff))})</span>`;
            }
          }
        } else {
          // Mode 2: 목표 대비 (퍼센트 기준 통일 색상: <80% ok, 80~100% warn, >100% over, 0원/미설정 same)
          if (item.budgetAmt > 0 && item.budgetPct !== null) {
            if (item.amount === 0) {
              barWidth = 0;
              toneCls = 'same';
            } else {
              barWidth = Math.min(100, Math.max(4, item.budgetPct));
              toneCls = getUnifiedBarTone(item.budgetPct);
            }
            modeBadgeText = `${item.budgetPct}%`;
            subLeftText = `목표 ${formatKRW(item.budgetAmt)}`;
            const diffTxt =
              item.amount <= item.budgetAmt
                ? `잔여 ${formatKRW(item.budgetAmt - item.amount)}`
                : `초과 +${formatKRW(item.amount - item.budgetAmt)}`;
            subRightHtml = `<span class="target-pct-txt ${toneCls}">${diffTxt}</span>`;
          } else {
            toneCls = 'same';
            barWidth = item.amount > 0 ? Math.min(100, Math.max(4, item.pct)) : 0;
            modeBadgeText = '미설정';
            subLeftText = '목표 미설정';
            subRightHtml = `<span class="cat-glance-mom same">당월 비중 ${item.pct}%</span>`;
          }
        }

        return `
          <div
            class="breakdown-item clickable ${isActive ? 'active' : ''}"
            data-cat1="${escapeHtml(item.cat1)}"
            onclick="toggleDonutCategoryFilter('${escapeJsArg(item.cat1)}')"
            title="${focusedItem ? '클릭하여 전체 카테고리 보기' : '클릭하여 해당 카테고리 상세 도넛 및 내역 보기'}"
          >
            <div class="breakdown-item-main">
              <div class="breakdown-left">
                <span class="breakdown-rank-num">${item._rank}</span>
                ${renderCatAvatarHtml(item.cat1, 'xs')}
                <div class="breakdown-cat-texts">
                  <div class="breakdown-cat-title-line">
                    <strong>${escapeHtml(item.cat1)}</strong>
                    ${
                      focusedItem && activeFilterC2 !== 'ALL'
                        ? `<span class="breakdown-subcat-crumb">› ${escapeHtml(activeFilterC2)}</span>`
                        : ''
                    }
                    <span class="breakdown-share-tag">비중 ${item.pct}%</span>
                    ${focusedItem ? `<span class="breakdown-reset-pill inline-svg-link"><span>전체 보기</span>${ACTION_SVGS.refund}</span>` : ''}
                  </div>
                </div>
              </div>
              <div class="breakdown-right-meta">
                <span class="breakdown-curr-amt">${formatKRW(item.amount)}</span>
                <span class="mode-pct-badge ${toneCls}">${modeBadgeText}</span>
              </div>
            </div>

            <div class="cat-share-bar-track">
              <div class="cat-share-bar-fill ${toneCls}" style="width:${barWidth}%;"></div>
            </div>

            <div class="breakdown-item-foot">
              <span class="breakdown-sub-base">${subLeftText}</span>
              ${subRightHtml}
            </div>
          </div>
        `;
      })
      .join('');
  }

  if (listEl) {
    listEl.dataset.focusedCat = nextFocusedCat;
    listEl.dataset.compareMode = nextCompareMode;
  }

  if (focusedItem) {
    renderFocusedCategorySubDonut(activeFilterC1, exps);
  } else {
    hideFocusedCategorySubDonut();
  }

  if (prevFocusedCat !== nextFocusedCat) {
    const centerOverlayEl = document.getElementById('cat1DonutCenterOverlay');
    if (centerOverlayEl) {
      centerOverlayEl.classList.remove('pulsing');
      void centerOverlayEl.offsetWidth;
      centerOverlayEl.classList.add('pulsing');
    }
  }
  if (shouldAnimateCards) {
    animateCategoryBreakdownTransition(listEl, prevFocusedCat, nextFocusedCat, prevRects, isModeSwitch);
  }

  const canvasEl = document.getElementById('cat1PieChart');
  if (!canvasEl) return;
  const ctx = canvasEl.getContext('2d');
  const isDark = isDarkModeActive();
  const donutBorderColor = isDark ? '#0f172a' : '#ffffff';
  const emptyRingColor = isDark ? '#334155' : '#e2e8f0';
  const nextLabels = donutItems.length ? donutItems.map((i) => i.cat1) : ['없음'];
  const nextData = donutItems.length ? donutItems.map((i) => i.amount) : [1];
  const nextBgColors = donutItems.length
    ? donutItems.map((i) => {
        const col = getCategoryTheme(i.cat1).color;
        if (activeFilterC1 !== 'ALL' && activeFilterC1 !== i.cat1) {
          return col + '38';
        }
        return col;
      })
    : [emptyRingColor];

  const handleDonutClick = (_evt, elements) => {
    if (!donutItems.length || !elements || !elements.length) {
      if (activeFilterC1 !== 'ALL') {
        window.selectCategoryFilterChip('ALL');
      }
      return;
    }
    const idx = elements[0].index;
    const clickedCat = donutItems[idx]?.cat1;
    if (clickedCat) {
      window.toggleDonutCategoryFilter(clickedCat);
    }
  };

  const formatDonutTooltip = (context) => {
    if (!donutItems.length) return '지출 없음';
    const item = donutItems[context.dataIndex];
    if (!item) return '';
    const targetTxt = item.budgetPct !== null ? ` · 목표 대비 ${item.budgetPct}%` : '';
    return ` ${item.cat1}: ${formatKRW(item.amount)} (비중 ${item.pct}%${targetTxt})`;
  };

  if (cat1PieChartInstance && cat1PieChartInstance.canvas === canvasEl) {
    cat1PieChartInstance.data.labels = nextLabels;
    cat1PieChartInstance.data.datasets[0].data = nextData;
    cat1PieChartInstance.data.datasets[0].backgroundColor = nextBgColors;
    cat1PieChartInstance.data.datasets[0].borderColor = donutBorderColor;
    cat1PieChartInstance.options.onClick = handleDonutClick;
    cat1PieChartInstance.options.plugins.tooltip.callbacks.label = formatDonutTooltip;
    cat1PieChartInstance.update();
    return;
  }

  if (cat1PieChartInstance) {
    cat1PieChartInstance.destroy();
  }

  cat1PieChartInstance = new Chart(ctx, {
    type: 'doughnut',
    data: {
      labels: nextLabels,
      datasets: [
        {
          data: nextData,
          backgroundColor: nextBgColors,
          borderWidth: 3.5,
          borderRadius: 6,
          borderColor: donutBorderColor,
          hoverOffset: 10
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      animation: {
        duration: 320
      },
      cutout: '64%',
      onClick: handleDonutClick,
      plugins: {
        legend: { display: false },
        tooltip: {
          callbacks: {
            label: formatDonutTooltip
          }
        }
      }
    }
  });
}

/** Animate category breakdown cards via FLIP when drilling down, returning to grid, or reordering compare modes. */
function animateCategoryBreakdownTransition(
  listEl,
  prevFocusedCat,
  nextFocusedCat,
  prevRects,
  isModeSwitch = false
) {
  if (!listEl || (prevFocusedCat === nextFocusedCat && !isModeSwitch)) return;
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const ease = 'cubic-bezier(0.22, 1, 0.36, 1)';
  const cards = Array.from(listEl.querySelectorAll('.breakdown-item[data-cat1]'));

  if (prevFocusedCat === 'ALL' && nextFocusedCat === 'ALL' && isModeSwitch) {
    cards.forEach((card) => {
      if (typeof card.animate !== 'function') return;
      const first = prevRects.get(card.dataset.cat1);
      const last = card.getBoundingClientRect();
      if (first && last.width > 0 && last.height > 0) {
        const dx = first.left - last.left;
        const dy = first.top - last.top;
        if (Math.abs(dx) > 2 || Math.abs(dy) > 2) {
          card.animate(
            [{ transform: `translate(${dx}px, ${dy}px)` }, { transform: 'translate(0, 0)' }],
            { duration: 320, easing: ease }
          );
        }
      }
    });
    return;
  }

  if (prevFocusedCat === 'ALL' && nextFocusedCat !== 'ALL') {
    const targetEl = cards[0];
    if (!targetEl || typeof targetEl.animate !== 'function') return;
    const first = prevRects.get(nextFocusedCat);
    const last = targetEl.getBoundingClientRect();
    if (first && last.width > 0 && last.height > 0) {
      const dx = first.left - last.left;
      const dy = first.top - last.top;
      const sx = first.width / last.width;
      const sy = first.height / last.height;
      targetEl.animate(
        [
          { transformOrigin: 'top left', transform: `translate(${dx}px, ${dy}px) scale(${sx}, ${sy})`, opacity: 0.92 },
          { transformOrigin: 'top left', transform: 'translate(0, 0) scale(1, 1)', opacity: 1 }
        ],
        { duration: 360, easing: ease }
      );
    } else {
      targetEl.animate(
        [
          { opacity: 0.35, transform: 'translateY(-8px) scale(0.98)' },
          { opacity: 1, transform: 'translateY(0) scale(1)' }
        ],
        { duration: 280, easing: ease }
      );
    }
    return;
  }

  if (prevFocusedCat !== 'ALL' && nextFocusedCat === 'ALL') {
    cards.forEach((card, idx) => {
      if (typeof card.animate !== 'function') return;
      if (card.dataset.cat1 === prevFocusedCat && prevRects.has(prevFocusedCat)) {
        const first = prevRects.get(prevFocusedCat);
        const last = card.getBoundingClientRect();
        if (first && last.width > 0 && last.height > 0) {
          const dx = first.left - last.left;
          const dy = first.top - last.top;
          const sx = first.width / last.width;
          const sy = first.height / last.height;
          card.animate(
            [
              { transformOrigin: 'top left', transform: `translate(${dx}px, ${dy}px) scale(${sx}, ${sy})`, opacity: 0.95 },
              { transformOrigin: 'top left', transform: 'translate(0, 0) scale(1, 1)', opacity: 1 }
            ],
            { duration: 340, easing: ease }
          );
          return;
        }
      }
      card.animate(
        [
          { opacity: 0, transform: 'translateY(10px) scale(0.96)' },
          { opacity: 1, transform: 'translateY(0) scale(1)' }
        ],
        {
          duration: 300,
          delay: Math.min(idx * 22, 160),
          easing: ease,
          fill: 'both'
        }
      );
    });
    return;
  }

  if (prevFocusedCat !== 'ALL' && nextFocusedCat !== 'ALL') {
    const targetEl = cards[0];
    if (targetEl && typeof targetEl.animate === 'function') {
      targetEl.animate(
        [
          { opacity: 0.35, transform: 'translateY(-6px) scale(0.98)' },
          { opacity: 1, transform: 'translateY(0) scale(1)' }
        ],
        { duration: 260, easing: ease }
      );
    }
  }
}

/** Hide the focused sub-category donut panel and release its Chart instance. */
function hideFocusedCategorySubDonut() {
  if (focusedCat2PieChartInstance) {
    focusedCat2PieChartInstance.destroy();
    focusedCat2PieChartInstance = null;
  }
  const panelEl = document.getElementById('focusedCatSubDonutPanel');
  if (panelEl) {
    delete panelEl.dataset.contextKey;
    delete panelEl.dataset.dataSig;
    panelEl.classList.remove('entering');
    panelEl.classList.add('hidden');
    panelEl.innerHTML = '';
  }
}

/** Toggle sub-category (Category 2) filtering from the right-bottom drilldown donut. */
window.toggleSubcategoryFilter = function (cat2) {
  const sel2 = document.getElementById('filterCategory2');
  if (!sel2) return;
  const nextVal = cat2 === 'ALL' || sel2.value === cat2 ? 'ALL' : cat2;
  const hasOpt = Array.from(sel2.options).some((opt) => opt.value === nextVal);
  sel2.value = hasOpt ? nextVal : 'ALL';
  if (typeof syncAllCustomSelects === 'function') {
    syncAllCustomSelects();
  }
  renderExpenseDonutDashboard(state.selectedMonth);
  renderExpenseList(state.selectedMonth);
};

/** Build a harmonious tone-on-tone HEX palette anchored on the parent category color. */
function buildSubcategoryPalette(baseHex, count) {
  const safeCount = Math.max(1, Number(count || 1));
  const clean = String(baseHex || '#4f46e5').replace('#', '').trim();
  const fullHex =
    clean.length === 3
      ? clean
          .split('')
          .map((ch) => ch + ch)
          .join('')
      : clean.length === 6
      ? clean
      : '4f46e5';

  const r = parseInt(fullHex.slice(0, 2), 16) / 255;
  const g = parseInt(fullHex.slice(2, 4), 16) / 255;
  const b = parseInt(fullHex.slice(4, 6), 16) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  let h = 0;
  let s = 0;
  const l = (max + min) / 2;

  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    if (max === r) h = (g - b) / d + (g < b ? 6 : 0);
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h *= 60;
  }

  const baseH = h;
  const baseS = s * 100;
  const baseL = l * 100;

  const hslToHex = (hueDeg, satPct, lightPct) => {
    const hh = (((hueDeg % 360) + 360) % 360) / 360;
    const ss = Math.max(8, Math.min(94, satPct)) / 100;
    const ll = Math.max(26, Math.min(78, lightPct)) / 100;
    const hue2rgb = (p, q, t) => {
      let tt = t;
      if (tt < 0) tt += 1;
      if (tt > 1) tt -= 1;
      if (tt < 1 / 6) return p + (q - p) * 6 * tt;
      if (tt < 1 / 2) return q;
      if (tt < 2 / 3) return p + (q - p) * (2 / 3 - tt) * 6;
      return p;
    };
    const q = ll < 0.5 ? ll * (1 + ss) : ll + ss - ll * ss;
    const p = 2 * ll - q;
    const rr = Math.round(hue2rgb(p, q, hh + 1 / 3) * 255);
    const gg = Math.round(hue2rgb(p, q, hh) * 255);
    const bb = Math.round(hue2rgb(p, q, hh - 1 / 3) * 255);
    return `#${[rr, gg, bb].map((v) => Math.max(0, Math.min(255, v)).toString(16).padStart(2, '0')).join('')}`;
  };

  const steps = [
    { dh: 0, ds: 0, dl: 0 },
    { dh: 14, ds: -6, dl: 12 },
    { dh: -14, ds: -10, dl: 22 },
    { dh: 24, ds: -14, dl: -10 },
    { dh: -24, ds: -16, dl: 28 },
    { dh: 8, ds: 4, dl: -16 },
    { dh: -8, ds: -12, dl: 17 },
    { dh: 28, ds: -18, dl: 25 }
  ];

  const palette = [];
  for (let i = 0; i < safeCount; i++) {
    if (i === 0) {
      palette.push(`#${fullHex}`);
      continue;
    }
    const step = steps[i % steps.length];
    const lap = Math.floor(i / steps.length);
    const lapJitter = lap * (i % 2 === 0 ? 5 : -5);
    const nextH = baseH + step.dh + lapJitter;
    const nextS = baseS < 18 ? baseS + 4 : baseS + step.ds;
    const nextL = baseL + step.dl + lap * 4;
    palette.push(hslToHex(nextH, nextS, nextL));
  }
  return palette;
}

/** Render the selected category's sub-category donut chart & list below its pinned bar card. */
function renderFocusedCategorySubDonut(cat1, exps) {
  const panelEl = document.getElementById('focusedCatSubDonutPanel');
  if (!panelEl) return;

  const catTheme = getCategoryTheme(cat1);
  const catExps = exps.filter((e) => e.category1 === cat1);
  const catTotal = catExps.reduce((s, e) => s + Number(e.amount || 0), 0);
  const subMap = {};

  catExps.forEach((e) => {
    const c2 = e.category2 || '기타';
    if (!subMap[c2]) subMap[c2] = { amount: 0, count: 0 };
    subMap[c2].amount += Number(e.amount || 0);
    subMap[c2].count += 1;
  });

  const rawSubItems = Object.entries(subMap)
    .map(([cat2, info]) => ({
      cat2,
      amount: Math.round(info.amount),
      count: info.count,
      pct: catTotal > 0 ? Math.round((info.amount / catTotal) * 1000) / 10 : 0
    }))
    .sort((a, b) => b.amount - a.amount || b.count - a.count || a.cat2.localeCompare(b.cat2));

  const subPalette = buildSubcategoryPalette(catTheme.color, rawSubItems.length);
  const subItems = rawSubItems.map((item, idx) => ({
    ...item,
    color: subPalette[idx] || catTheme.color
  }));

  const activeFilterC2 = document.getElementById('filterCategory2')?.value || 'ALL';
  const selectedSub =
    activeFilterC2 !== 'ALL'
      ? subItems.find((s) => s.cat2 === activeFilterC2) || {
          cat2: activeFilterC2,
          amount: 0,
          count: 0,
          pct: 0
        }
      : null;

  const centerLabelTxt = selectedSub
    ? `${selectedSub.cat2} · ${selectedSub.pct}%`
    : `${cat1} 합계`;
  const centerValueTxt = formatKRW(selectedSub ? selectedSub.amount : catTotal);
  const centerCountTxt = `${selectedSub ? selectedSub.count : catExps.length}건`;

  const isDark = isDarkModeActive();
  const donutBorderColor = isDark ? '#0f172a' : '#ffffff';
  const emptyRingColor = isDark ? '#334155' : '#e2e8f0';
  const nextLabels = subItems.length ? subItems.map((s) => s.cat2) : ['내역 없음'];
  const nextData = subItems.length ? subItems.map((s) => s.amount) : [1];
  const nextBgColors = subItems.length
    ? subItems.map((s) =>
        activeFilterC2 !== 'ALL' && activeFilterC2 !== s.cat2 ? s.color + '38' : s.color
      )
    : [emptyRingColor];

  const handleSubDonutClick = (_evt, elements) => {
    if (!subItems.length || !elements || !elements.length) {
      if (activeFilterC2 !== 'ALL') {
        window.toggleSubcategoryFilter('ALL');
      }
      return;
    }
    const clickedSub = subItems[elements[0].index]?.cat2;
    if (clickedSub) {
      window.toggleSubcategoryFilter(clickedSub);
    }
  };

  const renderContextKey = `${state.currentUser}|${state.selectedMonth}|${state.analyticsScope}|${cat1}|${catTheme.color}`;
  const renderDataSig = subItems.map((s) => `${s.cat2}:${s.amount}:${s.count}`).join('|');
  const existingCanvas = document.getElementById('focusedCat2PieChart');
  const canUpdateInPlace =
    !panelEl.classList.contains('hidden') &&
    panelEl.dataset.contextKey === renderContextKey &&
    panelEl.dataset.dataSig === renderDataSig &&
    focusedCat2PieChartInstance &&
    existingCanvas &&
    focusedCat2PieChartInstance.canvas === existingCanvas;

  if (canUpdateInPlace) {
    panelEl.querySelectorAll('.focused-subcat-row[data-cat2]').forEach((rowEl) => {
      const rowCat2 = rowEl.dataset.cat2;
      const isSel = activeFilterC2 === rowCat2;
      const isDim = activeFilterC2 !== 'ALL' && !isSel;
      rowEl.classList.toggle('active', isSel);
      rowEl.classList.toggle('dimmed', isDim);
    });

    const headActionEl = panelEl.querySelector('.focused-subcat-head-action');
    if (headActionEl) {
      headActionEl.innerHTML =
        activeFilterC2 !== 'ALL'
          ? `<button type="button" class="focused-subcat-clear-btn inline-svg-link" onclick="toggleSubcategoryFilter('ALL')"><span>상세 필터 해제</span>${ACTION_SVGS.close}</button>`
          : `<span class="focused-subcat-hint">항목 클릭 시 내역 필터</span>`;
    }

    const centerWrapEl = panelEl.querySelector('.focused-subcat-center');
    const centerLblEl = panelEl.querySelector('.focused-subcat-center-label');
    const centerValEl = panelEl.querySelector('.focused-subcat-center-value');
    const centerCntEl = panelEl.querySelector('.focused-subcat-center-count');
    if (centerLblEl) centerLblEl.textContent = centerLabelTxt;
    if (centerValEl) centerValEl.textContent = centerValueTxt;
    if (centerCntEl) centerCntEl.textContent = centerCountTxt;
    if (centerWrapEl) {
      centerWrapEl.classList.remove('pulsing');
      void centerWrapEl.offsetWidth;
      centerWrapEl.classList.add('pulsing');
    }

    focusedCat2PieChartInstance.data.labels = nextLabels;
    focusedCat2PieChartInstance.data.datasets[0].data = nextData;
    focusedCat2PieChartInstance.data.datasets[0].backgroundColor = nextBgColors;
    focusedCat2PieChartInstance.data.datasets[0].borderColor = donutBorderColor;
    focusedCat2PieChartInstance.options.onClick = handleSubDonutClick;
    focusedCat2PieChartInstance.update();
    return;
  }

  if (focusedCat2PieChartInstance) {
    focusedCat2PieChartInstance.destroy();
    focusedCat2PieChartInstance = null;
  }

  const subRowsHtml =
    subItems.length === 0
      ? `<div class="focused-subcat-empty">이번 달 '${escapeHtml(cat1)}' 지출 내역이 없습니다</div>`
      : subItems
          .map((sub, idx) => {
            const isSel = activeFilterC2 === sub.cat2;
            const isDim = activeFilterC2 !== 'ALL' && !isSel;
            const barW = Math.min(100, Math.max(4, sub.pct));
            return `
              <button
                type="button"
                class="focused-subcat-row ${isSel ? 'active' : ''} ${isDim ? 'dimmed' : ''}"
                data-cat2="${escapeHtml(sub.cat2)}"
                style="--subcat-idx:${idx};"
                onclick="toggleSubcategoryFilter('${escapeJsArg(sub.cat2)}')"
                title="클릭하여 '${escapeHtml(sub.cat2)}' 내역 필터"
              >
                <div class="focused-subcat-row-top">
                  <span class="focused-subcat-name-wrap">
                    <span class="focused-subcat-dot" style="background:${sub.color}"></span>
                    <span class="focused-subcat-name">${escapeHtml(sub.cat2)}</span>
                    <span class="focused-subcat-cnt">${sub.count}건</span>
                  </span>
                  <span class="focused-subcat-vals">
                    <span class="focused-subcat-amt">${formatKRW(sub.amount)}</span>
                    <span class="focused-subcat-pct" style="color:${sub.color}">${sub.pct}%</span>
                  </span>
                </div>
                <div class="focused-subcat-bar-track">
                  <div class="focused-subcat-bar-fill" style="width:${barW}%; background:${sub.color};"></div>
                </div>
              </button>
            `;
          })
          .join('');

  const isFreshEntrance =
    panelEl.classList.contains('hidden') || panelEl.dataset.contextKey !== renderContextKey;
  panelEl.dataset.contextKey = renderContextKey;
  panelEl.dataset.dataSig = renderDataSig;
  panelEl.classList.remove('hidden');
  panelEl.innerHTML = `
    <div class="focused-subcat-head">
      <div class="focused-subcat-title-wrap">
        ${renderCatAvatarHtml(cat1, 'sm')}
        <div class="focused-subcat-title-texts">
          <strong class="focused-subcat-title">${escapeHtml(cat1)} 상세분류 도넛</strong>
          <span class="focused-subcat-sub">${subItems.length}개 상세분류 · ${catExps.length}건 (${formatKRW(catTotal)})</span>
        </div>
      </div>
      <div class="focused-subcat-head-action">
        ${
          activeFilterC2 !== 'ALL'
            ? `<button type="button" class="focused-subcat-clear-btn inline-svg-link" onclick="toggleSubcategoryFilter('ALL')"><span>상세 필터 해제</span>${ACTION_SVGS.close}</button>`
            : `<span class="focused-subcat-hint">항목 클릭 시 내역 필터</span>`
        }
      </div>
    </div>

    <div class="focused-subcat-body">
      <div class="focused-subcat-canvas-wrap">
        <canvas id="focusedCat2PieChart"></canvas>
        <div class="focused-subcat-center">
          <span class="focused-subcat-center-label">${escapeHtml(centerLabelTxt)}</span>
          <strong class="focused-subcat-center-value">${centerValueTxt}</strong>
          <span class="focused-subcat-center-count">${centerCountTxt}</span>
        </div>
      </div>
      <div class="focused-subcat-list">
        ${subRowsHtml}
      </div>
    </div>
  `;

  if (isFreshEntrance) {
    panelEl.classList.remove('entering');
    void panelEl.offsetWidth;
    panelEl.classList.add('entering');
  } else {
    panelEl.classList.remove('entering');
  }

  const canvasEl = document.getElementById('focusedCat2PieChart');
  if (!canvasEl) return;

  const ctx = canvasEl.getContext('2d');
  focusedCat2PieChartInstance = new Chart(ctx, {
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
      animation: {
        duration: 440,
        animateRotate: true,
        animateScale: true
      },
      cutout: '62%',
      onClick: handleSubDonutClick,
      plugins: {
        legend: { display: false },
        tooltip: {
          callbacks: {
            label: (context) => {
              if (!subItems.length) return '지출 없음';
              const s = subItems[context.dataIndex];
              if (!s) return '';
              return ` ${s.cat2}: ${formatKRW(s.amount)} (${s.pct}% · ${s.count}건)`;
            }
          }
        }
      }
    }
  });
}

function renderComparisonOverview(currExps, baseline, ym = state.selectedMonth) {
  const currTotal = currExps.reduce((s, e) => s + Number(e.amount || 0), 0);
  const prevTotal = baseline.total || 0;

  const currSaving = currExps.filter((e) => e.category1 === '저축').reduce((s, e) => s + Number(e.amount || 0), 0);
  const prevSaving = baseline.saving || 0;

  const currConsume = currTotal - currSaving;
  const prevConsume = baseline.consume || 0;

  const currDays = getDaysInMonth(ym);
  const prevDays = baseline.daysInPeriod || 30;
  const currAvgDaily = Math.round(currConsume / currDays);
  const prevAvgDaily = Math.round(prevConsume / prevDays);

  const cards = [
    {
      title: '총 지출',
      iconKey: 'card',
      iconTone: 'indigo',
      prevVal: prevTotal,
      currVal: currTotal,
      invertColor: false
    },
    {
      title: '순수 소비',
      iconKey: 'cart',
      iconTone: 'amber',
      prevVal: prevConsume,
      currVal: currConsume,
      invertColor: false
    },
    {
      title: '월간 저축',
      iconKey: 'coin',
      iconTone: 'emerald',
      prevVal: prevSaving,
      currVal: currSaving,
      invertColor: true
    },
    {
      title: `일평균 소비 (${currDays}일)`,
      iconKey: 'chart',
      iconTone: 'sky',
      prevVal: prevAvgDaily,
      currVal: currAvgDaily,
      invertColor: false
    }
  ];

  const container = document.getElementById('comparisonOverviewGrid');
  if (!container) return;
  container.innerHTML = cards
    .map((c) => {
      const diff = c.currVal - c.prevVal;
      const pct = c.prevVal > 0 ? Math.round((diff / c.prevVal) * 100) : 0;
      const maxPair = Math.max(c.currVal, c.prevVal, 1);
      const prevBarW = c.prevVal > 0 ? Math.max(4, Math.round((c.prevVal / maxPair) * 100)) : 0;
      const currBarW = c.currVal > 0 ? Math.max(4, Math.round((c.currVal / maxPair) * 100)) : 0;
      let diffClass = '';
      if (diff > 0) diffClass = c.invertColor ? 'text-emerald' : 'text-rose';
      if (diff < 0) diffClass = c.invertColor ? 'text-rose' : 'text-emerald';

      return `
        <div class="comp-box">
          <div class="comp-box-head">
            <span class="comp-box-icon-wrap ${c.iconTone}">${FINLOG_ICON_MAP[c.iconKey] || ''}</span>
            <span class="comp-box-title">${escapeHtml(c.title)}</span>
          </div>
          <div class="comp-row">
            <span class="comp-row-label">${escapeHtml(baseline.shortLabel || '전월')}</span>
            <strong class="comp-row-prev-val">${formatKRW(c.prevVal)}</strong>
          </div>
          <div class="comp-row">
            <span class="comp-row-curr-label">당월</span>
            <strong class="comp-row-curr-val">${formatKRW(c.currVal)}</strong>
          </div>
          <div class="comp-mini-bars" aria-hidden="true">
            <div class="comp-mini-track">
              <div class="comp-mini-fill prev" style="width:${prevBarW}%;"></div>
            </div>
            <div class="comp-mini-track">
              <div class="comp-mini-fill curr ${c.iconTone}" style="width:${currBarW}%;"></div>
            </div>
          </div>
          <div class="comp-diff ${diffClass}">
            <span>증감</span>
            <span>${formatSignedKRW(diff)} (${diff > 0 ? '+' : ''}${pct}%)</span>
          </div>
        </div>
      `;
    })
    .join('');
}

function renderMonthComparisonChartAndTable(currExps, baseline) {
  const boardEl = document.getElementById('compareVisualBoard');
  if (!boardEl) return;

  const prevMap = baseline.catMap || {};
  const currMap = {};
  currExps.forEach((e) => {
    currMap[e.category1] = (currMap[e.category1] || 0) + Number(e.amount || 0);
  });

  const catSet = new Set([
    ...Object.keys(state.categories),
    ...Object.keys(currMap),
    ...Object.keys(prevMap)
  ]);

  if (state.analyticsScope === 'consume') {
    catSet.delete('저축');
  }

  const currTotal = Object.values(currMap).reduce((s, v) => s + v, 0);
  const shortBase = baseline.shortLabel || '전월';
  const periodTitle = baseline.periodTitle || '전월 대비';

  const rows = Array.from(catSet)
    .map((cat1) => {
      const prevAmt = prevMap[cat1] || 0;
      const currAmt = currMap[cat1] || 0;
      const diff = currAmt - prevAmt;
      const pct = prevAmt > 0 ? Math.round((diff / prevAmt) * 100) : currAmt > 0 ? 100 : 0;
      const currShare = currTotal > 0 ? Math.round((currAmt / currTotal) * 1000) / 10 : 0;
      const theme = getCategoryTheme(cat1);
      return { cat1, prevAmt, currAmt, diff, pct, currShare, color: theme.color };
    })
    .filter((r) => r.prevAmt > 0 || r.currAmt > 0);

  if (state.compSortMode === 'diff') {
    rows.sort((a, b) => Math.abs(b.diff) - Math.abs(a.diff) || b.currAmt - a.currAmt);
  } else {
    rows.sort((a, b) => b.currAmt - a.currAmt || b.prevAmt - a.prevAmt);
  }

  if (rows.length === 0) {
    boardEl.innerHTML = `
      <div class="empty-feed-state" style="padding: 36px 20px;">
        <div class="cat-svg-avatar" style="background:var(--user-accent-soft, #eef2ff); color:var(--user-accent, #4f46e5); margin:0 auto 10px;">
          ${FINLOG_ICON_MAP.chart}
        </div>
        <div style="font-weight:700; color:var(--text-main); margin-bottom:4px;">비교할 지출 데이터가 없습니다</div>
        <div style="font-size:12.5px; color:var(--text-muted);">선택한 비교 기간과 당월에 기록된 내역이 있으면 상세 막대 비교가 표시됩니다.</div>
      </div>
    `;
    return;
  }

  const maxBarAmt = Math.max(...rows.map((r) => Math.max(r.currAmt, r.prevAmt)), 1);

  boardEl.innerHTML = rows
    .map((r) => {
      const isSaving = r.cat1 === '저축';
      const currWidthPct = r.currAmt > 0 ? Math.max(3, Math.round((r.currAmt / maxBarAmt) * 100)) : 0;
      const prevWidthPct = r.prevAmt > 0 ? Math.max(3, Math.round((r.prevAmt / maxBarAmt) * 100)) : 0;

      let badgeClass = 'same';
      let badgeText = '변동 없음';
      let subPctText = `${shortBase}과 동일`;

      if (r.diff > 0) {
        badgeClass = isSaving ? 'down' : 'up';
        badgeText = `${formatSignedKRW(r.diff)}`;
        subPctText = r.prevAmt === 0 ? '신규 지출 (NEW)' : `${periodTitle} ▲ ${Math.abs(r.pct)}%`;
      } else if (r.diff < 0) {
        badgeClass = isSaving ? 'up' : 'down';
        badgeText = `${formatSignedKRW(r.diff)}`;
        subPctText = `${periodTitle} ▼ ${Math.abs(r.pct)}%`;
      }

      return `
        <div
          class="mom-comp-row clickable-comp-row"
          onclick="drillDownToCategoryExpenses('${escapeJsArg(r.cat1)}')"
          title="클릭하여 '${escapeHtml(r.cat1)}' 상세 지출 내역 보기"
        >
          <div class="mom-cat-col">
            ${renderCatAvatarHtml(r.cat1)}
            <div class="mom-cat-meta">
              <strong>${escapeHtml(r.cat1)}</strong>
              <small>당월 비중 ${r.currShare}% <span class="comp-drilldown-hint inline-svg-link"><span>내역</span>${ACTION_SVGS.externalLink}</span></small>
            </div>
          </div>

          <div class="mom-bars-col">
            <div class="mom-bar-line curr">
              <span class="mom-bar-tag">당월</span>
              <div class="mom-bar-track">
                <div class="mom-bar-fill" style="width:${currWidthPct}%; background:${r.color};"></div>
              </div>
              <span class="mom-bar-val">${formatKRW(r.currAmt)}</span>
            </div>

            <div class="mom-bar-line prev">
              <span class="mom-bar-tag">${escapeHtml(shortBase)}</span>
              <div class="mom-bar-track">
                <div class="mom-bar-fill" style="width:${prevWidthPct}%; background:#cbd5e1;"></div>
              </div>
              <span class="mom-bar-val">${formatKRW(r.prevAmt)}</span>
            </div>
          </div>

          <div class="mom-diff-col">
            <span class="mom-diff-badge ${badgeClass}">${badgeText}</span>
            <span class="mom-diff-pct-sub">${subPctText}</span>
          </div>
        </div>
      `;
    })
    .join('');
}

window.drillDownToCategoryExpenses = function (cat1) {
  if (!cat1) return;
  switchTab('tab-expenses');
  window.selectCategoryFilterChip(cat1);
  setTimeout(() => {
    const listCard = document.querySelector('#tab-expenses .list-card');
    if (listCard) {
      listCard.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, 60);
  showToast(`'${cat1}' 상세 지출 내역으로 이동했습니다.`);
};

