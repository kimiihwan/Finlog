// FinLog Incomes Helper Module (Unified #expenseModal integration)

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

function populateExpIncomeCategorySelect(selectedCat = '') {
  const sel = document.getElementById('expIncomeCategory');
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
    renderCustomSelectVisual('expIncomeCategory');
  }
}

function populateExpTransferCategorySelect(selectedCat = '') {
  const sel = document.getElementById('expTransferCategory');
  if (!sel) return;
  const cats = getTransferCategoriesList();
  const prev = selectedCat || sel.value || cats[0];
  const hasCustom = prev && !cats.includes(prev);

  const opts = cats.map((c) => `<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`);
  if (hasCustom) {
    opts.push(`<option value="${escapeHtml(prev)}">${escapeHtml(prev)}</option>`);
  }
  sel.innerHTML = opts.join('');
  sel.value = prev && (cats.includes(prev) || hasCustom) ? prev : cats[0];
  if (typeof renderCustomSelectVisual === 'function') {
    renderCustomSelectVisual('expTransferCategory');
  }
}

// === Individual Ledger (#tab-expenses) 1-line Unified Cashflow Summary Strip ===
function renderExpenseIncomeStrip(ym = state.selectedMonth) {
  const strip = document.getElementById('expenseIncomeStrip');
  if (!strip) return;

  const isAllMode = typeof isAllLedgersMode === 'function' && isAllLedgersMode();
  const targetIds = isAllMode
    ? getLedgersList().map((l) => l.id)
    : [state.currentUser || 'heehwan'];
  const scopeSet = new Set(targetIds);
  const incSummary = getIncomeSummaryForLedgers(ym, targetIds);
  const currAll = getMonthExpenses(ym);

  const visibleIncomeTotal = isAllMode
    ? incSummary.items
        .filter((inc) => !(typeof isInternalTransferInScope === 'function' && isInternalTransferInScope(inc, scopeSet)))
        .reduce((s, inc) => s + Number(inc.amount || 0), 0)
    : incSummary.currTotal;

  const expenseTotal = currAll
    .filter(
      (e) =>
        isPureExpense(e) &&
        !(isAllMode && typeof isInternalTransferInScope === 'function' && isInternalTransferInScope(e, scopeSet))
    )
    .reduce((s, e) => s + Number(e.amount || 0), 0);
  const savingTotal = currAll
    .filter((e) => isSavingTransfer(e) && !e.isLegacyInitial)
    .reduce((s, e) => s + Number(e.amount || 0), 0);
  const normalTransferTotal = currAll
    .filter((e) => isNormalTransfer(e))
    .reduce((s, e) => s + Number(e.amount || 0), 0);

  const netVal = visibleIncomeTotal - expenseTotal;
  const netTone = netVal >= 0 ? 'is-ok' : 'is-over';

  strip.classList.remove('hidden');

  const netTip = typeof helpTipHtml === 'function' ? helpTipHtml('수입 − 순수 지출') : '';
  const parts = [
    `<span class="cf-strip-item is-income"><span class="cf-strip-label">수입</span><strong>+${formatKRW(visibleIncomeTotal)}</strong></span>`,
    `<span class="cf-strip-item is-expense"><span class="cf-strip-label">지출</span><strong>-${formatKRW(expenseTotal)}</strong></span>`,
    `<span class="cf-strip-item is-net ${netTone}"><span class="cf-strip-label">순수지</span>${netTip}<strong>${formatSignedKRW(netVal)}</strong></span>`
  ];
  if (savingTotal > 0) {
    parts.push(`<span class="cf-strip-item is-saving"><span class="cf-strip-label">저축</span><strong>+${formatKRW(savingTotal)}</strong></span>`);
  }
  if (normalTransferTotal > 0) {
    parts.push(`<span class="cf-strip-item is-transfer"><span class="cf-strip-label">이체</span><strong>⇄${formatKRW(normalTransferTotal)}</strong></span>`);
  }

  strip.innerHTML = `
    <div class="exp-income-left cf-strip-row">
      ${parts.join('<span class="exp-income-sep">·</span>')}
    </div>
  `;
}

// Compatibility shim: route any old openIncomeModal calls into unified #expenseModal
function openIncomeModal({ context = 'ledger', month = '', focusNew = true } = {}) {
  if (typeof openNewExpenseModal === 'function') {
    openNewExpenseModal({ txType: 'income', context, month, focusNew });
  }
}

window.openIncomeModal = openIncomeModal;

window.startEditIncome = function (id, ownerKey = state.currentUser) {
  if (typeof startEditTransaction === 'function') {
    startEditTransaction(id, 'income', ownerKey);
  }
};

window.deleteIncome = async function (id, ownerKey = state.currentUser) {
  const targetUser = ownerKey || state.currentUser;
  const inc = getProfileIncomesForMonth(targetUser, '').find((it) => it.id === id);
  if (!inc) return;
  if (typeof isLedgerTransfer === 'function' && isLedgerTransfer(inc) && typeof window.deleteLedgerTransfer === 'function') {
    await window.deleteLedgerTransfer(inc.transferId);
    return;
  }

  try {
    const res = await apiCall(`/api/incomes/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: { 'X-Finlog-User': targetUser }
    });
    const expModal = document.getElementById('expenseModal');
    if (expModal && !expModal.classList.contains('hidden')) {
      closeExpenseModal();
    }
    if (res.state) applyServerState(res.state, { preserveCurrentUser: document.body.classList.contains('is-home-view') });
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
    showToast(`'${inc.title}' 수입 삭제됨`, {
      duration: 4500,
      actionText: '되돌리기',
      onAction: async () => {
        try {
          const restoreRes = await apiCall('/api/incomes', {
            method: 'POST',
            headers: { 'X-Finlog-User': targetUser },
            body: JSON.stringify(backupPayload)
          });
          if (restoreRes.state) applyServerState(restoreRes.state, { preserveCurrentUser: document.body.classList.contains('is-home-view') });
          if (typeof renderHomeDashboard === 'function' && document.body.classList.contains('is-home-view')) {
            renderHomeDashboard();
          }
          showToast('수입 복구 완료');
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
  const transferCount = monthIncs.filter((inc) => typeof isLedgerTransfer === 'function' && isLedgerTransfer(inc)).length;
  const transferNotice =
    transferCount > 0
      ? `\n\n※ 이 달에 포함된 가계부 이체 수입 ${transferCount}건과 연결된 상대 가계부의 지출 내역도 함께 삭제됩니다.`
      : '';
  const label = formatMonthLabel(ym);
  const confirmed = await showConfirmModal({
    title: `${label} 수입 전체 삭제`,
    message: `${label} 수입 내역 ${monthIncs.length}건을 모두 삭제하시겠습니까?${transferNotice}\n이 작업은 되돌릴 수 없습니다.`,
    confirmText: '수입 월 삭제'
  });
  if (!confirmed) return;

  try {
    const res = await apiCall(`/api/incomes/month/${encodeURIComponent(ym)}?cascadeTransfer=true`, {
      method: 'DELETE'
    });
    if (res.state) applyServerState(res.state, { preserveCurrentUser: document.body.classList.contains('is-home-view') });
    if (typeof renderMonthlyDeleteList === 'function') {
      renderMonthlyDeleteList();
    }
    showToast(`${label} 수입 삭제 완료`);
  } catch (err) {
    showToast(err.message);
  }
};
