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
            <span class="flow-arrow">→</span>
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
  const centerLabelEl = document.getElementById('cat1DonutCenterLabel');
  const centerValueEl = document.getElementById('cat1DonutCenterValue');
  const centerCountEl = document.getElementById('cat1DonutCenterCount');

  if (activeFilterC1 !== 'ALL' && (map[activeFilterC1] || state.categories[activeFilterC1])) {
    const selInfo = map[activeFilterC1] || { amount: 0, count: 0 };
    const selPct = total > 0 ? Math.round((selInfo.amount / total) * 1000) / 10 : 0;
    if (centerLabelEl) centerLabelEl.textContent = `${activeFilterC1} · ${selPct}%`;
    if (centerValueEl) centerValueEl.textContent = formatKRW(selInfo.amount);
    if (centerCountEl) centerCountEl.textContent = `${selInfo.count}건`;
  } else {
    if (centerLabelEl) {
      centerLabelEl.textContent = isConsumeOnly ? '순수 소비 합계' : '당월 전체 지출';
    }
    if (centerValueEl) centerValueEl.textContent = formatKRW(total);
    if (centerCountEl) centerCountEl.textContent = `총 ${exps.length}건`;
  }

  const listEl = document.getElementById('cat1BreakdownList');
  if (sorted.length === 0) {
    listEl.innerHTML = `<div style="color:#94a3b8; font-size:13px; padding:16px; grid-column: 1 / -1; text-align:center;">내역 없음</div>`;
  } else {
    listEl.innerHTML = sorted
      .map((item, rankIdx) => {
        const isActive = activeFilterC1 === item.cat1;
        const isSavingCat = item.cat1 === '저축';

        let barWidth = 0;
        let toneCls = 'same';
        let modeBadgeText = '';
        let subLeftText = '';
        let subRightHtml = '';

        if (!isTargetMode) {
          // Mode 1: 전월 비교 (컨셉: 전월 대비 당월 지출 비율 % 및 증감률 색상)
          subLeftText = `전월 ${formatKRW(item.prevAmount)}`;
          if (item.prevAmount === 0 && item.amount === 0) {
            barWidth = 0;
            toneCls = 'same';
            modeBadgeText = '0%';
            subRightHtml = `<span class="cat-glance-mom same">전월·당월 0원</span>`;
          } else if (item.prevAmount === 0) {
            barWidth = Math.min(100, Math.max(8, item.pct));
            toneCls = isSavingCat ? 'ok' : 'warn';
            modeBadgeText = 'NEW';
            subRightHtml = `<span class="cat-glance-mom ${toneCls}">신규 (+${formatKRW(item.amount)})</span>`;
          } else {
            const diff = item.amount - item.prevAmount;
            const absDiffPct = Math.abs(item.momDiffPct);
            barWidth = item.amount > 0 ? Math.min(100, Math.max(4, item.momRatioPct)) : 0;
            modeBadgeText = `${item.momRatioPct}%`;

            if (diff === 0) {
              toneCls = 'same';
              subRightHtml = `<span class="cat-glance-mom same">전월 동일 (0%)</span>`;
            } else if (diff > 0) {
              if (isSavingCat) {
                toneCls = 'ok';
              } else {
                toneCls = item.momRatioPct > 115 ? 'over' : 'warn';
              }
              subRightHtml = `<span class="cat-glance-mom ${toneCls}">▲${absDiffPct}% (+${formatKRW(Math.abs(diff))})</span>`;
            } else {
              toneCls = isSavingCat ? 'warn' : 'ok';
              subRightHtml = `<span class="cat-glance-mom ${toneCls}">▼${absDiffPct}% (-${formatKRW(Math.abs(diff))})</span>`;
            }
          }
        } else {
          // Mode 2: 목표 대비 (컨셉: 설정 목표 대비 당월 소진율 % 및 여유/주의/초과 색상)
          if (item.budgetAmt > 0 && item.budgetPct !== null) {
            if (isSavingCat) {
              toneCls = item.budgetPct >= 100 ? 'ok' : item.budgetPct >= 60 ? 'warn' : 'over';
            } else {
              toneCls = item.budgetPct > 100 ? 'over' : item.budgetPct >= 80 ? 'warn' : 'ok';
            }
            barWidth = item.amount > 0 ? Math.min(100, Math.max(4, item.budgetPct)) : 0;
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
            onclick="toggleDonutCategoryFilter('${escapeJsArg(item.cat1)}')"
          >
            <div class="breakdown-item-main">
              <div class="breakdown-left">
                <span class="breakdown-rank-num">${rankIdx + 1}</span>
                ${renderCatAvatarHtml(item.cat1, 'xs')}
                <div class="breakdown-cat-texts">
                  <div class="breakdown-cat-title-line">
                    <strong>${escapeHtml(item.cat1)}</strong>
                    <span class="breakdown-share-tag">비중 ${item.pct}%</span>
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
          borderWidth: 3,
          borderRadius: 5,
          borderColor: donutBorderColor,
          hoverOffset: 8
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      animation: {
        duration: 320
      },
      cutout: '62%',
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

// Render separate pie chart per 분류 (Category 1)
function renderPerCategorySubCharts(exps) {
  subPieChartInstances.forEach((inst) => inst.destroy());
  subPieChartInstances = [];

  const gridEl = document.getElementById('perCategorySubChartsGrid');
  if (!gridEl) return;

  const grandTotal = exps.reduce((s, e) => s + Number(e.amount || 0), 0);

  const groupMap = {};
  exps.forEach((e) => {
    const c1 = e.category1 || '기타';
    const c2 = e.category2 || '기타';
    const amt = Number(e.amount || 0);
    if (!groupMap[c1]) {
      groupMap[c1] = { total: 0, count: 0, subs: {} };
    }
    groupMap[c1].total += amt;
    groupMap[c1].count += 1;
    if (!groupMap[c1].subs[c2]) {
      groupMap[c1].subs[c2] = { amount: 0, count: 0 };
    }
    groupMap[c1].subs[c2].amount += amt;
    groupMap[c1].subs[c2].count += 1;
  });

  const sortedGroups = Object.entries(groupMap)
    .map(([cat1, data]) => ({
      cat1,
      total: data.total,
      count: data.count,
      shareOfMonth: grandTotal > 0 ? Math.round((data.total / grandTotal) * 1000) / 10 : 0,
      subs: Object.entries(data.subs)
        .map(([cat2, sInfo]) => ({
          cat2,
          amount: sInfo.amount,
          count: sInfo.count,
          pctInGroup: data.total > 0 ? Math.round((sInfo.amount / data.total) * 1000) / 10 : 0
        }))
        .sort((a, b) => b.pctInGroup - a.pctInGroup || b.amount - a.amount)
    }))
    .sort((a, b) => b.shareOfMonth - a.shareOfMonth || b.total - a.total);

  if (sortedGroups.length === 0) {
    gridEl.innerHTML = `<div style="grid-column: 1 / -1; text-align:center; padding: 28px; color:#94a3b8;">데이터 없음</div>`;
    return;
  }

  gridEl.innerHTML = sortedGroups
    .map((grp, grpIdx) => {
      const canvasId = `subPieCanvas-${grpIdx}`;
      const subRowsHtml = grp.subs
        .map((sub, subIdx) => {
          const color = CHART_COLORS[(grpIdx * 2 + subIdx) % CHART_COLORS.length];
          const barW = Math.min(100, Math.max(4, sub.pctInGroup));
          return `
            <div class="subcat-mini-row">
              <div class="subcat-mini-row-top">
                <div class="breakdown-left">
                  <span class="color-dot" style="background:${color}"></span>
                  <strong>${escapeHtml(sub.cat2)}</strong>
                </div>
                <div class="breakdown-right">
                  <span style="font-weight:700;">${formatKRW(sub.amount)}</span>
                  <span class="breakdown-pct" style="color:${color};">${sub.pctInGroup}%</span>
                </div>
              </div>
              <div class="subcat-mini-bar-track">
                <div class="subcat-mini-bar-fill" style="width:${barW}%; background:${color};"></div>
              </div>
            </div>
          `;
        })
        .join('');

      return `
        <div class="subcat-pie-card">
          <div class="subcat-pie-head">
            <div class="subcat-pie-title">
              ${renderCatAvatarHtml(grp.cat1, 'sm')}
              <span>${escapeHtml(grp.cat1)}</span>
              <span class="kpi-badge">${grp.shareOfMonth}%</span>
            </div>
            <span class="subcat-pie-total">${formatKRW(grp.total)}</span>
          </div>

          <div class="subcat-canvas-box">
            <canvas id="${canvasId}"></canvas>
          </div>

          <div class="subcat-mini-list">
            ${subRowsHtml}
          </div>
        </div>
      `;
    })
    .join('');

  const subDonutBorder = isDarkModeActive() ? '#1e293b' : '#ffffff';
  sortedGroups.forEach((grp, grpIdx) => {
    const canvas = document.getElementById(`subPieCanvas-${grpIdx}`);
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const colors = grp.subs.map((_, subIdx) => CHART_COLORS[(grpIdx * 2 + subIdx) % CHART_COLORS.length]);

    const chart = new Chart(ctx, {
      type: 'doughnut',
      data: {
        labels: grp.subs.map((s) => s.cat2),
        datasets: [
          {
            data: grp.subs.map((s) => s.amount),
            backgroundColor: colors,
            borderWidth: 2,
            borderColor: subDonutBorder
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        cutout: '60%',
        plugins: {
          legend: { display: false },
          tooltip: {
            callbacks: {
              label: (context) => {
                const sub = grp.subs[context.dataIndex];
                return ` ${sub.cat2}: ${formatKRW(sub.amount)} (${sub.pctInGroup}%)`;
              }
            }
          }
        }
      }
    });
    subPieChartInstances.push(chart);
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
      prevVal: prevTotal,
      currVal: currTotal,
      invertColor: false
    },
    {
      title: '순수 소비',
      prevVal: prevConsume,
      currVal: currConsume,
      invertColor: false
    },
    {
      title: '월간 저축',
      prevVal: prevSaving,
      currVal: currSaving,
      invertColor: true
    },
    {
      title: `일평균 소비 (${currDays}일 기준)`,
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
      let diffClass = '';
      if (diff > 0) diffClass = c.invertColor ? 'text-emerald' : 'text-rose';
      if (diff < 0) diffClass = c.invertColor ? 'text-rose' : 'text-emerald';

      return `
        <div class="comp-box">
          <div class="comp-box-title">${escapeHtml(c.title)}</div>
          <div class="comp-row">
            <span style="color:#64748b;">${escapeHtml(baseline.shortLabel || '전월')}</span>
            <strong>${formatKRW(c.prevVal)}</strong>
          </div>
          <div class="comp-row">
            <span style="color:#0f172a; font-weight:600;">당월</span>
            <strong style="color:#4f46e5;">${formatKRW(c.currVal)}</strong>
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
              <small>당월 비중 ${r.currShare}% <span class="comp-drilldown-hint">내역 ↗</span></small>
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

