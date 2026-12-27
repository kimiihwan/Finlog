
function getSelectedExpPaymentMethod() {
  const c1 = document.getElementById('expCategory1')?.value || '';
  if (c1 === '저축') return 'transfer';
  const pm = typeof state.expPaymentMethod === 'string' ? state.expPaymentMethod : 'card';
  if (pm === 'card' || pm === 'cash' || pm === 'transfer' || pm === 'pay' || pm === 'other' || pm === '') {
    return pm;
  }
  return 'card';
}

function getSelectedExpCardPayload() {
  const c1 = document.getElementById('expCategory1')?.value || '';
  if (c1 === '저축') {
    return { paymentMethod: 'transfer', cardId: '', clearCardSnapshot: true };
  }
  const pm = getSelectedExpPaymentMethod();
  if (pm !== 'card' && pm !== 'pay') {
    return { paymentMethod: pm, cardId: '', clearCardSnapshot: true };
  }
  const selVal = document.getElementById('expCardId')?.value || '';
  if (selVal === '__DELETED_SNAPSHOT__') {
    return { paymentMethod: pm, cardId: '', clearCardSnapshot: false };
  }
  return {
    paymentMethod: pm,
    cardId: selVal,
    clearCardSnapshot: Boolean(state.expClearCardSnapshot && !selVal)
  };
}

function syncExpPaymentMethodUI({ preserveInstallment = false } = {}) {
  const c1 = document.getElementById('expCategory1')?.value || '';
  const isSaving = c1 === '저축';
  const pmGroup = document.getElementById('expPaymentMethodGroup');
  const cardBox = document.getElementById('expCardSelectBox');
  const cardLabel = document.getElementById('expCardSelectLabel');
  const legacyHint = document.getElementById('expPaymentLegacyHint');
  const instGroup = document.getElementById('expInstallmentGroup');
  const instCheck = document.getElementById('expInstallmentCheck');
  const instSel = document.getElementById('expInstallmentMonths');
  const pm = getSelectedExpPaymentMethod();

  if (pmGroup) pmGroup.classList.toggle('hidden', isSaving);

  document.querySelectorAll('#expPaymentMethodGrid .payment-method-btn').forEach((btn) => {
    btn.classList.toggle('active', !isSaving && btn.dataset.pm === pm);
  });

  if (legacyHint) {
    if (!isSaving && pm === '') {
      legacyHint.textContent = '기존 미지정 (선택 시 변경)';
      legacyHint.classList.remove('hidden');
    } else if (!isSaving && pm === 'other') {
      legacyHint.textContent = '기타 결제수단 유지 중';
      legacyHint.classList.remove('hidden');
    } else {
      legacyHint.textContent = '';
      legacyHint.classList.add('hidden');
    }
  }

  const showCardBox = !isSaving && (pm === 'card' || pm === 'pay');
  if (cardBox) cardBox.classList.toggle('hidden', !showCardBox);
  if (cardLabel) {
    cardLabel.textContent = pm === 'pay' ? '연결 카드 (선택)' : '카드 선택';
  }
  if (!showCardBox) {
    document.getElementById('quickNewCardBox')?.classList.add('hidden');
  }

  const allowInstallment = !isSaving && (pm === 'card' || pm === 'pay' || pm === '');
  if (instGroup) instGroup.classList.toggle('hidden', !allowInstallment);
  if (!allowInstallment && !preserveInstallment) {
    if (instCheck) instCheck.checked = false;
    if (instSel) {
      instSel.value = '2';
      instSel.disabled = true;
    }
  }

  if (typeof populateExpCardSelect === 'function' && showCardBox) {
    const formEl = document.getElementById('expenseForm');
    const activeLedgerId = formEl?.dataset?.inboxItemId
      ? document.getElementById('expTargetLedger')?.value || formEl.dataset.ownerKey || state.currentUser
      : (document.getElementById('expenseId')?.value && formEl?.dataset?.ownerKey) || state.currentUser;
    const rawCardSel = document.getElementById('expCardId')?.value || '';
    const keepId = rawCardSel === '__DELETED_SNAPSHOT__' ? '' : rawCardSel;
    populateExpCardSelect(
      keepId,
      activeLedgerId,
      keepId ? '' : state.expDeletedCardSnapshotName || ''
    );
  }
}

function setExpPaymentMethod(pm, { preserveInstallment = false, resetCard = false } = {}) {
  const valid = pm === 'card' || pm === 'cash' || pm === 'transfer' || pm === 'pay' || pm === 'other' || pm === '' ? pm : 'card';
  state.expPaymentMethod = valid;
  if (resetCard) {
    state.expDeletedCardSnapshotName = '';
    state.expClearCardSnapshot = false;
    const sel = document.getElementById('expCardId');
    if (sel) sel.value = '';
  }
  syncExpPaymentMethodUI({ preserveInstallment });
  updateInstallmentPreview();
  syncAllCustomSelects();
}

function getSelectedInstallmentMonths() {
  const c1 = document.getElementById('expCategory1')?.value || '';
  const pm = getSelectedExpPaymentMethod();
  const allowInst = c1 !== '저축' && (pm === 'card' || pm === 'pay' || pm === '');
  const instCheck = document.getElementById('expInstallmentCheck');
  const instSel = document.getElementById('expInstallmentMonths');
  if (!allowInst || !instCheck?.checked) return 1;
  return Math.max(2, Number(instSel?.value || 2));
}

function toggleSavingLinkBanner() {
  const c1 = document.getElementById('expCategory1').value;
  const box = document.getElementById('savingAssetLinkBox');
  const rowEl = document.getElementById('expAmountInstallmentRow');
  const instCheck = document.getElementById('expInstallmentCheck');
  const instSel = document.getElementById('expInstallmentMonths');
  const formEl = document.getElementById('expenseForm');
  const activeLedgerId = formEl?.dataset?.inboxItemId
    ? document.getElementById('expTargetLedger')?.value || formEl.dataset.ownerKey || state.currentUser
    : (document.getElementById('expenseId')?.value && formEl?.dataset?.ownerKey) || state.currentUser;

  if (c1 === '저축') {
    box.classList.remove('hidden');
    if (rowEl) rowEl.classList.add('saving-mode');
    if (instCheck) instCheck.checked = false;
    if (instSel) {
      instSel.value = '2';
      instSel.disabled = true;
    }
    populateLinkedAssetSelect('', activeLedgerId);
    autoMatchAccountBySubcategory(document.getElementById('expCategory2').value, activeLedgerId);
  } else {
    box.classList.add('hidden');
    if (rowEl) rowEl.classList.remove('saving-mode');
  }
  syncExpPaymentMethodUI({ preserveInstallment: c1 !== '저축' });
  updateInstallmentPreview();
  syncAllCustomSelects();
}

function addMonthsToDateStr(dateStr, monthOffset) {
  if (!monthOffset) return String(dateStr || '');
  const [y, m, d] = String(dateStr || '').split('-').map(Number);
  if (!y || !m || !d) return String(dateStr || '');
  const totalMonths = y * 12 + (m - 1) + monthOffset;
  const targetY = Math.floor(totalMonths / 12);
  const targetM = (totalMonths % 12) + 1;
  const maxDay = new Date(targetY, targetM, 0).getDate();
  const targetD = Math.min(d, maxDay);
  return `${targetY}-${String(targetM).padStart(2, '0')}-${String(targetD).padStart(2, '0')}`;
}

function updateInstallmentPreview() {
  const instCheck = document.getElementById('expInstallmentCheck');
  const instSel = document.getElementById('expInstallmentMonths');
  const inputArea = document.getElementById('expInstallmentInputArea');
  const instBox = document.getElementById('expInstallmentBox');
  const modePill = document.getElementById('expInstallmentModePill');
  const previewBox = document.getElementById('expInstallmentPreviewBox');
  const amountLabel = document.getElementById('expAmountLabel');
  const c1 = document.getElementById('expCategory1')?.value || '';
  const pm = getSelectedExpPaymentMethod();
  const isEnabled = c1 !== '저축' && (pm === 'card' || pm === 'pay' || pm === '') && Boolean(instCheck?.checked);

  if (instSel) {
    if (isEnabled && (!instSel.value || Number(instSel.value) < 2)) {
      instSel.value = '2';
    }
    instSel.disabled = !isEnabled;
  }

  const months = getSelectedInstallmentMonths();

  if (inputArea) {
    inputArea.classList.toggle('disabled', !isEnabled);
  }
  if (instBox) {
    instBox.classList.toggle('active', isEnabled);
  }
  if (modePill) {
    modePill.textContent = isEnabled ? `${months}개월 할부` : '일시불';
    modePill.classList.toggle('active', isEnabled);
  }

  document.querySelectorAll('.inst-chip[data-inst-months]').forEach((btn) => {
    btn.disabled = !isEnabled;
    btn.classList.toggle('active', isEnabled && Number(btn.dataset.instMonths) === months);
  });

  if (amountLabel) {
    amountLabel.innerHTML =
      months > 1 ? `총 할부 원금 (원) <span class="req">*</span>` : `금액 (원) <span class="req">*</span>`;
  }

  if (!previewBox) return;
  if (months <= 1 || c1 === '저축') {
    previewBox.classList.add('hidden');
    previewBox.innerHTML = '';
    return;
  }

  const totalAmt = parseCommaNumber(document.getElementById('expAmount')?.value || '');
  const startDate = state.dtSelectedDate || getTodayDateStr();
  const endDate = addMonthsToDateStr(startDate, months - 1);
  const startYm = startDate.slice(0, 7).replace('-', '.');
  const endYm = endDate.slice(0, 7).replace('-', '.');

  previewBox.classList.remove('hidden');
  if (totalAmt > 0) {
    const baseAmt = Math.floor(totalAmt / months);
    const firstAmt = baseAmt + (totalAmt - baseAmt * months);
    previewBox.innerHTML = `
      <div class="inst-preview-main">
        <span class="inst-preview-badge">할부 ${months}개월</span>
        <span>매월 <strong>${formatKRW(baseAmt)}</strong>씩 ${months}개월간 나누어 반영됩니다</span>
      </div>
      <div class="inst-preview-sub">
        총 ${formatKRW(totalAmt)}${firstAmt !== baseAmt ? ` (1회차 ${formatKRW(firstAmt)})` : ''} · 반영 기간: ${startYm} ~ ${endYm}
      </div>
    `;
  } else {
    previewBox.innerHTML = `
      <div class="inst-preview-main">
        <span class="inst-preview-badge">할부 ${months}개월</span>
        <span>총 금액을 입력하면 <strong>${months}개월</strong>로 나누어 각 월(${startYm} ~ ${endYm})에 자동 반영됩니다</span>
      </div>
    `;
  }
}

function getLedgerAssetTotalMap(ledgerId) {
  if (!ledgerId || ledgerId === state.currentUser) {
    return getAccountAccumulationMap();
  }
  const profile = state.allProfiles?.[ledgerId];
  const assets = Array.isArray(profile?.assets) ? profile.assets : [];
  const expenses = Array.isArray(profile?.expenses) ? profile.expenses : [];
  const map = {};
  assets.forEach((a) => {
    map[a.id] = { totalAmount: Number(a.initialAmount || 0) };
  });
  expenses
    .filter((e) => e.category1 === '저축' && (!state.selectedMonth || (e.datetime || '').slice(0, 7) <= state.selectedMonth))
    .forEach((e) => {
      if (e.linkedAssetId && map[e.linkedAssetId]) {
        map[e.linkedAssetId].totalAmount += Number(e.amount || 0);
      }
    });
  return map;
}

function populateLinkedAssetSelect(selectedId = '', ledgerId = '') {
  const sel = document.getElementById('expLinkedAsset');
  if (!sel) return;
  const formEl = document.getElementById('expenseForm');
  const resolvedLedgerId =
    ledgerId ||
    (formEl?.dataset?.inboxItemId
      ? document.getElementById('expTargetLedger')?.value || formEl.dataset.ownerKey || state.currentUser
      : (document.getElementById('expenseId')?.value && formEl?.dataset?.ownerKey) || state.currentUser);
  const ledgerAssets =
    typeof getAssetsForLedger === 'function' ? getAssetsForLedger(resolvedLedgerId) : state.assets || [];
  const prev = selectedId !== undefined && selectedId !== '' ? selectedId : sel.value;
  const accMap = getLedgerAssetTotalMap(resolvedLedgerId);

  if (ledgerAssets.length === 0) {
    sel.innerHTML = `<option value="">등록된 계좌 없음 (+ 새 계좌 클릭)</option>`;
    sel.value = '';
    syncAllCustomSelects();
    return;
  }

  sel.innerHTML =
    ledgerAssets
      .map((a) => {
        const info = accMap[a.id];
        const totalTxt = info ? formatKRW(info.totalAmount) : '0원';
        return `<option value="${escapeHtml(a.id)}">${escapeHtml(a.name)} [${escapeHtml(a.type)}] · ${totalTxt}</option>`;
      })
      .join('') +
    `<option value="">계좌 미지정</option>`;

  if (selectedId === '') {
    if (prev && ledgerAssets.some((a) => a.id === prev)) {
      sel.value = prev;
    } else if (ledgerAssets[0]) {
      sel.value = ledgerAssets[0].id;
    }
  } else if (ledgerAssets.some((a) => a.id === selectedId)) {
    sel.value = selectedId;
  } else if (ledgerAssets[0]) {
    sel.value = ledgerAssets[0].id;
  }
  syncAllCustomSelects();
}


function getActiveTabId() {
  const activeBtn = document.querySelector('.tab-btn.active');
  return activeBtn?.dataset?.tab || 'tab-expenses';
}

// Render active view + header badges (inactive tabs render when switched to)
function renderAll() {
  recomputeActiveProfileData();
  const currYm = getCurrentYearMonth();
  const maxNavYm = getMaxNavigableYearMonth();
  if (!state.selectedMonth || state.selectedMonth > maxNavYm) {
    state.selectedMonth = currYm;
  }

  const ym = state.selectedMonth;
  const prevYm = getPrevMonth(ym);

  const nextMonthBtn = document.getElementById('nextMonthBtn');
  if (nextMonthBtn) {
    const isAtMaxMonth = ym >= maxNavYm;
    nextMonthBtn.disabled = isAtMaxMonth;
    nextMonthBtn.classList.toggle('disabled', isAtMaxMonth);
  }
  const currentMonthBtn = document.getElementById('currentMonthBtn');
  if (currentMonthBtn) {
    const isCurrent = ym === currYm;
    currentMonthBtn.disabled = isCurrent;
    currentMonthBtn.classList.toggle('disabled', isCurrent);
  }

  document.getElementById('selectedMonthLabel').textContent =
    ym > currYm ? `${formatMonthLabel(ym)} (예정)` : formatMonthLabel(ym);
  document.querySelectorAll('.month-text-inline').forEach((el) => {
    el.textContent = formatMonthLabel(ym);
  });
  const prevInlineEl = document.getElementById('prevMonthTextInline');
  if (prevInlineEl) {
    prevInlineEl.textContent = formatMonthLabel(prevYm);
  }

  renderTopKpis(ym, prevYm);
  if (typeof renderExpenseIncomeStrip === 'function') {
    renderExpenseIncomeStrip(ym);
  }
  const settingsCardMeta = document.getElementById('settingsCardCountMeta');
  if (settingsCardMeta && typeof getCardsList === 'function') {
    settingsCardMeta.textContent = `${getCardsList().length}장`;
  }

  const activeTab = getActiveTabId();
  if (activeTab === 'tab-analytics') {
    renderAnalyticsTab(ym, prevYm);
  } else if (activeTab === 'tab-assets') {
    renderAssetsTab();
  } else {
    renderExpenseDonutDashboard(ym);
    renderCategoryIconFilterBar(ym);
    renderExpenseList(ym);
  }

  const catModal = document.getElementById('categoryManageModal');
  if (catModal && !catModal.classList.contains('hidden')) {
    renderCategoryManager();
  }
  syncAllCustomSelects();
}

function getMonthExpenses(ym) {
  return (state.expensesByMonth && state.expensesByMonth[ym]) || [];
}

window.switchExpCompareMode = function (mode) {
  state.expCompareMode = mode === 'target' ? 'target' : 'mom';
  const ym = state.selectedMonth;
  renderTopKpis(ym, getPrevMonth(ym));
  renderExpenseDonutDashboard(ym);
};

/** Return unified bar/badge tone ('ok' | 'warn' | 'over') from a ratio percentage. */
function getUnifiedBarTone(pctVal) {
  if (pctVal > 100) return 'over';
  if (pctVal >= 80) return 'warn';
  return 'ok';
}

// 1. Compact Single-Template Comparison Strip (전월 비교 ⇄ 목표 대비 전환)
function renderTopKpis(ym, prevYm) {
  const currExps = getMonthExpenses(ym);
  const prevExps = getMonthExpenses(prevYm);

  const currTotal = currExps.reduce((s, e) => s + Number(e.amount || 0), 0);
  const prevTotal = prevExps.reduce((s, e) => s + Number(e.amount || 0), 0);

  const currSaving = currExps
    .filter((e) => e.category1 === '저축')
    .reduce((s, e) => s + Number(e.amount || 0), 0);
  const prevSaving = prevExps
    .filter((e) => e.category1 === '저축')
    .reduce((s, e) => s + Number(e.amount || 0), 0);

  const currConsume = currTotal - currSaving;
  const prevConsume = prevTotal - prevSaving;

  const isConsumeOnly = state.analyticsScope === 'consume';
  const focusCurr = isConsumeOnly ? currConsume : currTotal;
  const focusPrev = isConsumeOnly ? prevConsume : prevTotal;

  // Compute monthly target budgets from state.budgets
  const budgets = state.budgets || {};
  let totalTarget = 0;
  let savingTarget = 0;
  Object.entries(budgets).forEach(([cat1, amt]) => {
    const val = Math.round(Number(amt) || 0);
    if (val > 0 && state.categories[cat1] !== undefined) {
      totalTarget += val;
      if (cat1 === '저축') savingTarget += val;
    }
  });
  const consumeTarget = Math.max(0, totalTarget - savingTarget);

  const isTargetMode = state.expCompareMode === 'target';
  const momBtn = document.getElementById('expCompMomBtn');
  const targetBtn = document.getElementById('expCompTargetBtn');
  if (momBtn) momBtn.classList.toggle('active', !isTargetMode);
  if (targetBtn) targetBtn.classList.toggle('active', isTargetMode);

  const currValEl = document.getElementById('compactCurrVal');
  const baseValEl = document.getElementById('compactBaseVal');
  const fillEl = document.getElementById('compactCompareFill');
  const badgeEl = document.getElementById('compactStatusBadge');
  const subStatEl = document.getElementById('compactSubStat');
  const metricsAreaEl = document.getElementById('compactCompareMetricsArea');

  if (!isTargetMode) {
    // Mode 1: 전월 비교 (퍼센트 기준 통일 색상: <80% ok, 80~100% warn, >100% over, 0원 same)
    if (metricsAreaEl) {
      metricsAreaEl.onclick = null;
      metricsAreaEl.style.cursor = 'default';
    }
    if (currValEl) currValEl.textContent = formatKRW(focusCurr);
    if (baseValEl) baseValEl.textContent = `/ 전월 ${formatKRW(focusPrev)}`;

    const diff = focusCurr - focusPrev;
    const momRatioPct =
      focusPrev > 0
        ? Math.round((focusCurr / focusPrev) * 1000) / 10
        : focusCurr > 0
        ? 100
        : 0;
    const diffPct =
      focusPrev > 0 ? Math.round((diff / focusPrev) * 1000) / 10 : 0;

    const momTone = focusCurr === 0 ? 'same' : getUnifiedBarTone(momRatioPct);

    if (fillEl) {
      fillEl.className = `compact-compare-fill ${momTone}`;
      fillEl.style.width = `${Math.min(100, Math.max(0, Math.round(momRatioPct)))}%`;
    }

    if (badgeEl && subStatEl) {
      badgeEl.className = `glance-status-pill ${momTone}`;
      subStatEl.className = `compact-sub-stat ${momTone}`;
      if (focusPrev === 0 && focusCurr === 0) {
        badgeEl.textContent = '0%';
        subStatEl.textContent = '0원';
      } else if (focusPrev === 0) {
        badgeEl.textContent = 'NEW';
        subStatEl.textContent = `+${formatKRW(focusCurr)}`;
      } else if (diff > 0) {
        badgeEl.textContent = `${momRatioPct}%`;
        subStatEl.textContent = `▲${Math.abs(diffPct)}% (+${formatKRW(Math.abs(diff))})`;
      } else if (diff < 0) {
        badgeEl.textContent = `${momRatioPct}%`;
        subStatEl.textContent = `▼${Math.abs(diffPct)}% (-${formatKRW(Math.abs(diff))})`;
      } else {
        badgeEl.textContent = '100%';
        subStatEl.textContent = '동일';
      }
    }
  } else {
    // Mode 2: 목표 대비 (퍼센트 기준 통일 색상: <80% ok, 80~100% warn, >100% over, 0원/미설정 same)
    const focusTarget = isConsumeOnly ? consumeTarget : totalTarget;
    const targetCompareSpent =
      !isConsumeOnly && savingTarget === 0 ? currConsume : focusCurr;

    if (metricsAreaEl) {
      metricsAreaEl.onclick = () => window.openBudgetModal();
      metricsAreaEl.style.cursor = 'pointer';
    }
    if (currValEl) currValEl.textContent = formatKRW(targetCompareSpent);

    if (focusTarget > 0) {
      const targetPct = Math.round((targetCompareSpent / focusTarget) * 1000) / 10;
      const remain = focusTarget - targetCompareSpent;
      const statusCls =
        targetCompareSpent === 0 ? 'same' : getUnifiedBarTone(targetPct);

      if (baseValEl) baseValEl.textContent = `/ 목표 ${formatKRW(focusTarget)}`;
      if (fillEl) {
        fillEl.className = `compact-compare-fill ${statusCls}`;
        fillEl.style.width = `${Math.min(100, Math.max(0, Math.round(targetPct)))}%`;
      }
      if (badgeEl) {
        badgeEl.className = `glance-status-pill ${statusCls}`;
        badgeEl.textContent = `${targetPct}%`;
      }
      if (subStatEl) {
        subStatEl.className = `compact-sub-stat ${statusCls}`;
        subStatEl.textContent =
          remain >= 0
            ? `잔여 ${formatKRW(remain)}`
            : `초과 +${formatKRW(Math.abs(remain))}`;
      }
    } else {
      if (baseValEl) baseValEl.textContent = '/ 목표 미설정';
      if (fillEl) {
        fillEl.className = 'compact-compare-fill same';
        fillEl.style.width = '0%';
      }
      if (badgeEl) {
        badgeEl.className = 'glance-status-pill same';
        badgeEl.textContent = '0%';
      }
      if (subStatEl) {
        subStatEl.className = 'compact-sub-stat same';
        subStatEl.innerHTML = `<button type="button" class="compact-set-budget-link" onclick="openBudgetModal()">+ 목표 설정</button>`;
      }
    }
  }

  // Sync top navigation live contextual badges
  const navExpBadge = document.getElementById('navTabExpenseBadge');
  if (navExpBadge) navExpBadge.textContent = `${currExps.length}건`;
  const navRepBadge = document.getElementById('navTabReportBadge');
  if (navRepBadge) navRepBadge.textContent = isMonthCompleted(ym) ? '결산 완료' : '집계 중';
  const navAssetBadge = document.getElementById('navTabAssetBadge');
  if (navAssetBadge) navAssetBadge.textContent = `${state.assets.length}계좌`;

  // Render Installment Schedule Overview Banner (if active or upcoming installments exist)
  const instBannerEl = document.getElementById('installmentOverviewBanner');
  if (instBannerEl) {
    const currInstExps = currExps.filter((e) => e.category1 !== '저축' && Number(e.installmentMonths || 1) > 1);
    const currInstSum = currInstExps.reduce((s, e) => s + Number(e.amount || 0), 0);

    const nextYm = shiftMonth(ym, 1);
    const nextInstExps = getMonthExpenses(nextYm).filter(
      (e) => e.category1 !== '저축' && Number(e.installmentMonths || 1) > 1
    );
    const nextInstSum = nextInstExps.reduce((s, e) => s + Number(e.amount || 0), 0);

    const futureRemainingSum = (state.expenses || [])
      .filter((e) => e.category1 !== '저축' && Number(e.installmentMonths || 1) > 1 && (e.datetime || '').slice(0, 7) > ym)
      .reduce((s, e) => s + Number(e.amount || 0), 0);

    if (currInstExps.length > 0 || nextInstExps.length > 0) {
      instBannerEl.classList.remove('hidden');
      instBannerEl.innerHTML = `
        <div class="inst-overview-left">
          <span class="inst-overview-tag">할부 스케줄</span>
          <span class="inst-overview-stat">당월 할부 <strong>${currInstExps.length}건 · ${formatKRW(currInstSum)}</strong></span>
          ${
            nextInstExps.length > 0
              ? `<span>·</span><span class="inst-overview-stat">다음 달(${formatMonthLabel(nextYm)}) 예정 <strong>${nextInstExps.length}건 · ${formatKRW(nextInstSum)}</strong></span>`
              : ''
          }
          ${
            futureRemainingSum > 0
              ? `<span>·</span><span class="inst-overview-stat">이후 잔여 할부 <strong>${formatKRW(futureRemainingSum)}</strong></span>`
              : ''
          }
        </div>
        ${
          nextInstExps.length > 0
            ? `<button type="button" class="inst-overview-jump-btn inline-svg-link" onclick="selectMonthFromPopover('${nextYm}')"><span>다음 달 예정 할부 보기</span>${ACTION_SVGS.chevronRight}</button>`
            : ''
        }
      `;
    } else {
      instBannerEl.classList.add('hidden');
      instBannerEl.innerHTML = '';
    }
  }
}

// Visual Category Icon Filter Strip (Synced with '전체 / 소비만' scope)
function renderCategoryIconFilterBar(ym) {
  const bar = document.getElementById('categoryIconFilterBar');
  if (!bar) return;

  const currentC1 = document.getElementById('filterCategory1').value;
  const monthExps = getMonthExpenses(ym);
  const isConsumeOnly = state.analyticsScope === 'consume';

  const countMap = {};
  monthExps.forEach((e) => {
    countMap[e.category1] = (countMap[e.category1] || 0) + 1;
  });

  const catKeys = Object.keys(state.categories);

  let html = `
    <button type="button" class="cat-filter-chip ${currentC1 === 'ALL' ? 'active' : ''}" onclick="selectCategoryFilterChip('ALL')">
      <span class="chip-svg-wrap" style="background:#eef2ff; color:#4f46e5;">${ACTION_SVGS.allGrid}</span>
      <span>${isConsumeOnly ? '전체(소비)' : '전체'}</span>
    </button>
  `;

  catKeys.forEach((c1) => {
    const theme = getCategoryTheme(c1);
    const cnt = countMap[c1] || 0;
    const isActive = currentC1 === c1;
    const isDimmedSaving = isConsumeOnly && c1 === '저축' && !isActive;
    html += `
      <button
        type="button"
        class="cat-filter-chip ${isActive ? 'active' : ''}"
        style="${isDimmedSaving ? 'opacity:0.55;' : ''}"
        title="${isDimmedSaving ? '클릭 시 전체 범위로 전환하여 저축 내역을 확인합니다' : ''}"
        onclick="selectCategoryFilterChip('${escapeJsArg(c1)}')"
      >
        <span class="chip-svg-wrap" style="background:${theme.softBg}; color:${theme.color};">${theme.svg}</span>
        <span>${escapeHtml(c1)}</span>
        ${cnt > 0 ? `<span style="opacity:0.75; font-size:11.5px;">${cnt}</span>` : ''}
      </button>
    `;
  });

  bar.innerHTML = html;
}

window.selectCategoryFilterChip = function (c1Val) {
  // If user explicitly clicks '저축' while in '소비만' mode, switch scope to 'all' so savings are visible
  if (c1Val === '저축' && state.analyticsScope === 'consume') {
    state.analyticsScope = 'all';
    document.querySelectorAll('.seg-btn').forEach((b) => {
      b.classList.toggle('active', b.dataset.scope === 'all');
    });
  }
  const sel = document.getElementById('filterCategory1');
  sel.value = c1Val;
  updateFilterCategory2Options();
  renderTopKpis(state.selectedMonth, getPrevMonth(state.selectedMonth));
  renderExpenseDonutDashboard(state.selectedMonth);
  renderCategoryIconFilterBar(state.selectedMonth);
  renderExpenseList(state.selectedMonth);
};

window.toggleDonutCategoryFilter = function (cat1) {
  const sel = document.getElementById('filterCategory1');
  if (!sel) return;
  const nextVal = sel.value === cat1 ? 'ALL' : cat1;
  window.selectCategoryFilterChip(nextVal);
};

// Main Donut Hero Dashboard inside Tab 1 (지출 내역)
function renderExpenseDonutDashboard(ym) {
  const prevYm = getPrevMonth(ym);
  const currExps = getMonthExpenses(ym);
  const prevExps = getMonthExpenses(prevYm);

  const scopeExpsCurr =
    state.analyticsScope === 'consume'
      ? currExps.filter((e) => e.category1 !== '저축')
      : currExps;
  const scopeExpsPrev =
    state.analyticsScope === 'consume'
      ? prevExps.filter((e) => e.category1 !== '저축')
      : prevExps;

  const totalAmt = scopeExpsCurr.reduce((s, e) => s + Number(e.amount || 0), 0);
  const summaryBadge = document.getElementById('donutHeroSummaryBadge');
  if (summaryBadge) {
    summaryBadge.textContent = `${scopeExpsCurr.length}건 · ${formatKRW(totalAmt)}`;
  }

  renderCat1PieAndList(scopeExpsCurr, scopeExpsPrev);
}

window.openBudgetModal = function (focusCat1 = '') {
  renderBudgetModalInputs(focusCat1);
  const modal = document.getElementById('budgetModal');
  if (modal) modal.classList.remove('hidden');
};


// Render a single expense feed item card (Click item to edit; no separate edit button)
function buildExpenseFeedItemHtml(e, assetMap) {
  const isSaving = e.category1 === '저축';
  const linkedName = isSaving
    ? e.linkedAssetId && assetMap.has(e.linkedAssetId)
      ? assetMap.get(e.linkedAssetId)
      : '미지정'
    : '';

  const instMonths = Number(e.installmentMonths || 1);
  const instCurrent = Number(e.installmentCurrent || 1);
  const instTotal = Number(e.installmentTotalAmount || e.amount * instMonths);
  const isInstallment = !isSaving && instMonths > 1;

  const ownerKeyArg = escapeJsArg(e._ownerKey || state.currentUser);
  const expIdArg = escapeJsArg(e.id);

  const pmBadgeHtml = typeof formatExpensePaymentBadgeHtml === 'function' ? formatExpensePaymentBadgeHtml(e) : '';

  return `
    <div
      class="expense-feed-item clickable-row"
      onclick="startEditExpense('${expIdArg}', '${ownerKeyArg}')"
      title="클릭하여 지출 내역 수정"
    >
      <div class="feed-left">
        ${renderCatAvatarHtml(e.category1)}
        <div class="feed-info">
          <div class="feed-title-row">
            <span class="feed-title">${escapeHtml(e.title)}</span>
            ${
              isInstallment
                ? `<span class="installment-badge-inline" title="총 할부원금 ${formatKRW(instTotal)}">할부 ${instCurrent}/${instMonths}회차</span>`
                : ''
            }
            ${
              e.place
                ? `<span class="place-badge-inline">${ACTION_SVGS.pin}<span>${escapeHtml(e.place)}</span></span>`
                : ''
            }
            ${
              isSaving
                ? `<span class="account-badge-inline">${ACTION_SVGS.bank}<span>${escapeHtml(linkedName)}</span></span>`
                : ''
            }
          </div>
          <div class="feed-sub-row">
            <span class="feed-cat-tag">${escapeHtml(e.category1)} · ${escapeHtml(e.category2)}</span>
            ${pmBadgeHtml}
            <span class="feed-meta-sep">·</span>
            <span class="feed-datetime-txt">${escapeHtml(formatShortDatetime(e.datetime))}</span>
            ${
              isInstallment
                ? `<span class="feed-meta-sep">·</span><span class="feed-inst-total">원금 ${formatKRW(instTotal)}</span>`
                : ''
            }
            ${e.memo ? `<span class="feed-meta-sep">·</span><span class="feed-memo" title="${escapeHtml(e.memo)}">${escapeHtml(e.memo)}</span>` : ''}
          </div>
        </div>
      </div>

      <div class="feed-right">
        <span class="feed-amount ${isSaving ? 'saving' : ''}">${isSaving ? '+' : ''}${formatKRW(e.amount)}</span>
        <div class="row-actions" onclick="event.stopPropagation()">
          <button type="button" class="action-icon-btn del" title="삭제" onclick="deleteExpense('${expIdArg}', '${ownerKeyArg}')">
            ${ACTION_SVGS.del}
          </button>
        </div>
      </div>
    </div>
  `;
}

window.resetExpenseFilters = function () {
  const c1 = document.getElementById('filterCategory1');
  const c2 = document.getElementById('filterCategory2');
  const pmSel = document.getElementById('filterPaymentMethod');
  const searchInp = document.getElementById('searchExpenseInput');
  if (c1) c1.value = 'ALL';
  if (c2) c2.value = 'ALL';
  if (pmSel) pmSel.value = 'ALL';
  state.filterPaymentMethod = 'ALL';
  if (searchInp) searchInp.value = '';
  if (state.analyticsScope === 'consume') {
    state.analyticsScope = 'all';
    document.querySelectorAll('.seg-btn').forEach((b) => {
      b.classList.toggle('active', b.dataset.scope === 'all');
    });
  }
  updateFilterCategory2Options();
  renderAll();
};

// 2. Icon-First Expense Feed List (Supports Date Grouping, Sort Options & Donut Scope Sync)
function renderExpenseList(ym) {
  const filterC1 = document.getElementById('filterCategory1').value;
  const filterC2 = document.getElementById('filterCategory2').value;
  const filterPm = document.getElementById('filterPaymentMethod')?.value || state.filterPaymentMethod || 'ALL';
  state.filterPaymentMethod = filterPm;
  const rawKeyword = document.getElementById('searchExpenseInput').value.trim();
  const keyword = rawKeyword.toLowerCase();
  const assetMap = new Map(state.assets.map((a) => [a.id, a.name]));

  document.querySelectorAll('#expenseSortBar .exp-sort-btn').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.expSort === state.expenseSortMode);
  });

  // Render active filter notice bar if any filter is applied
  const noticeBar = document.getElementById('activeFilterNoticeBar');
  if (noticeBar) {
    const activeBadges = [];
    if (state.analyticsScope === 'consume') {
      activeBadges.push(`<span class="active-filter-badge">범위: 순수 소비만</span>`);
    }
    if (filterC1 !== 'ALL') {
      activeBadges.push(`<span class="active-filter-badge">분류: ${escapeHtml(filterC1)}</span>`);
    }
    if (filterC2 !== 'ALL') {
      activeBadges.push(`<span class="active-filter-badge">상세: ${escapeHtml(filterC2)}</span>`);
    }
    if (filterPm !== 'ALL') {
      let pmLabel = filterPm;
      if (filterPm.startsWith('CARD:')) {
        const c = typeof getCardById === 'function' ? getCardById(filterPm.slice(5)) : null;
        pmLabel = c ? `카드: ${c.name}` : '선택 카드';
      } else if (filterPm === 'PM:NONE') {
        pmLabel = '결제수단: 미지정';
      } else if (filterPm.startsWith('PM:')) {
        pmLabel = `결제수단: ${typeof getPaymentMethodLabel === 'function' ? getPaymentMethodLabel(filterPm.slice(3)) : filterPm.slice(3)}`;
      }
      activeBadges.push(`<span class="active-filter-badge">${escapeHtml(pmLabel)}</span>`);
    }
    if (rawKeyword) {
      activeBadges.push(`<span class="active-filter-badge">검색: "${escapeHtml(rawKeyword)}"</span>`);
    }

    if (activeBadges.length > 0) {
      noticeBar.classList.remove('hidden');
      noticeBar.innerHTML = `
        <div class="active-filter-tags">
          <strong>필터 적용 중</strong>
          ${activeBadges.join('')}
        </div>
        <button type="button" class="filter-reset-btn inline-svg-link" onclick="resetExpenseFilters()"><span>필터 초기화</span>${ACTION_SVGS.close}</button>
      `;
    } else {
      noticeBar.classList.add('hidden');
      noticeBar.innerHTML = '';
    }
  }

  let list = [...getMonthExpenses(ym)];

  // Sync with Donut Hero '전체 / 소비만' scope when viewing ALL categories
  if (state.analyticsScope === 'consume' && filterC1 === 'ALL') {
    list = list.filter((e) => e.category1 !== '저축');
  }

  if (filterC1 !== 'ALL') {
    list = list.filter((e) => e.category1 === filterC1);
  }
  if (filterC2 !== 'ALL') {
    list = list.filter((e) => e.category2 === filterC2);
  }
  if (filterPm !== 'ALL') {
    list = list.filter((e) => {
      const ePm = typeof getEffectivePaymentMethod === 'function' ? getEffectivePaymentMethod(e) : e.paymentMethod || '';
      if (filterPm === 'PM:NONE') return !ePm;
      if (filterPm.startsWith('PM:')) return ePm === filterPm.slice(3);
      if (filterPm.startsWith('CARD:')) return e.cardId === filterPm.slice(5);
      return true;
    });
  }
  if (keyword) {
    list = list.filter((e) => {
      const accName = e.linkedAssetId ? assetMap.get(e.linkedAssetId) || '' : '';
      const ownerLabel = e._ownerLabel || e.paidBy || '';
      const payText = typeof formatExpenseSearchPaymentText === 'function' ? formatExpenseSearchPaymentText(e) : '';
      return (
        (e.title || '').toLowerCase().includes(keyword) ||
        (e.place || '').toLowerCase().includes(keyword) ||
        (e.memo || '').toLowerCase().includes(keyword) ||
        (e.category1 || '').toLowerCase().includes(keyword) ||
        (e.category2 || '').toLowerCase().includes(keyword) ||
        ownerLabel.toLowerCase().includes(keyword) ||
        accName.toLowerCase().includes(keyword) ||
        payText.toLowerCase().includes(keyword)
      );
    });
  }

  if (state.expenseSortMode === 'amount-desc') {
    list.sort((a, b) => Number(b.amount || 0) - Number(a.amount || 0) || (b.datetime || '').localeCompare(a.datetime || ''));
  } else {
    list.sort((a, b) => (b.datetime || '').localeCompare(a.datetime || ''));
  }

  const sum = list.reduce((s, e) => s + Number(e.amount || 0), 0);
  const scopeSuffix = state.analyticsScope === 'consume' && filterC1 === 'ALL' ? ' (소비)' : '';
  document.getElementById('expenseListSummaryText').textContent = `${list.length}건 · ${formatKRW(sum)}${scopeSuffix}`;

  const feedEl = document.getElementById('expenseTableBody');
  if (list.length === 0) {
    const hasFilter = filterC1 !== 'ALL' || filterC2 !== 'ALL' || Boolean(rawKeyword) || state.analyticsScope === 'consume';
    feedEl.innerHTML = `
      <div class="empty-feed-state">
        <div class="cat-svg-avatar" style="background:#eef2ff; color:#4f46e5; margin-bottom:4px;">
          ${FINLOG_ICON_MAP.tag}
        </div>
        <strong style="color:#334155; font-size:14px;">${hasFilter ? '조건에 맞는 지출 내역이 없습니다' : `${formatMonthLabel(ym)}에 기록된 지출이 없습니다`}</strong>
        <span>${hasFilter ? '다른 분류를 선택하거나 필터를 초기화해보세요.' : '상단의 [지출 추가] 버튼을 눌러 첫 지출을 기록해보세요.'}</span>
        ${hasFilter ? `<button type="button" class="btn btn-outline btn-sm" style="margin-top:6px;" onclick="resetExpenseFilters()">필터 초기화</button>` : ''}
      </div>
    `;
    return;
  }

  if (state.expenseSortMode === 'date-group') {
    const dayGroups = [];
    const groupMap = new Map();
    list.forEach((e) => {
      const dateKey = (e.datetime || '').slice(0, 10) || '날짜 미상';
      if (!groupMap.has(dateKey)) {
        const grp = { dateKey, items: [], consumeSum: 0, savingSum: 0 };
        groupMap.set(dateKey, grp);
        dayGroups.push(grp);
      }
      const grp = groupMap.get(dateKey);
      grp.items.push(e);
      if (e.category1 === '저축') {
        grp.savingSum += Number(e.amount || 0);
      } else {
        grp.consumeSum += Number(e.amount || 0);
      }
    });

    feedEl.innerHTML = dayGroups
      .map((grp) => {
        let dayTitle = grp.dateKey;
        let wkBadgeHtml = '';
        if (grp.dateKey.includes('-')) {
          const [y, m, d] = grp.dateKey.split('-').map(Number);
          if (y && m && d) {
            const dt = new Date(y, m - 1, d);
            const dayIdx = dt.getDay();
            const wk = WEEKDAYS_KO[dayIdx];
            const wkCls = dayIdx === 0 ? 'sun' : dayIdx === 6 ? 'sat' : '';
            dayTitle = `${m}월 ${d}일`;
            wkBadgeHtml = `<span class="day-wk-badge ${wkCls}">${wk}요일</span>`;
          }
        }

        const summaryParts = [];
        if (grp.consumeSum > 0) {
          summaryParts.push(`<span class="day-sum-consume">소비 ${formatKRW(grp.consumeSum)}</span>`);
        }
        if (grp.savingSum > 0) {
          summaryParts.push(`<span class="day-sum-saving">저축 +${formatKRW(grp.savingSum)}</span>`);
        }
        if (summaryParts.length === 0) {
          summaryParts.push(`<span>0원</span>`);
        }

        return `
          <div class="expense-day-group">
            <div class="expense-day-header">
              <div class="expense-day-left">
                <strong class="expense-day-label">${escapeHtml(dayTitle)}</strong>
                ${wkBadgeHtml}
                <span class="expense-day-count">${grp.items.length}건</span>
              </div>
              <div class="expense-day-right">
                ${summaryParts.join('<span class="day-sum-dot">·</span>')}
              </div>
            </div>
            <div class="expense-day-items">
              ${grp.items.map((e) => buildExpenseFeedItemHtml(e, assetMap)).join('')}
            </div>
          </div>
        `;
      })
      .join('');
    return;
  }

  feedEl.innerHTML = list.map((e) => buildExpenseFeedItemHtml(e, assetMap)).join('');
}


// === Historical Expense Title Autocomplete (Suggestions below #expTitle) ===
const CHOSEONG_LIST = [
  'ㄱ', 'ㄲ', 'ㄴ', 'ㄷ', 'ㄸ', 'ㄹ', 'ㅁ', 'ㅂ', 'ㅃ', 'ㅅ',
  'ㅆ', 'ㅇ', 'ㅈ', 'ㅉ', 'ㅊ', 'ㅋ', 'ㅌ', 'ㅍ', 'ㅎ'
];

function extractHangulChoseong(str = '') {
  let out = '';
  for (let i = 0; i < str.length; i++) {
    const code = str.charCodeAt(i) - 0xac00;
    if (code >= 0 && code < 11172) {
      out += CHOSEONG_LIST[Math.floor(code / 588)];
    } else {
      out += str[i];
    }
  }
  return out;
}

function getHistoricalExpenseTitlePool() {
  const map = new Map();
  // Active profile expenses first (sorted newest to oldest)
  const activeSorted = [...(state.expenses || [])].sort((a, b) =>
    (b.datetime || '').localeCompare(a.datetime || '')
  );

  // Also include other profiles' expenses as secondary fallback
  const otherExps = [];
  Object.entries(state.allProfiles || {}).forEach(([uKey, prof]) => {
    if (uKey === state.currentUser) return;
    (prof?.expenses || []).forEach((e) => otherExps.push(e));
  });
  otherExps.sort((a, b) => (b.datetime || '').localeCompare(a.datetime || ''));

  const combined = [...activeSorted, ...otherExps];
  combined.forEach((e) => {
    const title = String(e.title || '').trim();
    if (!title) return;
    const key = title.toLowerCase();
    if (!map.has(key)) {
      map.set(key, {
        title,
        category1: e.category1 || '',
        category2: e.category2 || '',
        place: e.place || '',
        paymentMethod: typeof getEffectivePaymentMethod === 'function' ? getEffectivePaymentMethod(e) : '',
        cardId: e.cardId || '',
        amount: Number(e.amount || 0),
        datetime: e.datetime || '',
        count: 1
      });
    } else {
      map.get(key).count += 1;
    }
  });

  return Array.from(map.values());
}

function highlightQueryMatch(text, query) {
  const rawText = String(text || '');
  const q = String(query || '').trim();
  if (!q) return escapeHtml(rawText);
  const idx = rawText.toLowerCase().indexOf(q.toLowerCase());
  if (idx === -1) return escapeHtml(rawText);
  const before = rawText.slice(0, idx);
  const match = rawText.slice(idx, idx + q.length);
  const after = rawText.slice(idx + q.length);
  return `${escapeHtml(before)}<mark class="exp-suggest-mark">${escapeHtml(match)}</mark>${escapeHtml(after)}`;
}

function getFilteredExpTitleSuggestions(rawQuery) {
  const q = String(rawQuery || '').trim().toLowerCase();
  const pool = getHistoricalExpenseTitlePool();
  if (!q) return [];

  const qChoseong = extractHangulChoseong(q);

  const matched = pool.filter((item) => {
    const tLower = item.title.toLowerCase();
    if (tLower === q) return true;
    if (tLower.includes(q)) return true;
    const tChoseong = extractHangulChoseong(tLower);
    return tChoseong.includes(qChoseong);
  });

  matched.sort((a, b) => {
    const aLower = a.title.toLowerCase();
    const bLower = b.title.toLowerCase();
    const aStarts = aLower.startsWith(q) ? 1 : 0;
    const bStarts = bLower.startsWith(q) ? 1 : 0;
    if (aStarts !== bStarts) return bStarts - aStarts;
    if (b.count !== a.count) return b.count - a.count;
    return (b.datetime || '').localeCompare(a.datetime || '');
  });

  return matched.slice(0, 5);
}

function renderExpTitleSuggestions(rawQuery) {
  const menuEl = document.getElementById('expTitleSuggestMenu');
  if (!menuEl) return;

  const q = String(rawQuery ?? '').trim();
  if (!q) {
    hideExpTitleSuggestions();
    return;
  }

  const list = getFilteredExpTitleSuggestions(q);
  state.expTitleSuggestions = list;
  state.expTitleSuggestIndex = -1;

  if (list.length === 0) {
    hideExpTitleSuggestions();
    return;
  }

  menuEl.innerHTML = list
    .map((item, idx) => {
      const catText = item.category1
        ? `${item.category1}${item.category2 ? ` · ${item.category2}` : ''}`
        : '';
      return `
        <button
          type="button"
          class="exp-title-suggest-item"
          data-suggest-idx="${idx}"
          onmousedown="event.preventDefault(); pickExpTitleSuggestion(${idx})"
        >
          <div class="exp-suggest-left">
            ${item.category1 ? renderCatAvatarHtml(item.category1, 'xs') : ''}
            <span class="exp-suggest-title">${highlightQueryMatch(item.title, q)}</span>
            ${item.place ? `<span class="exp-suggest-place">${escapeHtml(item.place)}</span>` : ''}
          </div>
          <div class="exp-suggest-right">
            ${catText ? `<span class="exp-suggest-cat">${escapeHtml(catText)}</span>` : ''}
            ${item.amount > 0 ? `<span class="exp-suggest-amt">${formatKRW(item.amount)}</span>` : ''}
          </div>
        </button>
      `;
    })
    .join('');

  menuEl.classList.remove('hidden');
}

function updateExpTitleSuggestActiveHighlight() {
  const menuEl = document.getElementById('expTitleSuggestMenu');
  if (!menuEl) return;
  menuEl.querySelectorAll('.exp-title-suggest-item').forEach((btn, i) => {
    const isActive = i === state.expTitleSuggestIndex;
    btn.classList.toggle('active', isActive);
    if (isActive) {
      btn.scrollIntoView({ block: 'nearest' });
    }
  });
}

function hideExpTitleSuggestions() {
  const menuEl = document.getElementById('expTitleSuggestMenu');
  if (menuEl) {
    menuEl.classList.add('hidden');
    menuEl.innerHTML = '';
  }
  state.expTitleSuggestions = [];
  state.expTitleSuggestIndex = -1;
}

window.pickExpTitleSuggestion = function (idx) {
  const item = (state.expTitleSuggestions || [])[idx];
  if (!item) return;

  const titleInput = document.getElementById('expTitle');
  if (titleInput) {
    titleInput.value = item.title;
  }

  // Also prefill category1 & category2 if valid in current categories
  if (item.category1 && state.categories && state.categories[item.category1]) {
    const c1Sel = document.getElementById('expCategory1');
    if (c1Sel) {
      c1Sel.value = item.category1;
      updateExpCategory2Options(item.category2 || '');
      toggleSavingLinkBanner();
    }
  }

  // Prefill place if currently blank
  const placeInput = document.getElementById('expPlace');
  if (placeInput && !placeInput.value.trim() && item.place) {
    placeInput.value = item.place;
  }

  // Prefill payment method & card if historical record has it and card still exists
  if (item.paymentMethod) {
    const hasValidCard = Boolean(item.cardId && typeof getCardById === 'function' && getCardById(item.cardId));
    state.expPaymentMethod = item.paymentMethod;
    state.expDeletedCardSnapshotName = '';
    state.expClearCardSnapshot = false;
    const allowInst = item.paymentMethod === 'card' || item.paymentMethod === 'pay';
    syncExpPaymentMethodUI({ preserveInstallment: allowInst });
    if ((item.paymentMethod === 'card' || item.paymentMethod === 'pay') && typeof populateExpCardSelect === 'function') {
      populateExpCardSelect(hasValidCard ? item.cardId : '', state.currentUser, '');
    }
    updateInstallmentPreview();
  }

  hideExpTitleSuggestions();
  syncAllCustomSelects();

  const amountInp = document.getElementById('expAmount');
  if (amountInp && !amountInp.value.trim()) {
    setTimeout(() => {
      amountInp.focus();
    }, 10);
  }
};

// Expense Popup Modal & CRUD
function openNewExpenseModal() {
  if (typeof clearPassiveToasts === 'function') clearPassiveToasts();
  resetExpenseForm();
  if (typeof syncExpenseModalLedgerBadge === 'function') syncExpenseModalLedgerBadge();
  populateLinkedAssetSelect();
  toggleSavingLinkBanner();
  syncAllCustomSelects();
  document.getElementById('expenseModal').classList.remove('hidden');
  setTimeout(() => {
    document.getElementById('expTitle').focus();
  }, 50);
}

function closeExpenseModal() {
  hideExpTitleSuggestions();
  closeDtPopover();
  closeAllCustomSelects();
  document.getElementById('quickNewAssetBox').classList.add('hidden');
  document.getElementById('expenseModal').classList.add('hidden');
}

window.startEditExpense = function (id, ownerKey = state.currentUser) {
  const exp = state.expenses.find((e) => e.id === id);
  if (!exp) return;
  if (typeof clearPassiveToasts === 'function') clearPassiveToasts();

  const instMonths = Number(exp.installmentMonths || 1);
  const instCurr = Number(exp.installmentCurrent || 1);
  const formEl = document.getElementById('expenseForm');
  if (formEl) {
    formEl.dataset.ownerKey = exp._ownerKey || ownerKey || state.currentUser;
    formEl.dataset.editingInstallment = instMonths > 1 ? 'true' : 'false';
    formEl.dataset.inboxItemId = '';
  }
  state.editingInboxItemId = '';
  const originBanner = document.getElementById('expBanksaladOriginBanner');
  if (originBanner) {
    originBanner.innerHTML = '';
    originBanner.classList.add('hidden');
  }
  document.getElementById('expTargetLedgerGroup')?.classList.add('hidden');
  document.getElementById('expenseInboxDraftBtn')?.classList.add('hidden');
  const submitBtnEl = document.getElementById('expenseSubmitBtn');
  if (submitBtnEl) submitBtnEl.disabled = false;

  const instCheck = document.getElementById('expInstallmentCheck');
  const instSel = document.getElementById('expInstallmentMonths');
  const isInst = instMonths > 1 && exp.category1 !== '저축';
  if (instCheck) {
    instCheck.checked = isInst;
  }
  if (instSel) {
    instSel.value = String(isInst ? instMonths : 2);
  }

  let baseDt = exp.datetime;
  if (instMonths > 1 && exp.installmentGroupId) {
    const firstItem = state.expenses.find(
      (e) => e.installmentGroupId === exp.installmentGroupId && Number(e.installmentCurrent || 1) === 1
    );
    if (firstItem && firstItem.datetime) {
      baseDt = firstItem.datetime;
    } else if (instCurr > 1 && exp.datetime && exp.datetime.includes('T')) {
      const [dPart, tPart] = exp.datetime.split('T');
      baseDt = `${addMonthsToDateStr(dPart, -(instCurr - 1))}T${tPart}`;
    }
  }

  const displayAmount =
    instMonths > 1
      ? Number(exp.installmentTotalAmount || exp.amount * instMonths)
      : Number(exp.amount || 0);

  document.getElementById('expenseId').value = exp.id;
  document.getElementById('expTitle').value = exp.title;
  document.getElementById('expCategory1').value = exp.category1;
  updateExpCategory2Options(exp.category2);

  const editPm = typeof getEffectivePaymentMethod === 'function' ? getEffectivePaymentMethod(exp) : '';
  const hasCardMaster = Boolean(exp.cardId && typeof getCardById === 'function' && getCardById(exp.cardId));
  state.expPaymentMethod = exp.category1 === '저축' ? 'transfer' : editPm;
  state.expDeletedCardSnapshotName = !hasCardMaster && exp.cardName ? exp.cardName : '';
  state.expClearCardSnapshot = false;

  toggleSavingLinkBanner();
  if (exp.category1 !== '저축') {
    if (instCheck) instCheck.checked = isInst;
    if (instSel) instSel.value = String(isInst ? instMonths : 2);
  }
  populateLinkedAssetSelect(exp.linkedAssetId || '');
  document.getElementById('expLinkedAsset').value = exp.linkedAssetId || '';
  if (typeof populateExpCardSelect === 'function') {
    populateExpCardSelect(
      hasCardMaster ? exp.cardId : '',
      exp._ownerKey || ownerKey || state.currentUser,
      state.expDeletedCardSnapshotName
    );
  }
  document.getElementById('expAmount').value = formatCommaNumber(displayAmount);
  setCustomDatetimeValue(baseDt);
  document.getElementById('expPlace').value = exp.place || '';
  document.getElementById('expMemo').value = exp.memo || '';
  syncExpPaymentMethodUI({ preserveInstallment: true });
  updateInstallmentPreview();
  syncAllCustomSelects();

  const noticeEl = document.getElementById('expEditInstallmentNotice');
  if (noticeEl) {
    if (instMonths > 1) {
      noticeEl.textContent = `할부 ${instMonths}개월(${instCurr}/${instMonths}회차) 묶음 내역입니다 · 수정 시 전체 회차에 일괄 반영되며 현재 조회 월이 그대로 유지됩니다.`;
      noticeEl.classList.remove('hidden');
    } else {
      noticeEl.textContent = '';
      noticeEl.classList.add('hidden');
    }
  }

  const extraActionsEl = document.getElementById('expenseEditExtraActions');
  if (extraActionsEl) {
    extraActionsEl.classList.remove('hidden');
  }

  document.getElementById('expenseFormTitle').textContent =
    instMonths > 1 ? `할부 지출 수정 (${instMonths}개월)` : '지출 수정';
  document.getElementById('expenseSubmitBtn').textContent = '저장';
  if (typeof syncExpenseModalLedgerBadge === 'function') syncExpenseModalLedgerBadge();
  hideExpTitleSuggestions();
  document.getElementById('expenseModal').classList.remove('hidden');
};

function resetExpenseForm() {
  const formEl = document.getElementById('expenseForm');
  if (formEl) {
    formEl.dataset.ownerKey = state.currentUser;
    formEl.dataset.editingInstallment = 'false';
    formEl.dataset.inboxItemId = '';
  }
  state.editingInboxItemId = '';
  const originBanner = document.getElementById('expBanksaladOriginBanner');
  if (originBanner) {
    originBanner.innerHTML = '';
    originBanner.classList.add('hidden');
  }
  document.getElementById('expTargetLedgerGroup')?.classList.add('hidden');
  document.getElementById('expenseInboxDraftBtn')?.classList.add('hidden');
  document.getElementById('expenseId').value = '';
  document.getElementById('expTitle').value = '';
  document.getElementById('expAmount').value = '';
  const instCheck = document.getElementById('expInstallmentCheck');
  if (instCheck) instCheck.checked = false;
  const instSel = document.getElementById('expInstallmentMonths');
  if (instSel) {
    instSel.value = '2';
    instSel.disabled = true;
  }
  setCustomDatetimeValue(getDefaultDatetimeForSelectedMonth());
  document.getElementById('expPlace').value = '';
  document.getElementById('expMemo').value = '';
  document.getElementById('quickNewAssetBox').classList.add('hidden');
  document.getElementById('quickNewCardBox')?.classList.add('hidden');
  state.expPaymentMethod = 'card';
  state.expDeletedCardSnapshotName = '';
  state.expClearCardSnapshot = false;
  if (typeof populateExpCardSelect === 'function') {
    populateExpCardSelect('', state.currentUser, '');
  }
  syncExpPaymentMethodUI();
  const noticeEl = document.getElementById('expEditInstallmentNotice');
  if (noticeEl) {
    noticeEl.textContent = '';
    noticeEl.classList.add('hidden');
  }
  const extraActionsEl = document.getElementById('expenseEditExtraActions');
  if (extraActionsEl) {
    extraActionsEl.classList.add('hidden');
  }
  hideExpTitleSuggestions();
  updateInstallmentPreview();

  document.getElementById('expenseFormTitle').textContent = '지출 기록';
  const submitBtnEl = document.getElementById('expenseSubmitBtn');
  if (submitBtnEl) {
    submitBtnEl.textContent = '저장';
    submitBtnEl.disabled = false;
  }
  syncAllCustomSelects();
}

window.deleteExpense = async function (id, ownerKey = state.currentUser) {
  const exp = state.expenses.find((e) => e.id === id);
  if (!exp) return;
  const instMonths = Number(exp.installmentMonths || 1);
  const instCurr = Number(exp.installmentCurrent || 1);
  const targetUser = exp._ownerKey || ownerKey || state.currentUser;

  let backupBaseDt = exp.datetime;
  if (instMonths > 1 && exp.installmentGroupId) {
    const firstItem = state.expenses.find(
      (e) => e.installmentGroupId === exp.installmentGroupId && Number(e.installmentCurrent || 1) === 1
    );
    if (firstItem && firstItem.datetime) {
      backupBaseDt = firstItem.datetime;
    } else if (instCurr > 1 && exp.datetime && exp.datetime.includes('T')) {
      const [dPart, tPart] = exp.datetime.split('T');
      backupBaseDt = `${addMonthsToDateStr(dPart, -(instCurr - 1))}T${tPart}`;
    }
  }
  const backupAmount =
    instMonths > 1
      ? Number(exp.installmentTotalAmount || exp.amount * instMonths)
      : Number(exp.amount || 0);

  if (instMonths > 1) {
    const confirmed = await showConfirmModal({
      title: '할부 내역 전체 삭제',
      message: `'${exp.title}' 할부 내역(${instMonths}개월 전체 회차)을 삭제하시겠습니까?\n모든 월에 분할된 할부 내역이 함께 제거됩니다.`,
      confirmText: '전체 삭제'
    });
    if (!confirmed) return;
  }

  try {
    const res = await apiCall(`/api/expenses/${id}`, {
      method: 'DELETE',
      headers: { 'X-Finlog-User': targetUser }
    });
    const expModal = document.getElementById('expenseModal');
    if (expModal && !expModal.classList.contains('hidden')) {
      closeExpenseModal();
    }
    applyServerState(res.state);

    const backupPayload = {
      title: exp.title,
      category1: exp.category1,
      category2: exp.category2,
      amount: backupAmount,
      datetime: backupBaseDt,
      linkedAssetId: exp.linkedAssetId || '',
      place: exp.place || '',
      memo: exp.memo || '',
      installmentMonths: instMonths,
      paymentMethod: typeof getEffectivePaymentMethod === 'function' ? getEffectivePaymentMethod(exp) : '',
      cardId: exp.cardId || ''
    };
    const toastMsg =
      instMonths > 1
        ? `'${exp.title}' 할부 내역(${instMonths}개월)이 모두 삭제되었습니다.`
        : `'${exp.title}' 내역이 삭제되었습니다.`;
    showToast(toastMsg, {
      duration: 4500,
      actionText: '되돌리기',
      onAction: async () => {
        try {
          const restoreRes = await apiCall('/api/expenses', {
            method: 'POST',
            headers: { 'X-Finlog-User': targetUser },
            body: JSON.stringify(backupPayload)
          });
          applyServerState(restoreRes.state);
          showToast(
            instMonths > 1
              ? `삭제한 할부 내역(${instMonths}개월)이 복구되었습니다.`
              : '삭제한 지출 내역이 복구되었습니다.'
          );
        } catch (restoreErr) {
          showToast('복구 실패: ' + restoreErr.message);
        }
      }
    });
  } catch (err) {
    showToast(err.message);
  }
};

window.duplicateCurrentExpenseToToday = async function () {
  const formEl = document.getElementById('expenseForm');
  const id = document.getElementById('expenseId').value;
  const targetUser = (id && formEl?.dataset?.ownerKey) || state.currentUser;
  const category1 = document.getElementById('expCategory1').value;
  const linkedAssetId = document.getElementById('expLinkedAsset').value;
  const instMonths = getSelectedInstallmentMonths();

  const title = document.getElementById('expTitle').value.trim();
  const amount = parseCommaNumber(document.getElementById('expAmount').value);
  if (!title || amount <= 0) {
    showToast('지출명과 금액을 확인해주세요.');
    return;
  }

  if (instMonths > 1) {
    const confirmed = await showConfirmModal({
      title: '할부 내역 오늘 날짜로 복제',
      message: `'${title}' 내역을 오늘부터 시작하는 ${instMonths}개월 할부(총 ${formatKRW(amount)})로 새로 복제하시겠습니까?`,
      confirmText: '할부 복제',
      confirmClass: 'btn-primary'
    });
    if (!confirmed) return;
  }

  const nowDt = getCurrentLocalDatetime();
  const pmCardPayload = getSelectedExpCardPayload();
  const payload = {
    title,
    category1,
    category2: document.getElementById('expCategory2').value,
    amount,
    datetime: nowDt,
    linkedAssetId: category1 === '저축' ? linkedAssetId : '',
    place: document.getElementById('expPlace').value,
    memo: document.getElementById('expMemo').value,
    installmentMonths: instMonths,
    paymentMethod: pmCardPayload.paymentMethod,
    cardId: pmCardPayload.cardId
  };

  await withButtonLoading(document.getElementById('expenseModalDuplicateBtn'), async () => {
    try {
      const res = await apiCall('/api/expenses', {
        method: 'POST',
        headers: { 'X-Finlog-User': targetUser },
        body: JSON.stringify(payload)
      });
      const createdId = res.expense?.id || (Array.isArray(res.expenses) && res.expenses[0]?.id);
      state.selectedMonth = nowDt.slice(0, 7);
      resetExpenseForm();
      closeExpenseModal();
      applyServerState(res.state);
      showToast(
        instMonths > 1
          ? `'${title}' 내역이 오늘부터 ${instMonths}개월 할부로 복제되었습니다.`
          : `'${title}' 내역이 오늘 날짜로 복제되었습니다.`,
        createdId
          ? {
              duration: 4500,
              actionText: '되돌리기',
              onAction: async () => {
                try {
                  const undoRes = await apiCall(`/api/expenses/${createdId}`, {
                    method: 'DELETE',
                    headers: { 'X-Finlog-User': targetUser }
                  });
                  applyServerState(undoRes.state);
                  showToast('복제한 지출 내역이 취소되었습니다.');
                } catch (undoErr) {
                  showToast('취소 실패: ' + undoErr.message);
                }
              }
            }
          : {}
      );
    } catch (err) {
      showToast(err.message);
    }
  });
};

// Monthly Data Delete List & Handler
function renderMonthlyDeleteList() {
  const listEl = document.getElementById('monthlyDeleteList');
  const incomeListEl = document.getElementById('monthlyIncomeDeleteList');
  if (incomeListEl) {
    const incMonthMap = {};
    (state.incomes || []).forEach((inc) => {
      const ym = String(inc.datetime || '').slice(0, 7);
      if (!ym) return;
      if (!incMonthMap[ym]) incMonthMap[ym] = { count: 0, total: 0 };
      incMonthMap[ym].count += 1;
      incMonthMap[ym].total += Number(inc.amount || 0);
    });
    const incMonths = Object.keys(incMonthMap).sort((a, b) => b.localeCompare(a));
    if (incMonths.length === 0) {
      incomeListEl.innerHTML = `<div style="font-size:12.5px; color:#94a3b8; padding:8px 2px;">저장된 월별 수입 데이터가 없습니다.</div>`;
    } else {
      incomeListEl.innerHTML = incMonths
        .map((ym) => {
          const info = incMonthMap[ym];
          return `
            <div class="monthly-delete-item">
              <div class="monthly-delete-info">
                <strong>${escapeHtml(formatMonthLabel(ym))}</strong>
                <span class="monthly-delete-meta">${info.count}건 · +${formatKRW(info.total)}</span>
              </div>
              <button
                type="button"
                class="btn btn-danger btn-sm"
                onclick="deleteMonthIncomes('${escapeJsArg(ym)}')"
              >
                수입 삭제
              </button>
            </div>
          `;
        })
        .join('');
    }
  }
  if (!listEl) return;

  const currYm = getCurrentYearMonth();
  const monthMap = {};
  state.expenses.forEach((e) => {
    const ym = (e.datetime || '').slice(0, 7);
    if (!ym) return;
    if (!monthMap[ym]) monthMap[ym] = { count: 0, total: 0, instCount: 0 };
    monthMap[ym].count += 1;
    monthMap[ym].total += Number(e.amount || 0);
    if (Number(e.installmentMonths || 1) > 1) {
      monthMap[ym].instCount += 1;
    }
  });

  const months = Object.keys(monthMap).sort((a, b) => b.localeCompare(a));
  if (months.length === 0) {
    listEl.innerHTML = `<div style="font-size:12.5px; color:#94a3b8; padding:8px 2px;">저장된 월별 데이터가 없습니다.</div>`;
    return;
  }

  listEl.innerHTML = months
    .map((ym) => {
      const info = monthMap[ym];
      const isFuture = ym > currYm;
      const instMeta = info.instCount > 0 ? ` · 할부 ${info.instCount}건` : '';
      return `
        <div class="monthly-delete-item">
          <div class="monthly-delete-info">
            <strong>${escapeHtml(formatMonthLabel(ym))}${isFuture ? ' <span style="font-size:11px; color:#4f46e5;">(예정)</span>' : ''}</strong>
            <span class="monthly-delete-meta">${info.count}건 · ${formatKRW(info.total)}${instMeta}</span>
          </div>
          <button
            type="button"
            class="btn btn-danger btn-sm"
            onclick="deleteMonthExpenses('${escapeJsArg(ym)}')"
          >
            월 삭제
          </button>
        </div>
      `;
    })
    .join('');
}

window.deleteMonthExpenses = async function (ym) {
  const monthExps = getMonthExpenses(ym);
  if (monthExps.length === 0) {
    showToast(`${formatMonthLabel(ym)}에 삭제할 내역이 없습니다.`);
    return;
  }
  const instGroups = new Set(
    monthExps.filter((e) => e.installmentGroupId).map((e) => e.installmentGroupId)
  );
  const extraLinkedCount =
    instGroups.size > 0
      ? state.expenses.filter(
          (e) =>
            (e.datetime || '').slice(0, 7) !== ym &&
            e.installmentGroupId &&
            instGroups.has(e.installmentGroupId)
        ).length
      : 0;

  const label = formatMonthLabel(ym);
  const instNotice =
    instGroups.size > 0
      ? `\n\n※ 이 달에 포함된 할부 ${instGroups.size}건(타 월 연결 회차 ${extraLinkedCount}건)도 데이터 정합성을 위해 함께 삭제됩니다.`
      : '';
  const confirmed = await showConfirmModal({
    title: `${label} 전체 삭제`,
    message: `${label} 지출 내역 ${monthExps.length}건을 모두 삭제하시겠습니까?${instNotice}\n이 작업은 되돌릴 수 없습니다.`,
    confirmText: '월 전체 삭제'
  });
  if (!confirmed) {
    return;
  }
  try {
    const res = await apiCall(`/api/expenses/month/${ym}`, { method: 'DELETE' });
    applyServerState(res.state);
    renderMonthlyDeleteList();
    if (res.installmentExtraDeletedCount > 0) {
      showToast(
        `${label} 내역 ${res.monthDeletedCount}건 및 연결 할부 회차 ${res.installmentExtraDeletedCount}건이 삭제되었습니다.`
      );
    } else {
      showToast(`${label} 내역 ${res.deletedCount}건이 삭제되었습니다.`);
    }
  } catch (err) {
    showToast(err.message);
  }
};

