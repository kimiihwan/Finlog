// FinLog Incomes Module (Ledger-scoped CRUD + Unified #incomeModal)

function getIncomeCategoriesList() {
  return Array.isArray(INCOME_CATEGORIES) && INCOME_CATEGORIES.length > 0
    ? INCOME_CATEGORIES
    : ['급여', '부수입', '금융수입', '환급/지원', '용돈/선물', '기타수입'];
}

function getProfileIncomesForMonth(ledgerId, ym) {
  const prof = state.allProfiles?.[ledgerId];
  const list = Array.isArray(prof?.incomes)
    ? prof.incomes
    : ledgerId === state.currentUser && Array.isArray(state.rawIncomes)
    ? state.rawIncomes
    : [];
  const label = getLedgerLabel(ledgerId);
  const ledger = getLedgerById(ledgerId);
  return list
    .filter((inc) => !ym || String(inc.datetime || '').slice(0, 7) === ym)
    .map((inc) => ({
      ...inc,
      _ownerKey: ledgerId,
      _ownerLabel: label,
      _ownerColor: ledger?.color || '#0d9488'
    }));
}

function getMonthIncomes(ym) {
  return (state.incomesByMonth && state.incomesByMonth[ym]) || [];
}

function getIncomeSummaryForLedgers(ym, ledgerIds) {
  const prevYm = getPrevMonth(ym);
  let currTotal = 0;
  let prevTotal = 0;
  const items = [];

  (ledgerIds || []).forEach((lid) => {
    const currList = getProfileIncomesForMonth(lid, ym);
    const prevList = getProfileIncomesForMonth(lid, prevYm);
    currList.forEach((inc) => {
      currTotal += Number(inc.amount || 0);
      items.push(inc);
    });
    prevList.forEach((inc) => {
      prevTotal += Number(inc.amount || 0);
    });
  });

  items.sort((a, b) => String(b.datetime || '').localeCompare(String(a.datetime || '')));
  return {
    currTotal,
    prevTotal,
    diff: currTotal - prevTotal,
    count: items.length,
    items
  };
}

function getActiveIncomeModalLedgerIds() {
  if (state.incomeModalContext === 'home') {
    const ledgers = getLedgersList();
    const defaultLedgers = ledgers.filter((l) => l.isDefault);
    const customLedgers = ledgers.filter((l) => !l.isDefault);
    const useAll = customLedgers.length > 0 && state.homeScope === 'all';
    const included = useAll
      ? ledgers
      : defaultLedgers.length > 0
      ? defaultLedgers
      : ledgers;
    return included.map((l) => l.id);
  }
  return [state.currentUser || 'heehwan'];
}

function populateIncomeCategorySelect(selectedCat = '') {
  const sel = document.getElementById('incomeCategory');
  if (!sel) return;
  const cats = getIncomeCategoriesList();
  const prev = selectedCat || sel.value || cats[0];
  const hasCustom = prev && !cats.includes(prev);

  const opts = cats.map((c) => `<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`);
  if (hasCustom) {
    opts.push(`<option value="${escapeHtml(prev)}">${escapeHtml(prev)}</option>`);
  }
  sel.innerHTML = opts.join('');
  sel.value = prev && (cats.includes(prev) || hasCustom) ? prev : cats[0];
  if (typeof renderCustomSelectVisual === 'function') {
    renderCustomSelectVisual('incomeCategory');
  }
}

function populateIncomeTargetLedgerSelect(selectedLedgerId = '') {
  const sel = document.getElementById('incomeTargetLedger');
  if (!sel) return;
  const ledgers = getLedgersList();
  const fallbackId = ledgers.some((l) => l.id === state.currentUser)
    ? state.currentUser
    : ledgers[0]?.id || 'heehwan';
  const prev = selectedLedgerId || sel.value || fallbackId;
  sel.innerHTML = ledgers
    .map((l) => `<option value="${escapeHtml(l.id)}">${escapeHtml(l.name)}</option>`)
    .join('');
  sel.value = ledgers.some((l) => l.id === prev) ? prev : fallbackId;
  if (typeof renderCustomSelectVisual === 'function') {
    renderCustomSelectVisual('incomeTargetLedger');
  }
}

// === Individual Ledger (#tab-expenses) 1-line Income Strip ===
function renderExpenseIncomeStrip(ym = state.selectedMonth) {
  const strip = document.getElementById('expenseIncomeStrip');
  if (!strip) return;

  const incSummary = getIncomeSummaryForLedgers(ym, [state.currentUser || 'heehwan']);
  const currExps = getMonthExpenses(ym);
  const expTotal = currExps.reduce((s, e) => s + Number(e.amount || 0), 0);
  const savingTotal = currExps
    .filter((e) => e.category1 === '저축')
    .reduce((s, e) => s + Number(e.amount || 0), 0);
  const consumeTotal = expTotal - savingTotal;
  const isConsumeScope = state.analyticsScope === 'consume';
  const focusSpend = isConsumeScope ? consumeTotal : expTotal;
  const netVal = incSummary.currTotal - focusSpend;
  const netRatioPct =
    incSummary.currTotal > 0
      ? Math.round((focusSpend / incSummary.currTotal) * 1000) / 10
      : null;

  strip.classList.remove('hidden');

  if (incSummary.currTotal <= 0) {
    strip.innerHTML = `
      <div class="exp-income-left">
        <span class="exp-income-pill is-empty">이달 수입</span>
        <span class="exp-income-empty-text">수입 미등록</span>
      </div>
      <button type="button" class="btn btn-sm exp-income-cta is-empty-cta" onclick="openIncomeModal({ context: 'ledger', month: '${escapeJsArg(ym)}', focusNew: true })">
        + 수입
      </button>
    `;
    return;
  }

  const netTone = netVal >= 0 ? 'is-ok' : 'is-over';
  const basisLabel = isConsumeScope ? '소비 기준' : '총지출 기준';

  strip.innerHTML = `
    <div class="exp-income-left">
      <span class="exp-income-pill">이달 수입</span>
      <strong class="exp-income-val">${formatKRW(incSummary.currTotal)}</strong>
      <span class="exp-income-count">${incSummary.count}건</span>
      <span class="exp-income-sep">·</span>
      <span class="exp-income-net-wrap">
        <span class="exp-income-net-label">순수지</span>
        <strong class="exp-income-net ${netTone}">${formatSignedKRW(netVal)}</strong>
        <span class="exp-income-basis">(${escapeHtml(basisLabel)}${netRatioPct !== null ? ` · 지출률 ${netRatioPct}%` : ''})</span>
      </span>
    </div>
    <button type="button" class="btn btn-outline btn-sm exp-income-cta" onclick="openIncomeModal({ context: 'ledger', month: '${escapeJsArg(ym)}' })">
      수입 관리
    </button>
  `;
}

// === Unified #incomeModal ===
function getDefaultIncomeDateForMonth(ym) {
  const today = getTodayDateStr();
  if (!ym || today.slice(0, 7) === ym) return today;
  return `${ym}-01`;
}

function openIncomeModal({ context = 'ledger', month = '', focusNew = false } = {}) {
  const modal = document.getElementById('incomeModal');
  if (!modal) return;
  if (typeof clearPassiveToasts === 'function') clearPassiveToasts();

  const resolvedContext = context === 'home' ? 'home' : 'ledger';
  const resolvedMonth =
    month && /^\d{4}-\d{2}$/.test(month)
      ? month
      : resolvedContext === 'home' && typeof getHomeMonth === 'function'
      ? getHomeMonth()
      : state.selectedMonth || getCurrentYearMonth();

  state.incomeModalContext = resolvedContext;
  state.incomeModalMonth = resolvedMonth;

  populateIncomeCategorySelect();
  populateIncomeTargetLedgerSelect(state.currentUser);
  resetIncomeForm();
  renderIncomeModal();

  modal.classList.remove('hidden');
  if (focusNew) {
    setTimeout(() => {
      document.getElementById('incomeTitle')?.focus();
    }, 50);
  }
}

function closeIncomeModal() {
  closeAllCustomSelects();
  const modal = document.getElementById('incomeModal');
  if (modal) modal.classList.add('hidden');
}

function renderIncomeModalIfOpen() {
  const modal = document.getElementById('incomeModal');
  if (!modal || modal.classList.contains('hidden')) return;
  renderIncomeModal();
}

function resetIncomeForm() {
  state.editingIncomeId = '';
  state.editingIncomeOwnerKey = '';
  state.editingIncomeOrigTime = '09:00';

  const titleInp = document.getElementById('incomeTitle');
  const amtInp = document.getElementById('incomeAmount');
  const dateInp = document.getElementById('incomeDate');
  const memoInp = document.getElementById('incomeMemo');
  const editingBar = document.getElementById('incomeEditingNotice');
  const submitBtn = document.getElementById('incomeSubmitBtn');
  const targetSel = document.getElementById('incomeTargetLedger');

  if (titleInp) titleInp.value = '';
  if (amtInp) amtInp.value = '';
  if (dateInp) dateInp.value = getDefaultIncomeDateForMonth(state.incomeModalMonth);
  if (memoInp) memoInp.value = '';
  if (editingBar) editingBar.classList.add('hidden');
  if (submitBtn) submitBtn.textContent = '수입 등록';
  if (targetSel) {
    targetSel.disabled = false;
  }

  populateIncomeCategorySelect(getIncomeCategoriesList()[0]);
  if (typeof renderCustomSelectVisual === 'function') {
    ['incomeCategory', 'incomeTargetLedger'].forEach((id) => renderCustomSelectVisual(id));
  }
  renderIncomeListOnly();
}

window.startEditIncome = function (id, ownerKey = state.currentUser) {
  const resolvedOwner = ownerKey || state.currentUser;
  const list = getProfileIncomesForMonth(resolvedOwner, '');
  const inc = list.find((it) => it.id === id);
  if (!inc) return;

  state.editingIncomeId = inc.id;
  state.editingIncomeOwnerKey = resolvedOwner;
  const dtStr = String(inc.datetime || '');
  const datePart = /^\d{4}-\d{2}-\d{2}/.test(dtStr) ? dtStr.slice(0, 10) : getDefaultIncomeDateForMonth(state.incomeModalMonth);
  const timePart = dtStr.includes('T') && /^\d{2}:\d{2}/.test(dtStr.split('T')[1] || '')
    ? dtStr.split('T')[1].slice(0, 5)
    : '09:00';
  state.editingIncomeOrigTime = timePart;

  document.getElementById('incomeTitle').value = inc.title || '';
  populateIncomeCategorySelect(inc.category || '기타수입');
  document.getElementById('incomeAmount').value = formatCommaNumber(inc.amount || 0);
  document.getElementById('incomeDate').value = datePart;
  document.getElementById('incomeMemo').value = inc.memo || '';

  const targetSel = document.getElementById('incomeTargetLedger');
  if (targetSel) {
    populateIncomeTargetLedgerSelect(resolvedOwner);
    targetSel.disabled = true;
    if (typeof renderCustomSelectVisual === 'function') renderCustomSelectVisual('incomeTargetLedger');
  }

  const editingBar = document.getElementById('incomeEditingNotice');
  if (editingBar) {
    const ownerLabel = getLedgerLabel(resolvedOwner);
    editingBar.innerHTML = `
      <span><strong>수정 중:</strong> ${escapeHtml(inc.title)} (${escapeHtml(ownerLabel)})</span>
      <button type="button" class="text-link-btn" onclick="resetIncomeForm()">수정 취소</button>
    `;
    editingBar.classList.remove('hidden');
  }
  const submitBtn = document.getElementById('incomeSubmitBtn');
  if (submitBtn) submitBtn.textContent = '수정 저장';

  renderIncomeListOnly();
  document.getElementById('incomeTitle')?.focus();
};

function renderIncomeListOnly() {
  const listEl = document.getElementById('incomeList');
  if (!listEl) return;

  const ym = state.incomeModalMonth || state.selectedMonth || getCurrentYearMonth();
  const isHomeCtx = state.incomeModalContext === 'home';
  const ledgerIds = getActiveIncomeModalLedgerIds();
  const summary = getIncomeSummaryForLedgers(ym, ledgerIds);
  const isDark = typeof isDarkModeActive === 'function' ? isDarkModeActive() : false;

  if (summary.items.length === 0) {
    listEl.innerHTML = `
      <div class="home-empty-box">
        <span class="home-empty-icon">${ACTION_SVGS.income}</span>
        <span>${escapeHtml(formatMonthLabel(ym))} 등록된 수입 내역이 없습니다</span>
      </div>
    `;
    return;
  }

  listEl.innerHTML = summary.items
    .map((inc) => {
      const isEditing = state.editingIncomeId === inc.id && state.editingIncomeOwnerKey === inc._ownerKey;
      const dateStr = String(inc.datetime || '').slice(0, 10);
      const shortDate = dateStr ? formatKoreanMonthDay(dateStr) : '-';
      const pal = computeLedgerPalette(inc._ownerColor || '#0d9488', isDark);
      const ownerBadge = isHomeCtx
        ? `<span class="home-recent-ledger-pill" style="background:${pal.soft}; color:${pal.text}; border-color:${pal.border};">${escapeHtml(inc._ownerLabel)}</span>`
        : '';
      const ownerArg = escapeJsArg(inc._ownerKey);
      const idArg = escapeJsArg(inc.id);

      return `
        <div
          class="income-list-item clickable-row ${isEditing ? 'is-editing' : ''}"
          onclick="startEditIncome('${idArg}', '${ownerArg}')"
          title="클릭하여 수입 내역 수정"
        >
          <div class="income-item-left">
            <span class="income-item-icon">${ACTION_SVGS.income}</span>
            <div class="income-item-info">
              <div class="income-item-title-row">
                <strong>${escapeHtml(inc.title || inc.category || '수입')}</strong>
                <span class="income-cat-chip">${escapeHtml(inc.category || '기타수입')}</span>
              </div>
              <div class="income-item-meta">
                ${ownerBadge}
                <span>${escapeHtml(shortDate)}</span>
                ${inc.memo ? `<span>·</span><span class="income-item-memo">${escapeHtml(inc.memo)}</span>` : ''}
              </div>
            </div>
          </div>
          <div class="income-item-right">
            <strong class="income-item-amount">+${formatKRW(inc.amount)}</strong>
            <div class="row-actions" onclick="event.stopPropagation()">
              <button type="button" class="action-icon-btn del" title="삭제" onclick="deleteIncome('${idArg}', '${ownerArg}')">${ACTION_SVGS.del}</button>
            </div>
          </div>
        </div>
      `;
    })
    .join('');
}

function renderIncomeModal() {
  const ym = state.incomeModalMonth || state.selectedMonth || getCurrentYearMonth();
  const isHomeCtx = state.incomeModalContext === 'home';
  const ledgerIds = getActiveIncomeModalLedgerIds();
  const summary = getIncomeSummaryForLedgers(ym, ledgerIds);

  const titleEl = document.getElementById('incomeModalTitle');
  if (titleEl) {
    titleEl.textContent = `${formatMonthLabel(ym)} 수입 관리`;
  }

  const badgeEl = document.getElementById('incomeModalLedgerBadge');
  if (badgeEl) {
    if (isHomeCtx) {
      const scopeTxt = state.homeScope === 'all' ? '전체 가계부' : '기본 가계부';
      badgeEl.textContent = scopeTxt;
      badgeEl.style.background = 'var(--income-soft, rgba(13,148,136,0.12))';
      badgeEl.style.color = 'var(--income-color, #0d9488)';
      badgeEl.style.borderColor = 'var(--income-border, rgba(13,148,136,0.28))';
    } else {
      const ledger = getLedgerById(state.currentUser);
      const pal = computeLedgerPalette(ledger?.color || '#4f46e5', isDarkModeActive());
      badgeEl.textContent = ledger?.name || getLedgerLabel(state.currentUser);
      badgeEl.style.background = pal.soft;
      badgeEl.style.color = pal.text;
      badgeEl.style.borderColor = pal.border;
    }
  }

  const targetGroup = document.getElementById('incomeTargetLedgerGroup');
  if (targetGroup) {
    targetGroup.classList.toggle('hidden', !isHomeCtx);
  }

  const sumTotalEl = document.getElementById('incomeModalTotalVal');
  const sumMetaEl = document.getElementById('incomeModalTotalMeta');
  if (sumTotalEl) sumTotalEl.textContent = formatKRW(summary.currTotal);
  if (sumMetaEl) {
    let momTxt = '전월 내역 없음';
    if (summary.prevTotal > 0) {
      if (summary.diff > 0) momTxt = `전월 대비 +${formatKRW(summary.diff)}`;
      else if (summary.diff < 0) momTxt = `전월 대비 ${formatKRW(summary.diff)}`;
      else momTxt = '전월과 동일';
    }
    sumMetaEl.textContent = `${summary.count}건 · ${momTxt}`;
  }

  renderIncomeListOnly();
}

async function handleIncomeFormSubmit(e) {
  e.preventDefault();
  const id = state.editingIncomeId || '';
  const isHomeCtx = state.incomeModalContext === 'home';
  const targetLedgerId = id
    ? state.editingIncomeOwnerKey || state.currentUser
    : isHomeCtx
    ? document.getElementById('incomeTargetLedger')?.value || state.currentUser
    : state.currentUser;

  const title = (document.getElementById('incomeTitle')?.value || '').trim();
  const category = (document.getElementById('incomeCategory')?.value || '').trim() || '기타수입';
  const amount = parseCommaNumber(document.getElementById('incomeAmount')?.value || '');
  const dateVal = (document.getElementById('incomeDate')?.value || '').trim();
  const memo = (document.getElementById('incomeMemo')?.value || '').trim();

  if (!title) {
    showToast('수입명을 입력해주세요.');
    document.getElementById('incomeTitle')?.focus();
    return;
  }
  if (!amount || amount <= 0) {
    showToast('금액을 1원 이상 입력해주세요.');
    document.getElementById('incomeAmount')?.focus();
    return;
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateVal)) {
    showToast('입금일을 올바르게 선택해주세요.');
    document.getElementById('incomeDate')?.focus();
    return;
  }

  const timePart = id ? state.editingIncomeOrigTime || '09:00' : '09:00';
  const datetime = `${dateVal}T${timePart}`;
  const payload = { title, category, amount, datetime, memo };

  await withButtonLoading(document.getElementById('incomeSubmitBtn'), async () => {
    try {
      let res;
      if (id) {
        res = await apiCall(`/api/incomes/${encodeURIComponent(id)}`, {
          method: 'PUT',
          headers: { 'X-Finlog-User': targetLedgerId },
          body: JSON.stringify(payload)
        });
        showToast('수입 내역이 수정되었습니다.');
      } else {
        res = await apiCall('/api/incomes', {
          method: 'POST',
          headers: { 'X-Finlog-User': targetLedgerId },
          body: JSON.stringify(payload)
        });
        showToast('수입이 등록되었습니다.');
      }

      const nextYm = dateVal.slice(0, 7);
      if (/^\d{4}-\d{2}$/.test(nextYm)) {
        state.incomeModalMonth = nextYm;
        if (isHomeCtx) {
          state.homeMonth = nextYm;
        } else {
          state.selectedMonth = nextYm;
        }
      }

      resetIncomeForm();
      if (res.state) applyServerState(res.state);
      if (typeof renderHomeDashboard === 'function' && document.body.classList.contains('is-home-view')) {
        renderHomeDashboard();
      }
    } catch (err) {
      showToast(err.message);
    }
  });
}

window.deleteIncome = async function (id, ownerKey = state.currentUser) {
  const targetUser = ownerKey || state.currentUser;
  const inc = getProfileIncomesForMonth(targetUser, '').find((it) => it.id === id);
  if (!inc) return;

  try {
    const res = await apiCall(`/api/incomes/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: { 'X-Finlog-User': targetUser }
    });
    if (state.editingIncomeId === id) {
      resetIncomeForm();
    }
    if (res.state) applyServerState(res.state);
    if (typeof renderHomeDashboard === 'function' && document.body.classList.contains('is-home-view')) {
      renderHomeDashboard();
    }

    const backupPayload = {
      title: inc.title,
      category: inc.category || '기타수입',
      amount: Number(inc.amount || 0),
      datetime: inc.datetime,
      memo: inc.memo || ''
    };
    showToast(`'${inc.title}' 수입이 삭제되었습니다.`, {
      duration: 4500,
      actionText: '되돌리기',
      onAction: async () => {
        try {
          const restoreRes = await apiCall('/api/incomes', {
            method: 'POST',
            headers: { 'X-Finlog-User': targetUser },
            body: JSON.stringify(backupPayload)
          });
          if (restoreRes.state) applyServerState(restoreRes.state);
          if (typeof renderHomeDashboard === 'function' && document.body.classList.contains('is-home-view')) {
            renderHomeDashboard();
          }
          showToast('삭제한 수입 내역이 복구되었습니다.');
        } catch (restoreErr) {
          showToast('복구 실패: ' + restoreErr.message);
        }
      }
    });
  } catch (err) {
    showToast(err.message);
  }
};

window.deleteMonthIncomes = async function (ym) {
  const monthIncs = getMonthIncomes(ym);
  if (monthIncs.length === 0) {
    showToast(`${formatMonthLabel(ym)}에 삭제할 수입 내역이 없습니다.`);
    return;
  }
  const label = formatMonthLabel(ym);
  const confirmed = await showConfirmModal({
    title: `${label} 수입 전체 삭제`,
    message: `${label} 수입 내역 ${monthIncs.length}건을 모두 삭제하시겠습니까?\n이 작업은 되돌릴 수 없습니다.`,
    confirmText: '수입 월 삭제'
  });
  if (!confirmed) return;

  try {
    const res = await apiCall(`/api/incomes/month/${encodeURIComponent(ym)}`, {
      method: 'DELETE'
    });
    if (res.state) applyServerState(res.state);
    if (typeof renderMonthlyDeleteList === 'function') {
      renderMonthlyDeleteList();
    }
    showToast(`${label} 수입 ${res.deletedCount || 0}건이 삭제되었습니다.`);
  } catch (err) {
    showToast(err.message);
  }
};
