
function isExpSavingSelected() {
  if (state.expTxType === 'saving') return true;
  if (state.expTxType === 'transfer' && state.expTransferSub === 'saving') return true;
  if (state.expTxType === 'expense') {
    const c1 = document.getElementById('expCategory1')?.value || '';
    return c1 === '저축';
  }
  return false;
}

function getDefaultTransferLedgerPair(preferredLedgerId = '') {
  const ledgers = getLedgersList();
  const hasId = (id) => ledgers.some((l) => l.id === id);
  const firstFallback = ledgers[0]?.id || 'heehwan';
  const secondFallback = ledgers.find((l) => l.id !== firstFallback)?.id || firstFallback;

  const isHomeOrAll =
    state.expModalContext === 'home' ||
    (typeof isAllLedgersMode === 'function' && isAllLedgersMode());
  const ctxId = preferredLedgerId || (isHomeOrAll ? '' : state.currentUser);

  if (ctxId && hasId(ctxId)) {
    if (ctxId === 'shared') {
      const toId = hasId('heehwan') ? 'heehwan' : ledgers.find((l) => l.id !== 'shared')?.id || secondFallback;
      return { fromId: 'shared', toId };
    }
    const toId = hasId('shared') ? 'shared' : ledgers.find((l) => l.id !== ctxId)?.id || secondFallback;
    return { fromId: ctxId, toId };
  }

  const fromId = hasId('heehwan') ? 'heehwan' : firstFallback;
  const toId = hasId('shared') && fromId !== 'shared' ? 'shared' : ledgers.find((l) => l.id !== fromId)?.id || secondFallback;
  return { fromId, toId };
}

function populateTransferLedgerSelects(fromId = '', toId = '') {
  const fromSel = document.getElementById('expTransferFromLedger');
  const toSel = document.getElementById('expTransferToLedger');
  if (!fromSel || !toSel) return;

  const ledgers = getLedgersList();
  const optionsHtml = ledgers
    .map((l) => `<option value="${escapeHtml(l.id)}">${escapeHtml(l.name)}</option>`)
    .join('');
  fromSel.innerHTML = optionsHtml;
  toSel.innerHTML = optionsHtml;

  const defaults = getDefaultTransferLedgerPair();
  const nextFrom = fromId && ledgers.some((l) => l.id === fromId) ? fromId : defaults.fromId;
  let nextTo = toId && ledgers.some((l) => l.id === toId) ? toId : defaults.toId;
  if (nextFrom === nextTo && ledgers.length > 1) {
    nextTo = ledgers.find((l) => l.id !== nextFrom)?.id || nextTo;
  }

  fromSel.value = nextFrom;
  toSel.value = nextTo;
  renderExpTransferPreview();
  if (typeof renderCustomSelectVisual === 'function') {
    renderCustomSelectVisual('expTransferFromLedger');
    renderCustomSelectVisual('expTransferToLedger');
  }
}

function renderExpTransferPreview() {
  const bar = document.getElementById('expTransferPreviewBar');
  if (!bar) return;
  const fromId = document.getElementById('expTransferFromLedger')?.value || '';
  const toId = document.getElementById('expTransferToLedger')?.value || '';
  const fromName = fromId ? getLedgerLabel(fromId) : '-';
  const toName = toId ? getLedgerLabel(toId) : '-';
  const amount = parseCommaNumber(document.getElementById('expAmount')?.value || '');

  if (fromId && toId && fromId === toId) {
    bar.classList.add('is-invalid');
    bar.innerHTML = `<span>서로 다른 가계부를 선택해주세요.</span>`;
    return;
  }
  bar.classList.remove('is-invalid');
  const outAmt = amount > 0 ? `-${formatKRW(amount)}` : '지출';
  const inAmt = amount > 0 ? `+${formatKRW(amount)}` : '수입';
  bar.innerHTML = `
    <span class="exp-tp-side is-out"><strong>${escapeHtml(fromName)}</strong> ${amount > 0 ? `지출 ${escapeHtml(outAmt)}` : '지출'}</span>
    <span class="exp-tp-arrow" aria-hidden="true">→</span>
    <span class="exp-tp-side is-in"><strong>${escapeHtml(toName)}</strong> ${amount > 0 ? `수입 ${escapeHtml(inAmt)}` : '수입'}</span>
  `;
}

window.enterLedgerTransferMode = function () {
  const formEl = document.getElementById('expenseForm');
  if (formEl?.dataset?.inboxItemId) return;
  if (getLedgersList().length < 2) {
    showToast('이체를 기록하려면 가계부가 2개 이상 필요합니다.');
    return;
  }
  const origTxType = formEl?.dataset?.origTxType || '';
  const isPairedTransferEdit = Boolean(state.editingTransferId && origTxType === 'ledger-transfer');
  const isEdit = Boolean(document.getElementById('expenseId')?.value || state.editingTransferId);
  state.expTxType = 'ledger-transfer';
  state.expPaymentMethod = 'transfer';
  state.expLegacyRawPm = '';
  if (isPairedTransferEdit) {
    const pair = findLedgerTransferPair(state.editingTransferId);
    const fromId = pair.expense?.transferFromLedgerId || pair.expenseOwner || formEl?.dataset?.ownerKey || '';
    const toId = pair.income?.transferToLedgerId || pair.incomeOwner || '';
    populateTransferLedgerSelects(fromId, toId);
  } else {
    const defaultPair = getDefaultTransferLedgerPair(
      isEdit ? formEl?.dataset?.ownerKey || '' : ''
    );
    populateTransferLedgerSelects(defaultPair.fromId, defaultPair.toId);
  }
  hideExpTitleSuggestions();
  syncExpModalFieldsByType({ isEdit, isInbox: false });
  syncAllCustomSelects();
  setTimeout(() => {
    document.getElementById('expTitle')?.focus();
  }, 20);
};

window.exitLedgerTransferMode = function () {
  const formEl = document.getElementById('expenseForm');
  const origTxType = formEl?.dataset?.origTxType || '';
  const isEdit = Boolean(document.getElementById('expenseId')?.value || state.editingTransferId);
  state.expTxType = 'expense';
  if (state.expPaymentMethod === 'transfer' || !state.expPaymentMethod) {
    state.expPaymentMethod = 'card';
  }
  const c1Sel = document.getElementById('expCategory1');
  if (c1Sel) {
    const firstNonSaving = Array.from(c1Sel.options).find((o) => o.value && o.value !== '저축');
    if ((!c1Sel.value || c1Sel.value === '저축' || !Array.from(c1Sel.options).some((o) => o.value === c1Sel.value)) && firstNonSaving) {
      c1Sel.value = firstNonSaving.value;
      updateExpCategory2Options();
    }
  }
  const noticeEl = document.getElementById('expEditInstallmentNotice');
  if (noticeEl && origTxType === 'legacy-transfer') {
    noticeEl.textContent = '';
    noticeEl.classList.add('hidden');
  }
  hideExpTitleSuggestions();
  syncExpModalFieldsByType({ isEdit, isInbox: false });
  syncAllCustomSelects();
};

window.swapTransferLedgers = function () {
  const fromSel = document.getElementById('expTransferFromLedger');
  const toSel = document.getElementById('expTransferToLedger');
  if (!fromSel || !toSel) return;
  const prevFrom = fromSel.value;
  const prevTo = toSel.value;
  fromSel.value = prevTo;
  toSel.value = prevFrom;
  renderExpTransferPreview();
  if (typeof renderCustomSelectVisual === 'function') {
    renderCustomSelectVisual('expTransferFromLedger');
    renderCustomSelectVisual('expTransferToLedger');
  }
};

function findLedgerTransferPair(transferId) {
  if (!transferId) return { expense: null, expenseOwner: '', income: null, incomeOwner: '' };
  let expense = null;
  let expenseOwner = '';
  let income = null;
  let incomeOwner = '';

  Object.entries(state.allProfiles || {}).forEach(([ledgerId, prof]) => {
    if (!expense) {
      const foundExp = (prof?.expenses || []).find((e) => e.transferId === transferId);
      if (foundExp) {
        expense = foundExp;
        expenseOwner = ledgerId;
      }
    }
    if (!income) {
      const foundInc = (prof?.incomes || []).find((inc) => inc.transferId === transferId);
      if (foundInc) {
        income = foundInc;
        incomeOwner = ledgerId;
      }
    }
  });

  return { expense, expenseOwner, income, incomeOwner };
}

function getSelectedExpPaymentMethod() {
  if (state.expTxType === 'ledger-transfer' || state.expTxType === 'transfer' || isExpSavingSelected()) {
    return 'transfer';
  }
  if (state.expTxType === 'income') return '';
  const pm = typeof state.expPaymentMethod === 'string' ? state.expPaymentMethod : 'card';
  if (pm === 'card' || pm === 'cash' || pm === 'pay' || pm === 'other' || pm === '') {
    return pm;
  }
  return 'card';
}

function getSelectedExpCardPayload() {
  if (state.expTxType === 'ledger-transfer' || state.expTxType === 'transfer' || isExpSavingSelected()) {
    return { paymentMethod: 'transfer', cardId: '', clearCardSnapshot: true };
  }
  if (state.expTxType === 'income') {
    return { paymentMethod: '', cardId: '', clearCardSnapshot: true };
  }
  const pm = getSelectedExpPaymentMethod();
  // Preserve untouched legacy 'pay' / 'other' when user edits non-payment fields
  const isKeepingLegacy =
    state.expLegacyRawPm && pm === state.expLegacyRawPm && (pm === 'pay' || pm === 'other');
  if (pm !== 'card' && !isKeepingLegacy) {
    return { paymentMethod: pm, cardId: '', clearCardSnapshot: true };
  }
  if (pm === 'other' && isKeepingLegacy) {
    return { paymentMethod: 'other', cardId: '', clearCardSnapshot: false };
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
  const isExpense = state.expTxType === 'expense' && !isExpSavingSelected();
  const pmGroup = document.getElementById('expPaymentMethodGroup');
  const cardBox = document.getElementById('expCardSelectBox');
  const cardLabel = document.getElementById('expCardSelectLabel');
  const legacyHint = document.getElementById('expPaymentLegacyHint');
  const instGroup = document.getElementById('expInstallmentGroup');
  const instCheck = document.getElementById('expInstallmentCheck');
  const instSel = document.getElementById('expInstallmentMonths');
  const pm = getSelectedExpPaymentMethod();

  if (pmGroup) pmGroup.classList.toggle('hidden', !isExpense);

  document.querySelectorAll('#expPaymentMethodGrid .payment-method-btn').forEach((btn) => {
    const btnPm = btn.dataset.pm;
    const isActive = isExpense && (btnPm === pm || (btnPm === 'card' && pm === 'pay' && !state.expLegacyRawPm));
    btn.classList.toggle('active', isActive);
  });

  if (legacyHint) {
    if (isExpense && pm === 'pay' && state.expLegacyRawPm === 'pay') {
      legacyHint.textContent = '기존 간편결제 유지';
      legacyHint.classList.remove('hidden');
    } else if (isExpense && pm === 'other' && state.expLegacyRawPm === 'other') {
      legacyHint.textContent = '기존 기타 유지';
      legacyHint.classList.remove('hidden');
    } else {
      legacyHint.textContent = '';
      legacyHint.classList.add('hidden');
    }
  }

  const showCardBox = isExpense && (pm === 'card' || pm === 'pay');
  if (cardBox) cardBox.classList.toggle('hidden', !showCardBox);
  if (cardLabel) {
    cardLabel.textContent = '카드 선택';
  }
  if (!showCardBox) {
    document.getElementById('quickNewCardBox')?.classList.add('hidden');
  }

  const allowInstallment = isExpense && (pm === 'card' || pm === '' || (pm === 'pay' && state.expLegacyRawPm === 'pay'));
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
    const isAllMode = typeof isAllLedgersMode === 'function' && isAllLedgersMode();
    const isNewPicker =
      Boolean(formEl?.dataset?.inboxItemId) ||
      state.expModalContext === 'home' ||
      (!document.getElementById('expenseId')?.value && isAllMode);
    const activeLedgerId = isNewPicker
      ? document.getElementById('expTargetLedger')?.value ||
        formEl?.dataset?.ownerKey ||
        (isAllMode ? getLedgersList()[0]?.id || 'heehwan' : state.currentUser)
      : (document.getElementById('expenseId')?.value && formEl?.dataset?.ownerKey) ||
        (isAllMode ? getLedgersList()[0]?.id || 'heehwan' : state.currentUser);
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
  const valid = pm === 'card' || pm === 'cash' ? pm : 'card';
  state.expPaymentMethod = valid;
  state.expLegacyRawPm = '';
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
  const pm = getSelectedExpPaymentMethod();
  const allowInst =
    state.expTxType === 'expense' &&
    !isExpSavingSelected() &&
    (pm === 'card' || pm === '' || (pm === 'pay' && state.expLegacyRawPm === 'pay'));
  const instCheck = document.getElementById('expInstallmentCheck');
  const instSel = document.getElementById('expInstallmentMonths');
  if (!allowInst || !instCheck?.checked) return 1;
  return Math.max(2, Number(instSel?.value || 2));
}

function toggleSavingLinkBanner() {
  const isSaving = isExpSavingSelected();
  const box = document.getElementById('savingAssetLinkBox');
  const rowEl = document.getElementById('expAmountInstallmentRow');
  const instCheck = document.getElementById('expInstallmentCheck');
  const instSel = document.getElementById('expInstallmentMonths');
  const formEl = document.getElementById('expenseForm');
  const isAllMode = typeof isAllLedgersMode === 'function' && isAllLedgersMode();
  const isNewPicker =
    Boolean(formEl?.dataset?.inboxItemId) ||
    state.expModalContext === 'home' ||
    (!document.getElementById('expenseId')?.value && isAllMode);
  const activeLedgerId = isNewPicker
    ? document.getElementById('expTargetLedger')?.value ||
      formEl?.dataset?.ownerKey ||
      (isAllMode ? getLedgersList()[0]?.id || 'heehwan' : state.currentUser)
    : (document.getElementById('expenseId')?.value && formEl?.dataset?.ownerKey) ||
      (isAllMode ? getLedgersList()[0]?.id || 'heehwan' : state.currentUser);

  if (box) {
    if (isSaving) {
      box.classList.remove('hidden');
      if (rowEl) rowEl.classList.add('saving-mode');
      if (instCheck) instCheck.checked = false;
      if (instSel) {
        instSel.value = '2';
        instSel.disabled = true;
      }
      populateLinkedAssetSelect('', activeLedgerId);
      autoMatchAccountBySubcategory(document.getElementById('expCategory2')?.value || '', activeLedgerId);
    } else {
      box.classList.add('hidden');
      if (rowEl) rowEl.classList.remove('saving-mode');
    }
  }
  syncExpPaymentMethodUI({ preserveInstallment: state.expTxType === 'expense' });
  updateInstallmentPreview();
  syncAllCustomSelects();
}

function renderExpQuickAmountBar(txType = state.expTxType) {
  const bar = document.getElementById('expQuickAmountBar');
  if (!bar) return;
  if (txType === 'income') {
    bar.innerHTML = `
      <button type="button" class="chip-btn" data-add-amount="100000">+10만</button>
      <button type="button" class="chip-btn" data-add-amount="500000">+50만</button>
      <button type="button" class="chip-btn" data-add-amount="1000000">+100만</button>
      <button type="button" class="chip-btn" data-add-amount="3000000">+300만</button>
      <button type="button" class="chip-btn chip-reset" data-reset-amount="true">초기화</button>
    `;
  } else if (txType === 'saving') {
    bar.innerHTML = `
      <button type="button" class="chip-btn" data-add-amount="50000">+5만</button>
      <button type="button" class="chip-btn" data-add-amount="100000">+10만</button>
      <button type="button" class="chip-btn" data-add-amount="300000">+30만</button>
      <button type="button" class="chip-btn" data-add-amount="500000">+50만</button>
      <button type="button" class="chip-btn" data-add-amount="1000000">+100만</button>
      <button type="button" class="chip-btn chip-reset" data-reset-amount="true">초기화</button>
    `;
  } else if (txType === 'ledger-transfer') {
    bar.innerHTML = `
      <button type="button" class="chip-btn" data-add-amount="10000">+1만</button>
      <button type="button" class="chip-btn" data-add-amount="50000">+5만</button>
      <button type="button" class="chip-btn" data-add-amount="100000">+10만</button>
      <button type="button" class="chip-btn" data-add-amount="300000">+30만</button>
      <button type="button" class="chip-btn" data-add-amount="500000">+50만</button>
      <button type="button" class="chip-btn chip-reset" data-reset-amount="true">초기화</button>
    `;
  } else {
    bar.innerHTML = `
      <button type="button" class="chip-btn" data-add-amount="1000">+1천</button>
      <button type="button" class="chip-btn" data-add-amount="5000">+5천</button>
      <button type="button" class="chip-btn" data-add-amount="10000">+1만</button>
      <button type="button" class="chip-btn" data-add-amount="50000">+5만</button>
      <button type="button" class="chip-btn" data-add-amount="100000">+10만</button>
      <button type="button" class="chip-btn chip-reset" data-reset-amount="true">초기화</button>
    `;
  }
}

function syncExpCategory1ForMode() {
  const c1Sel = document.getElementById('expCategory1');
  if (!c1Sel) return;
  const isSavingMode =
    state.expTxType === 'saving' ||
    (state.expTxType === 'transfer' && state.expTransferSub === 'saving');
  if (isSavingMode && c1Sel.querySelector('option[value="저축"]')) {
    if (c1Sel.value !== '저축') {
      c1Sel.value = '저축';
      updateExpCategory2Options();
    }
  } else if (state.expTxType === 'expense' && c1Sel.value === '저축') {
    const firstNonSaving = Array.from(c1Sel.options).find((o) => o.value && o.value !== '저축');
    if (firstNonSaving) {
      c1Sel.value = firstNonSaving.value;
      updateExpCategory2Options();
    }
  }
}

function syncExpModalFieldsByType({ isEdit = false, isInbox = false } = {}) {
  const txType = state.expTxType || 'expense';
  const isExpense = txType === 'expense';
  const isIncome = txType === 'income';
  const isSavingMode = txType === 'saving';
  const isLedgerTransferMode = txType === 'ledger-transfer';
  const isLegacyTransfer = txType === 'transfer';
  const isSaving = isExpSavingSelected();

  const typeSwitcher = document.getElementById('expTypeSwitcher');
  const transferModeBar = document.getElementById('expTransferModeBar');
  const enterTransferBtn = document.getElementById('expEnterTransferModeBtn');
  const transferModeActiveHead = document.getElementById('expTransferModeActiveHead');
  const ledgerTransferBox = document.getElementById('expLedgerTransferBox');
  const ledgerSenderRow = document.getElementById('expLedgerSenderRow');
  const targetLedgerGroup = document.getElementById('expTargetLedgerGroup');
  const modalLedgerBadge = document.getElementById('expenseModalLedgerBadge');
  const lockBadge = document.getElementById('expTypeLockBadge');
  const transferSubWrap = document.getElementById('expTransferSubWrap');
  const transferSubSwitcher = document.getElementById('expTransferSubSwitcher');
  const expCatRow = document.getElementById('expCategoryRow');
  const expCat1Group = document.getElementById('expCategory1Group');
  const expCat2Label = document.getElementById('expCategory2Label');
  const expIncomeCatGroup = document.getElementById('expIncomeCategoryGroup');
  const expTransferCatGroup = document.getElementById('expTransferCategoryGroup');
  const expPlaceGroup = document.getElementById('expPlaceGroup');
  const expTitleLabel = document.getElementById('expTitleLabel');
  const expTitleInp = document.getElementById('expTitle');
  const submitBtn = document.getElementById('expenseSubmitBtn');
  const dupBtn = document.getElementById('expenseModalDuplicateBtn');
  const noticeEl = document.getElementById('expEditInstallmentNotice');

  const formEl = document.getElementById('expenseForm');
  const origTxType = formEl?.dataset?.origTxType || '';
  const isPairedTransferEdit = Boolean(state.editingTransferId && origTxType === 'ledger-transfer');
  const isConvertingFromPairedTransfer = isPairedTransferEdit && !isLedgerTransferMode;
  const canSwitchType = !isInbox;

  if (typeSwitcher) {
    typeSwitcher.classList.toggle(
      'hidden',
      isLedgerTransferMode || (isLegacyTransfer && isInbox)
    );
    typeSwitcher.querySelectorAll('[data-tx-type]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.txType === txType);
      if (!isInbox) btn.disabled = !canSwitchType;
    });
  }

  if (transferModeBar) {
    transferModeBar.classList.toggle('hidden', !canSwitchType || (isLegacyTransfer && isInbox));
  }
  if (enterTransferBtn) {
    enterTransferBtn.classList.toggle('hidden', !(isExpense || isIncome || isSavingMode));
    enterTransferBtn.innerHTML = `<svg class="svg-icon xs" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M17 3l4 4-4 4"/><path d="M3 7h18"/><path d="M7 21l-4-4 4-4"/><path d="M21 17H3"/></svg><span>${isPairedTransferEdit ? '가계부 간 이체로 돌아가기' : isEdit ? '가계부 간 이체로 전환하기' : '가계부 간 이체로 기록하기'}</span>`;
  }
  if (transferModeActiveHead) {
    transferModeActiveHead.classList.toggle('hidden', !isLedgerTransferMode);
  }
  if (ledgerTransferBox) {
    ledgerTransferBox.classList.toggle('hidden', !isLedgerTransferMode);
  }
  if (isLedgerTransferMode) {
    if (ledgerSenderRow) ledgerSenderRow.classList.add('hidden');
    if (modalLedgerBadge) modalLedgerBadge.classList.add('hidden');
    renderExpTransferPreview();
  } else {
    const showTargetLedger =
      isInbox ||
      isConvertingFromPairedTransfer ||
      state.expModalContext === 'home' ||
      (!isEdit && typeof isAllLedgersMode === 'function' && isAllLedgersMode());
    if (ledgerSenderRow) {
      ledgerSenderRow.classList.toggle('hidden', !showTargetLedger);
      if (!isInbox && showTargetLedger) {
        ledgerSenderRow.classList.add('is-single-col');
      }
    }
    if (targetLedgerGroup && !isInbox) {
      targetLedgerGroup.classList.toggle('hidden', !showTargetLedger);
    }
    if (modalLedgerBadge && typeof syncExpenseModalLedgerBadge === 'function') {
      syncExpenseModalLedgerBadge();
    }
  }

  if (noticeEl) {
    if (isConvertingFromPairedTransfer) {
      const pair = findLedgerTransferPair(state.editingTransferId);
      const fromName = pair.expense?.transferFromLedgerName || getLedgerLabel(pair.expenseOwner || pair.expense?.transferFromLedgerId);
      const toName = pair.income?.transferToLedgerName || getLedgerLabel(pair.incomeOwner || pair.income?.transferToLedgerId);
      noticeEl.textContent = `저장 시 기존 양방향 이체(${fromName} → ${toName})가 삭제되고 선택한 가계부의 내역으로 전환됩니다.`;
      noticeEl.classList.remove('hidden');
    } else if (origTxType === 'ledger-transfer' && isLedgerTransferMode) {
      noticeEl.textContent = '';
      noticeEl.classList.add('hidden');
    } else if (origTxType === 'legacy-transfer' && isLedgerTransferMode) {
      noticeEl.textContent = '기존 단일 이체 내역입니다. 저장 시 보내는 가계부(지출)와 받는 가계부(수입) 쌍으로 전환됩니다.';
      noticeEl.classList.remove('hidden');
    }
  }

  if (lockBadge) {
    if (isPairedTransferEdit) {
      lockBadge.textContent = '가계부 이체';
      lockBadge.className = 'tx-type-lock-badge is-transfer';
      lockBadge.classList.remove('hidden');
    } else if (isEdit && origTxType === 'legacy-transfer') {
      lockBadge.textContent = '기존 이체';
      lockBadge.className = 'tx-type-lock-badge is-transfer';
      lockBadge.classList.remove('hidden');
    } else if (isEdit && origTxType === 'saving') {
      lockBadge.textContent = '저축';
      lockBadge.className = 'tx-type-lock-badge is-saving';
      lockBadge.classList.remove('hidden');
    } else if (isEdit && isLegacyTransfer && isInbox) {
      lockBadge.textContent = isSaving ? '저축 이체' : '일반 이체';
      lockBadge.className = 'tx-type-lock-badge is-transfer';
      lockBadge.classList.remove('hidden');
    } else {
      lockBadge.classList.add('hidden');
      lockBadge.textContent = '';
    }
  }

  if (transferSubWrap) {
    transferSubWrap.classList.toggle('hidden', !(isInbox && isLegacyTransfer));
  }
  if (transferSubSwitcher) {
    transferSubSwitcher.querySelectorAll('[data-transfer-sub]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.transferSub === state.expTransferSub);
    });
  }

  const showSavingOnlyCat = isSavingMode || (isLegacyTransfer && isSaving);
  if (expCatRow) {
    expCatRow.classList.toggle('hidden', !(isExpense || showSavingOnlyCat));
    expCatRow.classList.toggle('is-single-col', showSavingOnlyCat);
  }
  if (expCat1Group) expCat1Group.classList.toggle('hidden', showSavingOnlyCat);
  if (expCat2Label) expCat2Label.textContent = isSaving ? '저축 유형' : '상세분류';

  if (expIncomeCatGroup) expIncomeCatGroup.classList.toggle('hidden', !isIncome);
  if (expTransferCatGroup) expTransferCatGroup.classList.toggle('hidden', !(isLegacyTransfer && !isSaving));
  if (expPlaceGroup) expPlaceGroup.classList.toggle('hidden', !(isExpense && !isSaving));

  // Hide '저축' inside 지출 mode (저축 has its own top-level tab now!)
  const c1Sel = document.getElementById('expCategory1');
  if (c1Sel) {
    Array.from(c1Sel.options).forEach((opt) => {
      if (opt.value === '저축') {
        opt.hidden = isExpense;
        opt.disabled = isExpense;
      }
    });
  }

  if (expTitleLabel) {
    expTitleLabel.innerHTML = isIncome
      ? '수입명 <span class="req">*</span>'
      : isLedgerTransferMode || isLegacyTransfer
      ? '이체 내용 <span class="req">*</span>'
      : isSaving
      ? '저축 내용 <span class="req">*</span>'
      : '지출명 <span class="req">*</span>';
  }
  if (expTitleInp) {
    expTitleInp.placeholder = isIncome
      ? '예: 급여, 배당금, 용돈'
      : isLedgerTransferMode
      ? '예: 공동 생활비, 데이트 비용 정산'
      : isLegacyTransfer || isSaving
      ? isSaving
        ? '예: 청년적금, 비상금 저축'
        : '예: 카드대금, 모임 정산'
      : '예: 스타벅스, 점심 식사';
  }

  if (submitBtn && !isInbox) {
    submitBtn.classList.remove('is-income', 'is-transfer', 'is-saving');
    if (isIncome) submitBtn.classList.add('is-income');
    else if (isSavingMode || isSaving) submitBtn.classList.add('is-saving');
    else if (isLedgerTransferMode || isLegacyTransfer) submitBtn.classList.add('is-transfer');
  }
  const delBtn = document.getElementById('expenseModalDeleteBtn');
  const typeLabelKorean = isIncome ? '수입' : isLedgerTransferMode || isLegacyTransfer ? '이체' : isSaving ? '저축' : '지출';
  if (delBtn) {
    delBtn.title = `이 ${typeLabelKorean} 내역 삭제`;
  }
  if (dupBtn) {
    dupBtn.classList.toggle('hidden', isIncome || isLedgerTransferMode || isPairedTransferEdit);
    dupBtn.title = `동일한 내용으로 오늘 날짜에 새 ${typeLabelKorean} 등록`;
  }

  renderExpQuickAmountBar(txType);
  if (isIncome && typeof populateExpIncomeCategorySelect === 'function') {
    populateExpIncomeCategorySelect();
  }
  if (isLegacyTransfer && !isSaving && typeof populateExpTransferCategorySelect === 'function') {
    populateExpTransferCategorySelect();
  }
  syncExpCategory1ForMode();
  toggleSavingLinkBanner();
}

window.setExpTxType = function (nextType) {
  const valid =
    nextType === 'income' ||
    nextType === 'saving' ||
    nextType === 'ledger-transfer' ||
    nextType === 'transfer'
      ? nextType
      : 'expense';
  const formEl = document.getElementById('expenseForm');
  const isEdit = Boolean(document.getElementById('expenseId')?.value || state.editingTransferId);
  const isInbox = Boolean(formEl?.dataset?.inboxItemId);

  state.expTxType = valid;
  if (valid === 'ledger-transfer' || valid === 'transfer') {
    state.expPaymentMethod = 'transfer';
    state.expLegacyRawPm = '';
  } else if (valid === 'saving') {
    state.expPaymentMethod = 'transfer';
    state.expLegacyRawPm = '';
    const c1Sel = document.getElementById('expCategory1');
    if (c1Sel && c1Sel.querySelector('option[value="저축"]')) {
      c1Sel.value = '저축';
      updateExpCategory2Options();
    }
  } else if (valid === 'expense') {
    if (state.expPaymentMethod === 'transfer' || !state.expPaymentMethod) {
      state.expPaymentMethod = 'card';
    }
    const c1Sel = document.getElementById('expCategory1');
    if (c1Sel && (!c1Sel.value || c1Sel.value === '저축' || !Array.from(c1Sel.options).some((o) => o.value === c1Sel.value))) {
      const firstNonSaving = Array.from(c1Sel.options).find((o) => o.value && o.value !== '저축');
      if (firstNonSaving) {
        c1Sel.value = firstNonSaving.value;
        updateExpCategory2Options();
      }
    }
  } else {
    state.expPaymentMethod = '';
    state.expLegacyRawPm = '';
  }
  hideExpTitleSuggestions();
  syncExpModalFieldsByType({ isEdit, isInbox });
};

window.setExpTransferSub = function (sub) {
  state.expTransferSub = sub === 'normal' ? 'normal' : 'saving';
  const formEl = document.getElementById('expenseForm');
  const isEdit = Boolean(document.getElementById('expenseId')?.value);
  const isInbox = Boolean(formEl?.dataset?.inboxItemId);
  syncExpModalFieldsByType({ isEdit, isInbox });
};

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
  const pm = getSelectedExpPaymentMethod();
  const isEnabled =
    state.expTxType === 'expense' &&
    !isExpSavingSelected() &&
    (pm === 'card' || pm === '' || (pm === 'pay' && state.expLegacyRawPm === 'pay')) &&
    Boolean(instCheck?.checked);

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
  if (months <= 1 || state.expTxType !== 'expense' || isExpSavingSelected()) {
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
        <span class="inst-preview-badge">${months}개월</span>
        <span>월 <strong>${formatKRW(baseAmt)}</strong> (${startYm}~${endYm})${firstAmt !== baseAmt ? ` · 1회 ${formatKRW(firstAmt)}` : ''}</span>
      </div>
    `;
  } else {
    previewBox.innerHTML = `
      <div class="inst-preview-main">
        <span class="inst-preview-badge">${months}개월</span>
        <span>${startYm}~${endYm} 분할 반영</span>
      </div>
    `;
  }
}

function getLedgerAssetTotalMap(ledgerId) {
  if (!ledgerId || (ledgerId === state.currentUser && !(typeof isAllLedgersMode === 'function' && isAllLedgersMode()))) {
    return getAccountAccumulationMap();
  }
  const profile = state.allProfiles?.[ledgerId];
  const assets = Array.isArray(profile?.assets) ? profile.assets : [];
  const expenses = Array.isArray(profile?.expenses) ? profile.expenses : [];
  const upToYm = state.selectedMonth || '';
  const map = {};
  assets.forEach((a) => {
    let cumReturn = 0;
    if (a.isInvestment && a.monthlyReturns && typeof a.monthlyReturns === 'object') {
      Object.entries(a.monthlyReturns).forEach(([k, v]) => {
        if (!upToYm || k <= upToYm) {
          cumReturn += Number(v || 0);
        }
      });
    }
    map[a.id] = { principal: 0, cumulativeReturn: cumReturn, totalAmount: cumReturn };
  });
  expenses
    .filter((e) => isSavingTransfer(e) && (!upToYm || (e.datetime || '').slice(0, 7) <= upToYm))
    .forEach((e) => {
      if (e.linkedAssetId && map[e.linkedAssetId]) {
        const amt = Number(e.amount || 0);
        map[e.linkedAssetId].principal += amt;
        map[e.linkedAssetId].totalAmount += amt;
      }
    });
  return map;
}

function populateLinkedAssetSelect(selectedId = '', ledgerId = '') {
  const sel = document.getElementById('expLinkedAsset');
  if (!sel) return;
  const formEl = document.getElementById('expenseForm');
  const isAllMode = typeof isAllLedgersMode === 'function' && isAllLedgersMode();
  const isNewPicker =
    Boolean(formEl?.dataset?.inboxItemId) ||
    state.expModalContext === 'home' ||
    (!document.getElementById('expenseId')?.value && isAllMode);
  const resolvedLedgerId =
    ledgerId ||
    (isNewPicker
      ? document.getElementById('expTargetLedger')?.value ||
        formEl?.dataset?.ownerKey ||
        (isAllMode ? getLedgersList()[0]?.id || 'heehwan' : state.currentUser)
      : (document.getElementById('expenseId')?.value && formEl?.dataset?.ownerKey) ||
        (isAllMode ? getLedgersList()[0]?.id || 'heehwan' : state.currentUser));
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

// 1. Compact Single-Template Comparison Strip (순수 지출 기준)
function renderTopKpis(ym, prevYm) {
  const isAllMode = typeof isAllLedgersMode === 'function' && isAllLedgersMode();
  const allScopeSet = isAllMode ? new Set(getLedgersList().map((l) => l.id)) : null;
  const allCurr = getMonthExpenses(ym);
  const allPrev = getMonthExpenses(prevYm);
  const currExps = allCurr.filter(
    (e) =>
      isPureExpense(e) &&
      !(isAllMode && typeof isInternalTransferInScope === 'function' && isInternalTransferInScope(e, allScopeSet))
  );
  const prevExps = allPrev.filter(
    (e) =>
      isPureExpense(e) &&
      !(isAllMode && typeof isInternalTransferInScope === 'function' && isInternalTransferInScope(e, allScopeSet))
  );

  const currConsume = currExps.reduce((s, e) => s + Number(e.amount || 0), 0);
  const prevConsume = prevExps.reduce((s, e) => s + Number(e.amount || 0), 0);

  const focusCurr = currConsume;
  const focusPrev = prevConsume;

  // Compute monthly target budgets from state.budgets (excluding '저축')
  const budgets = state.budgets || {};
  let consumeTarget = 0;
  Object.entries(budgets).forEach(([cat1, amt]) => {
    const val = Math.round(Number(amt) || 0);
    if (val > 0 && cat1 !== '저축' && state.categories[cat1] !== undefined) {
      consumeTarget += val;
    }
  });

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
    // Mode 2: 목표 대비
    const focusTarget = consumeTarget;
    const targetCompareSpent = focusCurr;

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

  // Sync top navigation live contextual badges (no N건 count!)
  const navRepBadge = document.getElementById('navTabReportBadge');
  if (navRepBadge) navRepBadge.textContent = isMonthCompleted(ym) ? '결산 완료' : '집계 중';
  const navAssetBadge = document.getElementById('navTabAssetBadge');
  if (navAssetBadge) navAssetBadge.textContent = `${state.assets.length}계좌`;

  // Render Installment Schedule Overview Banner (if active or upcoming installments exist)
  const instBannerEl = document.getElementById('installmentOverviewBanner');
  if (instBannerEl) {
    const currInstExps = currExps.filter((e) => Number(e.installmentMonths || 1) > 1);
    const currInstSum = currInstExps.reduce((s, e) => s + Number(e.amount || 0), 0);

    const nextYm = shiftMonth(ym, 1);
    const nextInstExps = getMonthExpenses(nextYm).filter(
      (e) => isPureExpense(e) && Number(e.installmentMonths || 1) > 1
    );
    const nextInstSum = nextInstExps.reduce((s, e) => s + Number(e.amount || 0), 0);

    const futureRemainingSum = (state.expenses || [])
      .filter((e) => isPureExpense(e) && Number(e.installmentMonths || 1) > 1 && (e.datetime || '').slice(0, 7) > ym)
      .reduce((s, e) => s + Number(e.amount || 0), 0);

    if (currInstExps.length > 0 || nextInstExps.length > 0) {
      instBannerEl.classList.remove('hidden');
      instBannerEl.innerHTML = `
        <div class="inst-overview-left">
          <span class="inst-overview-tag">할부</span>
          <span class="inst-overview-stat">당월 <strong>${formatKRW(currInstSum)}</strong></span>
          ${
            nextInstExps.length > 0
              ? `<span>·</span><span class="inst-overview-stat">다음 달 <strong>${formatKRW(nextInstSum)}</strong></span>`
              : ''
          }
          ${
            futureRemainingSum > 0
              ? `<span>·</span><span class="inst-overview-stat">잔여 <strong>${formatKRW(futureRemainingSum)}</strong></span>`
              : ''
          }
        </div>
        ${
          nextInstExps.length > 0
            ? `<button type="button" class="inst-overview-jump-btn inline-svg-link" onclick="selectMonthFromPopover('${nextYm}')"><span>다음 달 보기</span>${ACTION_SVGS.chevronRight}</button>`
            : ''
        }
      `;
    } else {
      instBannerEl.classList.add('hidden');
      instBannerEl.innerHTML = '';
    }
  }
}

// Visual Category Icon Filter Strip (Pure expense categories; '저축' has its own tab)
function renderCategoryIconFilterBar(ym) {
  const bar = document.getElementById('categoryIconFilterBar');
  if (!bar) return;

  const txTypeFilter = state.filterTxType || 'ALL';
  if (txTypeFilter === 'income' || txTypeFilter === 'saving') {
    bar.classList.add('hidden');
    bar.innerHTML = '';
    return;
  }
  bar.classList.remove('hidden');

  const currentC1 = document.getElementById('filterCategory1').value;
  const catKeys = Object.keys(state.categories).filter((c1) => c1 !== '저축');

  let html = `
    <button type="button" class="cat-filter-chip ${currentC1 === 'ALL' ? 'active' : ''}" onclick="selectCategoryFilterChip('ALL')">
      <span class="chip-svg-wrap is-all">${ACTION_SVGS.allGrid}</span>
      <span>전체</span>
    </button>
  `;

  catKeys.forEach((c1) => {
    const theme = getCategoryTheme(c1);
    const isActive = currentC1 === c1;
    html += `
      <button
        type="button"
        class="cat-filter-chip ${isActive ? 'active' : ''}"
        onclick="selectCategoryFilterChip('${escapeJsArg(c1)}')"
      >
        <span class="chip-svg-wrap" style="background:${theme.softBg}; color:${theme.color};">${theme.svg}</span>
        <span>${escapeHtml(c1)}</span>
      </button>
    `;
  });

  bar.innerHTML = html;
}

window.selectCategoryFilterChip = function (c1Val) {
  if (c1Val === '저축') {
    window.selectTxTypeFilter('saving');
    return;
  }
  if (state.filterTxType === 'income' || state.filterTxType === 'saving') {
    state.filterTxType = 'ALL';
    document.querySelectorAll('#txTypeFilterBar [data-tx-filter]').forEach((b) => {
      b.classList.toggle('active', b.dataset.txFilter === 'ALL');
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

// Main Donut Hero Dashboard inside Tab 1 (거래 내역) — Pure Expense ONLY (offset internal transfers in __all__)
function renderExpenseDonutDashboard(ym) {
  const prevYm = getPrevMonth(ym);
  const isAllMode = typeof isAllLedgersMode === 'function' && isAllLedgersMode();
  const allScopeSet = isAllMode ? new Set(getLedgersList().map((l) => l.id)) : null;
  const scopeExpsCurr = getMonthExpenses(ym).filter(
    (e) =>
      isPureExpense(e) &&
      !(isAllMode && typeof isInternalTransferInScope === 'function' && isInternalTransferInScope(e, allScopeSet))
  );
  const scopeExpsPrev = getMonthExpenses(prevYm).filter(
    (e) =>
      isPureExpense(e) &&
      !(isAllMode && typeof isInternalTransferInScope === 'function' && isInternalTransferInScope(e, allScopeSet))
  );

  const totalAmt = scopeExpsCurr.reduce((s, e) => s + Number(e.amount || 0), 0);
  const summaryBadge = document.getElementById('donutHeroSummaryBadge');
  if (summaryBadge) {
    summaryBadge.textContent = formatKRW(totalAmt);
  }

  renderCat1PieAndList(scopeExpsCurr, scopeExpsPrev, { excludeSaving: true });
}

window.openBudgetModal = function (focusCat1 = '') {
  renderBudgetModalInputs(focusCat1);
  const modal = document.getElementById('budgetModal');
  if (modal) modal.classList.remove('hidden');
};


function buildLedgerOriginTagHtml(item) {
  if (!(typeof isAllLedgersMode === 'function' && isAllLedgersMode())) return '';
  const ownerKey = item?._ownerKey || '';
  const ledger = ownerKey ? getLedgerById(ownerKey) : null;
  const label = item?._ownerLabel || ledger?.name || getLedgerLabel(ownerKey);
  const color = item?._ownerColor || ledger?.color || '#4f46e5';
  return `<span class="ledger-origin-tag"><span class="ledger-origin-dot" style="background:${escapeHtml(color)};" aria-hidden="true"></span><span>${escapeHtml(label)}</span></span>`;
}

// Render a single unified transaction feed item card (expense / income / transfer)
function buildExpenseFeedItemHtml(e, assetMap) {
  const txType = e._txType || resolveEntryType(e);
  const ownerKeyArg = escapeJsArg(e._ownerKey || state.currentUser);
  const itemIdArg = escapeJsArg(e.id);
  const originTagHtml = buildLedgerOriginTagHtml(e);
  const originSep = originTagHtml ? `<span class="feed-meta-sep">·</span>` : '';

  if (txType === 'income') {
    const isPairedTransfer = typeof isLedgerTransfer === 'function' && isLedgerTransfer(e);
    const transferIdArg = isPairedTransfer ? escapeJsArg(e.transferId) : '';
    const fromLedgerName = isPairedTransfer
      ? e.transferFromLedgerName || getLedgerLabel(e.transferFromLedgerId)
      : '';
    const badgeHtml = isPairedTransfer
      ? `<span class="transfer-badge-inline">이체 · ${escapeHtml(fromLedgerName)} →</span>`
      : `<span class="income-cat-chip">${escapeHtml(e.category || '기타수입')}</span>`;
    const rowClick = isPairedTransfer
      ? `startEditLedgerTransfer('${transferIdArg}')`
      : `startEditTransaction('${itemIdArg}', 'income', '${ownerKeyArg}')`;
    const delClick = isPairedTransfer
      ? `deleteLedgerTransfer('${transferIdArg}')`
      : `deleteIncome('${itemIdArg}', '${ownerKeyArg}')`;
    const avatarHtml = isPairedTransfer
      ? `<div class="cat-svg-avatar is-transfer-avatar">${ACTION_SVGS.transfer}</div>`
      : `<div class="cat-svg-avatar is-income-avatar">${ACTION_SVGS.income}</div>`;

    return `
      <div
        class="expense-feed-item clickable-row is-income"
        onclick="${rowClick}"
        title="수정"
      >
        <div class="feed-left">
          ${avatarHtml}
          <div class="feed-info">
            <div class="feed-title-row">
              <span class="feed-title">${escapeHtml(e.title || e.category || '기타수입')}</span>
              ${badgeHtml}
            </div>
            <div class="feed-sub-row">
              ${originTagHtml}${originSep}<span class="feed-datetime-txt">${escapeHtml(formatShortDatetime(e.datetime))}</span>
              ${e.memo ? `<span class="feed-meta-sep">·</span><span class="feed-memo" title="${escapeHtml(e.memo)}">${escapeHtml(e.memo)}</span>` : ''}
            </div>
          </div>
        </div>

        <div class="feed-right">
          <span class="feed-amount is-income">+${formatKRW(e.amount)}</span>
          <div class="row-actions" onclick="event.stopPropagation()">
            <button type="button" class="action-icon-btn del" title="삭제" onclick="${delClick}">
              ${ACTION_SVGS.del}
            </button>
          </div>
        </div>
      </div>
    `;
  }

  const isPairedTransferOut = typeof isLedgerTransfer === 'function' && isLedgerTransfer(e);
  if (isPairedTransferOut) {
    const transferIdArg = escapeJsArg(e.transferId);
    const toLedgerName = e.transferToLedgerName || getLedgerLabel(e.transferToLedgerId);
    return `
      <div
        class="expense-feed-item clickable-row is-transfer"
        onclick="startEditLedgerTransfer('${transferIdArg}')"
        title="수정"
      >
        <div class="feed-left">
          <div class="cat-svg-avatar is-transfer-avatar">${ACTION_SVGS.transfer}</div>
          <div class="feed-info">
            <div class="feed-title-row">
              <span class="feed-title">${escapeHtml(e.title)}</span>
              <span class="transfer-badge-inline">이체 · → ${escapeHtml(toLedgerName)}</span>
            </div>
            <div class="feed-sub-row">
              ${originTagHtml}${originSep}<span class="feed-datetime-txt">${escapeHtml(formatShortDatetime(e.datetime))}</span>
              ${e.memo ? `<span class="feed-meta-sep">·</span><span class="feed-memo" title="${escapeHtml(e.memo)}">${escapeHtml(e.memo)}</span>` : ''}
            </div>
          </div>
        </div>

        <div class="feed-right">
          <span class="feed-amount">-${formatKRW(e.amount)}</span>
          <div class="row-actions" onclick="event.stopPropagation()">
            <button type="button" class="action-icon-btn del" title="삭제" onclick="deleteLedgerTransfer('${transferIdArg}')">
              ${ACTION_SVGS.del}
            </button>
          </div>
        </div>
      </div>
    `;
  }

  const isSaving = isSavingTransfer(e);
  const isTransfer = txType === 'transfer';
  const linkedName = isSaving
    ? e.linkedAssetId && assetMap.has(e.linkedAssetId)
      ? assetMap.get(e.linkedAssetId)
      : '미지정'
    : '';

  if (isTransfer) {
    const transferSubLabel = isSaving ? `저축 · ${e.category2 || '적립'}` : e.category2 || '계좌이체';
    return `
      <div
        class="expense-feed-item clickable-row is-transfer ${isSaving ? 'is-saving-transfer' : ''}"
        onclick="startEditTransaction('${itemIdArg}', 'transfer', '${ownerKeyArg}')"
        title="수정"
      >
        <div class="feed-left">
          <div class="cat-svg-avatar ${isSaving ? 'is-saving-avatar' : 'is-transfer-avatar'}">${ACTION_SVGS.transfer}</div>
          <div class="feed-info">
            <div class="feed-title-row">
              <span class="feed-title">${escapeHtml(e.title)}</span>
              ${e.isLegacyInitial ? `<span class="saving-legacy-badge">초기 잔액</span>` : ''}
              <span class="transfer-badge-inline ${isSaving ? 'is-saving' : ''}">${escapeHtml(transferSubLabel)}</span>
              ${
                isSaving
                  ? `<span class="account-badge-inline">${ACTION_SVGS.bank}<span>${escapeHtml(linkedName)}</span></span>`
                  : ''
              }
            </div>
            <div class="feed-sub-row">
              ${originTagHtml}${originSep}<span class="feed-datetime-txt">${escapeHtml(formatShortDatetime(e.datetime))}</span>
              ${e.memo ? `<span class="feed-meta-sep">·</span><span class="feed-memo" title="${escapeHtml(e.memo)}">${escapeHtml(e.memo)}</span>` : ''}
            </div>
          </div>
        </div>

        <div class="feed-right">
          <span class="feed-amount ${isSaving ? 'saving' : 'is-transfer'}">${isSaving ? '+' : '⇄'}${formatKRW(e.amount)}</span>
          <div class="row-actions" onclick="event.stopPropagation()">
            <button type="button" class="action-icon-btn del" title="삭제" onclick="deleteExpense('${itemIdArg}', '${ownerKeyArg}')">
              ${ACTION_SVGS.del}
            </button>
          </div>
        </div>
      </div>
    `;
  }

  const instMonths = Number(e.installmentMonths || 1);
  const instCurrent = Number(e.installmentCurrent || 1);
  const instTotal = Number(e.installmentTotalAmount || e.amount * instMonths);
  const isInstallment = instMonths > 1;
  const pmBadgeHtml = typeof formatExpensePaymentBadgeHtml === 'function' ? formatExpensePaymentBadgeHtml(e) : '';

  return `
    <div
      class="expense-feed-item clickable-row"
      onclick="startEditTransaction('${itemIdArg}', 'expense', '${ownerKeyArg}')"
      title="수정"
    >
      <div class="feed-left">
        ${renderCatAvatarHtml(e.category1)}
        <div class="feed-info">
          <div class="feed-title-row">
            <span class="feed-title">${escapeHtml(e.title)}</span>
            ${
              isInstallment
                ? `<span class="installment-badge-inline" title="원금 ${formatKRW(instTotal)}">할부 ${instCurrent}/${instMonths}</span>`
                : ''
            }
            ${
              e.place
                ? `<span class="place-badge-inline">${ACTION_SVGS.pin}<span>${escapeHtml(e.place)}</span></span>`
                : ''
            }
          </div>
          <div class="feed-sub-row">
            ${originTagHtml}<span class="feed-cat-tag">${escapeHtml(e.category1)} · ${escapeHtml(e.category2)}</span>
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
        <span class="feed-amount">-${formatKRW(e.amount)}</span>
        <div class="row-actions" onclick="event.stopPropagation()">
          <button type="button" class="action-icon-btn del" title="삭제" onclick="deleteExpense('${itemIdArg}', '${ownerKeyArg}')">
            ${ACTION_SVGS.del}
          </button>
        </div>
      </div>
    </div>
  `;
}

window.selectTxTypeFilter = function (nextType = 'ALL') {
  const valid =
    nextType === 'expense' || nextType === 'income' || nextType === 'saving'
      ? nextType
      : 'ALL';
  state.filterTxType = valid;
  if (valid === 'income' || valid === 'saving') {
    const c1 = document.getElementById('filterCategory1');
    const c2 = document.getElementById('filterCategory2');
    const pmSel = document.getElementById('filterPaymentMethod');
    if (c1) c1.value = 'ALL';
    if (c2) c2.value = 'ALL';
    if (pmSel) pmSel.value = 'ALL';
    state.filterPaymentMethod = 'ALL';
    updateFilterCategory2Options();
  }
  renderCategoryIconFilterBar(state.selectedMonth);
  renderExpenseList(state.selectedMonth);
};

window.resetExpenseFilters = function () {
  const c1 = document.getElementById('filterCategory1');
  const c2 = document.getElementById('filterCategory2');
  const pmSel = document.getElementById('filterPaymentMethod');
  const searchInp = document.getElementById('searchExpenseInput');
  if (c1) c1.value = 'ALL';
  if (c2) c2.value = 'ALL';
  if (pmSel) pmSel.value = 'ALL';
  state.filterPaymentMethod = 'ALL';
  state.filterTxType = 'ALL';
  if (searchInp) searchInp.value = '';
  updateFilterCategory2Options();
  renderAll();
};

// 2. Unified Transaction Feed List (expenses + incomes + transfers, NO N건!)
function renderExpenseList(ym) {
  const txTypeFilter = state.filterTxType || 'ALL';
  const filterC1 = document.getElementById('filterCategory1').value;
  const filterC2 = document.getElementById('filterCategory2').value;
  const filterPm = document.getElementById('filterPaymentMethod')?.value || state.filterPaymentMethod || 'ALL';
  state.filterPaymentMethod = filterPm;
  const rawKeyword = document.getElementById('searchExpenseInput').value.trim();
  const keyword = rawKeyword.toLowerCase();
  const assetMap = new Map(state.assets.map((a) => [a.id, a.name]));

  // Sync 4-way transaction type filter buttons & conditional filter selects
  document.querySelectorAll('#txTypeFilterBar [data-tx-filter]').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.txFilter === txTypeFilter);
  });
  const hideExpOnlyFilters = txTypeFilter === 'income' || txTypeFilter === 'saving';
  const c2SelEl = document.getElementById('filterCategory2');
  const c2Wrap = document.querySelector('.finlog-select[data-select-id="filterCategory2"]');
  const pmSelEl = document.getElementById('filterPaymentMethod');
  const pmWrap = document.querySelector('.finlog-select[data-select-id="filterPaymentMethod"]');
  if (c2SelEl) {
    c2SelEl.disabled = hideExpOnlyFilters;
    c2SelEl.classList.remove('hidden');
  }
  if (c2Wrap) {
    c2Wrap.classList.remove('hidden');
    c2Wrap.classList.toggle('is-exp-only-disabled', hideExpOnlyFilters);
    if (hideExpOnlyFilters) c2Wrap.setAttribute('title', '지출 내역 필터 전용');
    else c2Wrap.removeAttribute('title');
  }
  if (pmSelEl) {
    pmSelEl.disabled = hideExpOnlyFilters;
    pmSelEl.classList.remove('hidden');
  }
  if (pmWrap) {
    pmWrap.classList.remove('hidden');
    pmWrap.classList.toggle('is-exp-only-disabled', hideExpOnlyFilters);
    if (hideExpOnlyFilters) pmWrap.setAttribute('title', '지출 내역 필터 전용');
    else pmWrap.removeAttribute('title');
  }
  if (typeof renderCustomSelectVisual === 'function') {
    renderCustomSelectVisual('filterCategory2');
    renderCustomSelectVisual('filterPaymentMethod');
  }

  // Render active filter notice bar only when real sub-filters/keyword are applied (AC-3: no jump on tx-type tab switch alone)
  const noticeBar = document.getElementById('activeFilterNoticeBar');
  if (noticeBar) {
    const activeBadges = [];
    if (!hideExpOnlyFilters && filterC1 !== 'ALL') {
      activeBadges.push(`<span class="active-filter-badge">분류: ${escapeHtml(filterC1)}</span>`);
    }
    if (!hideExpOnlyFilters && filterC2 !== 'ALL') {
      activeBadges.push(`<span class="active-filter-badge">상세: ${escapeHtml(filterC2)}</span>`);
    }
    if (!hideExpOnlyFilters && filterPm !== 'ALL') {
      let pmLabel = filterPm;
      if (filterPm.startsWith('CARD:')) {
        const c = typeof getCardById === 'function' ? getCardById(filterPm.slice(5)) : null;
        pmLabel = c ? c.name : '선택 카드';
      } else if (filterPm === 'CARDTYPE:credit') {
        pmLabel = '신용카드';
      } else if (filterPm === 'CARDTYPE:check') {
        pmLabel = '체크카드';
      } else if (filterPm === 'PM:card') {
        pmLabel = '카드 전체';
      } else if (filterPm === 'PM:cash') {
        pmLabel = '현금';
      }
      activeBadges.push(`<span class="active-filter-badge">결제: ${escapeHtml(pmLabel)}</span>`);
    }
    if (rawKeyword) {
      activeBadges.push(`<span class="active-filter-badge">검색: "${escapeHtml(rawKeyword)}"</span>`);
    }
    if (activeBadges.length > 0 && txTypeFilter !== 'ALL') {
      const txLbl =
        txTypeFilter === 'income'
          ? '수입'
          : txTypeFilter === 'saving'
          ? '저축'
          : txTypeFilter === 'transfer'
          ? '이체'
          : '지출';
      activeBadges.unshift(`<span class="active-filter-badge">유형: ${txLbl}</span>`);
    }

    if (activeBadges.length > 0) {
      noticeBar.classList.remove('hidden');
      noticeBar.innerHTML = `
        <div class="active-filter-tags">
          <strong>필터</strong>
          ${activeBadges.join('')}
        </div>
        <button type="button" class="filter-reset-btn inline-svg-link" onclick="resetExpenseFilters()"><span>초기화</span>${ACTION_SVGS.close}</button>
      `;
    } else {
      noticeBar.classList.add('hidden');
      noticeBar.innerHTML = '';
    }
  }

  // Merge expenses (expense + transfer) and incomes
  const expRows = getMonthExpenses(ym).map((e) => ({ ...e, _txType: resolveEntryType(e) }));
  const incRows = (typeof getMonthIncomes === 'function' ? getMonthIncomes(ym) : []).map((inc) => ({
    ...inc,
    _txType: 'income'
  }));
  let list = [...expRows, ...incRows];

  if (txTypeFilter === 'expense') {
    list = list.filter((e) => e._txType === 'expense');
  } else if (txTypeFilter === 'income') {
    list = list.filter((e) => e._txType === 'income');
  } else if (txTypeFilter === 'saving') {
    list = list.filter((e) => isSavingTransfer(e));
  }
  if (!hideExpOnlyFilters && filterC1 !== 'ALL') {
    list = list.filter((e) => (e._txType === 'expense' || isSavingTransfer(e)) && e.category1 === filterC1);
  }
  if (!hideExpOnlyFilters && filterC2 !== 'ALL') {
    list = list.filter((e) => (e._txType === 'expense' || isSavingTransfer(e)) && e.category2 === filterC2);
  }
  if (!hideExpOnlyFilters && filterPm !== 'ALL') {
    list = list.filter((e) => {
      if (e._txType !== 'expense') return false;
      const ePm = typeof getEffectivePaymentMethod === 'function' ? getEffectivePaymentMethod(e) : e.paymentMethod || '';
      const cardObj = e.cardId && typeof getCardById === 'function' ? getCardById(e.cardId) : null;
      if (filterPm === 'PM:card') return ePm === 'card' || (ePm === 'pay' && Boolean(cardObj || e.cardName));
      if (filterPm === 'PM:cash') return ePm === 'cash';
      if (filterPm === 'CARDTYPE:credit') return Boolean(cardObj && cardObj.cardType !== 'check');
      if (filterPm === 'CARDTYPE:check') return Boolean(cardObj && cardObj.cardType === 'check');
      if (filterPm.startsWith('CARD:')) return e.cardId === filterPm.slice(5);
      return true;
    });
  }
  if (keyword) {
    list = list.filter((e) => {
      if (e._txType === 'income') {
        return (
          (e.title || '').toLowerCase().includes(keyword) ||
          (e.category || '').toLowerCase().includes(keyword) ||
          (e.memo || '').toLowerCase().includes(keyword)
        );
      }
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

  // Always sort newest datetime first, tie-break by id descending
  list.sort(
    (a, b) =>
      String(b.datetime || '').localeCompare(String(a.datetime || '')) ||
      String(b.id || '').localeCompare(String(a.id || ''))
  );

  // Summary pill (auto-sum; offset internal transfers in __all__ mode; NO N건!)
  const isAllMode = typeof isAllLedgersMode === 'function' && isAllLedgersMode();
  const allScopeSet = isAllMode ? new Set(getLedgersList().map((l) => l.id)) : null;
  const incSum = list
    .filter(
      (e) =>
        e._txType === 'income' &&
        !(isAllMode && typeof isInternalTransferInScope === 'function' && isInternalTransferInScope(e, allScopeSet))
    )
    .reduce((s, e) => s + Number(e.amount || 0), 0);
  const expSum = list
    .filter(
      (e) =>
        e._txType === 'expense' &&
        !(isAllMode && typeof isInternalTransferInScope === 'function' && isInternalTransferInScope(e, allScopeSet))
    )
    .reduce((s, e) => s + Number(e.amount || 0), 0);
  const savingSum = list
    .filter((e) => isSavingTransfer(e) && !e.isLegacyInitial)
    .reduce((s, e) => s + Number(e.amount || 0), 0);
  const listSummaryEl = document.getElementById('expenseListSummaryText');
  if (listSummaryEl) {
    if (txTypeFilter === 'income') {
      listSummaryEl.textContent = `+${formatKRW(incSum)}`;
    } else if (txTypeFilter === 'expense') {
      listSummaryEl.textContent = `-${formatKRW(expSum)}`;
    } else if (txTypeFilter === 'saving') {
      listSummaryEl.textContent = `저축 +${formatKRW(savingSum)}`;
    } else {
      const net = incSum - expSum;
      listSummaryEl.textContent = `순수지 ${formatSignedKRW(net)}`;
    }
  }

  const feedEl = document.getElementById('expenseTableBody');
  if (list.length === 0) {
    const hasFilter =
      txTypeFilter !== 'ALL' ||
      filterC1 !== 'ALL' ||
      filterC2 !== 'ALL' ||
      filterPm !== 'ALL' ||
      Boolean(rawKeyword);
    feedEl.innerHTML = `
      <div class="empty-feed-state">
        <div class="cat-svg-avatar" style="background:var(--user-accent-soft); color:var(--user-accent-text); margin-bottom:4px;">
          ${FINLOG_ICON_MAP.tag}
        </div>
        <strong style="color:var(--text-main); font-size:13.5px;">${hasFilter ? '조건에 맞는 내역 없음' : '내역 없음'}</strong>
        ${hasFilter ? `<button type="button" class="btn btn-outline btn-sm" style="margin-top:4px;" onclick="resetExpenseFilters()">필터 초기화</button>` : ''}
      </div>
    `;
    return;
  }

  const dayGroups = [];
  const groupMap = new Map();
  list.forEach((e) => {
    const dateKey = (e.datetime || '').slice(0, 10) || '날짜 미상';
    if (!groupMap.has(dateKey)) {
      const grp = { dateKey, items: [], incomeSum: 0, expenseSum: 0, transferSum: 0 };
      groupMap.set(dateKey, grp);
      dayGroups.push(grp);
    }
    const grp = groupMap.get(dateKey);
    grp.items.push(e);
    if (isAllMode && typeof isInternalTransferInScope === 'function' && isInternalTransferInScope(e, allScopeSet)) {
      return;
    }
    const amt = Number(e.amount || 0);
    if (e._txType === 'income') grp.incomeSum += amt;
    else if (e._txType === 'transfer') {
      if (!e.isLegacyInitial) grp.transferSum += amt;
    } else grp.expenseSum += amt;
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
          wkBadgeHtml = `<span class="day-wk-badge ${wkCls}">${wk}</span>`;
        }
      }

      const summaryParts = [];
      if (grp.incomeSum > 0) {
        summaryParts.push(`<span class="day-sum-income">수입 +${formatKRW(grp.incomeSum)}</span>`);
      }
      if (grp.expenseSum > 0) {
        summaryParts.push(`<span class="day-sum-consume">지출 -${formatKRW(grp.expenseSum)}</span>`);
      }
      if (grp.transferSum > 0) {
        summaryParts.push(`<span class="day-sum-transfer">저축 +${formatKRW(grp.transferSum)}</span>`);
      }
      if (summaryParts.length === 0) {
        summaryParts.push(`<span>내부 이체</span>`);
      }

      return `
        <div class="expense-day-group">
          <div class="expense-day-header">
            <div class="expense-day-left">
              <strong class="expense-day-label">${escapeHtml(dayTitle)}</strong>
              ${wkBadgeHtml}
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
  const txType = state.expTxType || 'expense';
  const map = new Map();

  if (txType === 'income') {
    const activeSorted = [...(state.incomes || [])].sort((a, b) =>
      (b.datetime || '').localeCompare(a.datetime || '')
    );
    const otherIncs = [];
    Object.entries(state.allProfiles || {}).forEach(([uKey, prof]) => {
      if (uKey === state.currentUser) return;
      (prof?.incomes || []).forEach((inc) => otherIncs.push(inc));
    });
    otherIncs.sort((a, b) => (b.datetime || '').localeCompare(a.datetime || ''));

    [...activeSorted, ...otherIncs].forEach((inc) => {
      const title = String(inc.title || '').trim();
      if (!title) return;
      const key = title.toLowerCase();
      if (!map.has(key)) {
        map.set(key, {
          txType: 'income',
          title,
          category1: '',
          category2: inc.category || '기타수입',
          category: inc.category || '기타수입',
          place: '',
          paymentMethod: '',
          cardId: '',
          amount: Number(inc.amount || 0),
          datetime: inc.datetime || '',
          count: 1
        });
      } else {
        map.get(key).count += 1;
      }
    });
    return Array.from(map.values());
  }

  const filterFn =
    txType === 'saving'
      ? (e) => isSavingTransfer(e)
      : txType === 'transfer'
      ? (e) => resolveEntryType(e) === 'transfer'
      : (e) => isPureExpense(e);

  // Active profile expenses first (sorted newest to oldest)
  const activeSorted = [...(state.expenses || [])]
    .filter(filterFn)
    .sort((a, b) => (b.datetime || '').localeCompare(a.datetime || ''));

  // Also include other profiles' expenses as secondary fallback
  const otherExps = [];
  Object.entries(state.allProfiles || {}).forEach(([uKey, prof]) => {
    if (uKey === state.currentUser) return;
    (prof?.expenses || []).filter(filterFn).forEach((e) => otherExps.push(e));
  });
  otherExps.sort((a, b) => (b.datetime || '').localeCompare(a.datetime || ''));

  const combined = [...activeSorted, ...otherExps];
  combined.forEach((e) => {
    const title = String(e.title || '').trim();
    if (!title) return;
    const key = title.toLowerCase();
    if (!map.has(key)) {
      map.set(key, {
        txType,
        title,
        category1: e.category1 || '',
        category2: e.category2 || '',
        linkedAssetId: e.linkedAssetId || '',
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
      const catText =
        item.txType === 'income'
          ? item.category || item.category2 || ''
          : item.category1
          ? `${item.category1}${item.category2 ? ` · ${item.category2}` : ''}`
          : '';
      const avatarHtml =
        item.txType === 'income'
          ? `<span class="cat-svg-avatar xs" style="background:var(--income-soft, rgba(13,148,136,0.12)); color:var(--income-text, #0f766e);">${ACTION_SVGS.income}</span>`
          : item.category1
          ? renderCatAvatarHtml(item.category1, 'xs')
          : '';
      return `
        <button
          type="button"
          class="exp-title-suggest-item"
          data-suggest-idx="${idx}"
          onmousedown="event.preventDefault(); pickExpTitleSuggestion(${idx})"
        >
          <div class="exp-suggest-left">
            ${avatarHtml}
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

  const activeTxType = state.expTxType || 'expense';
  const activeLedgerId =
    typeof getActiveExpenseModalLedgerId === 'function'
      ? getActiveExpenseModalLedgerId()
      : state.currentUser;

  if (activeTxType === 'income') {
    if (typeof populateExpIncomeCategorySelect === 'function') {
      populateExpIncomeCategorySelect(item.category || item.category2 || '기타수입');
    }
  } else if (activeTxType === 'transfer') {
    const isSavingItem = item.category1 === '저축';
    const formEl = document.getElementById('expenseForm');
    const isEdit = Boolean(document.getElementById('expenseId')?.value);
    const isInbox = Boolean(formEl?.dataset?.inboxItemId);
    state.expTransferSub = isSavingItem ? 'saving' : 'normal';
    syncExpModalFieldsByType({ isEdit, isInbox });
    if (isSavingItem) {
      const c1Sel = document.getElementById('expCategory1');
      if (c1Sel && state.categories?.['저축']) {
        c1Sel.value = '저축';
        updateExpCategory2Options(item.category2 || '');
      }
      if (typeof populateLinkedAssetSelect === 'function') {
        populateLinkedAssetSelect(item.linkedAssetId || '', activeLedgerId);
      }
      const linkedSel = document.getElementById('expLinkedAsset');
      if (item.linkedAssetId && linkedSel && Array.from(linkedSel.options).some((o) => o.value === item.linkedAssetId)) {
        linkedSel.value = item.linkedAssetId;
      } else if (typeof autoMatchAccountBySubcategory === 'function') {
        autoMatchAccountBySubcategory(item.category2 || '', activeLedgerId);
      }
      toggleSavingLinkBanner();
    } else if (typeof populateExpTransferCategorySelect === 'function') {
      populateExpTransferCategorySelect(item.category2 || getTransferCategoriesList()[0]);
    }
  } else {
    // expense mode: never allow selecting '저축'
    if (item.category1 && item.category1 !== '저축' && state.categories && state.categories[item.category1]) {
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
      const mappedPm = item.paymentMethod === 'pay' ? 'card' : item.paymentMethod === 'card' || item.paymentMethod === 'cash' ? item.paymentMethod : 'card';
      const hasValidCard = Boolean(item.cardId && typeof getCardById === 'function' && getCardById(item.cardId));
      state.expPaymentMethod = mappedPm;
      state.expLegacyRawPm = '';
      state.expDeletedCardSnapshotName = '';
      state.expClearCardSnapshot = false;
      const allowInst = mappedPm === 'card';
      syncExpPaymentMethodUI({ preserveInstallment: allowInst });
      if (mappedPm === 'card' && typeof populateExpCardSelect === 'function') {
        populateExpCardSelect(hasValidCard ? item.cardId : '', activeLedgerId, '');
      }
      updateInstallmentPreview();
    }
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

// Unified Transaction Popup Modal & CRUD (지출 | 수입 | 가계부 간 이체)
function openNewExpenseModal({
  txType = 'expense',
  presetCategory1 = '',
  context = 'ledger',
  month = '',
  focusNew = true,
  presetLinkedAssetId = '',
  presetAmount = 0,
  presetOwnerKey = ''
} = {}) {
  if (typeof clearPassiveToasts === 'function') clearPassiveToasts();
  resetExpenseForm();

  const resolvedCtx = context === 'home' ? 'home' : 'ledger';
  const isAllMode = typeof isAllLedgersMode === 'function' && isAllLedgersMode();
  const showTargetLedgerPicker = resolvedCtx === 'home' || isAllMode;
  const resolvedType =
    txType === 'income'
      ? 'income'
      : txType === 'saving' || presetCategory1 === '저축' || txType === 'transfer'
      ? 'saving'
      : txType === 'ledger-transfer'
      ? 'ledger-transfer'
      : 'expense';
  const effectivePresetCat1 =
    resolvedType === 'saving' ? '저축' : presetCategory1 || '';
  const resolvedMonth =
    month && /^\d{4}-\d{2}$/.test(month)
      ? month
      : resolvedCtx === 'home' && typeof getHomeMonth === 'function'
      ? getHomeMonth()
      : state.selectedMonth || getCurrentYearMonth();

  state.expModalContext = resolvedCtx;
  state.expTxType = resolvedType;
  state.expTransferSub = 'saving';
  state.editingTransferId = '';

  const ledgers = getLedgersList();
  const defaultTargetLedger =
    presetOwnerKey && ledgers.some((l) => l.id === presetOwnerKey)
      ? presetOwnerKey
      : ledgers.some((l) => l.id === state.currentUser)
      ? state.currentUser
      : ledgers[0]?.id || 'heehwan';

  const formEl = document.getElementById('expenseForm');
  if (formEl) {
    formEl.dataset.context = resolvedCtx;
    formEl.dataset.ownerKey = defaultTargetLedger;
    formEl.dataset.inboxItemId = '';
    formEl.dataset.editingInstallment = 'false';
  }

  // Show target ledger selector when invoked from Home Dashboard or All-Ledgers (__all__) view
  const ledgerSenderRow = document.getElementById('expLedgerSenderRow');
  const inboxSenderGroup = document.getElementById('expInboxSenderGroup');
  const targetLedgerGroup = document.getElementById('expTargetLedgerGroup');
  const targetLedgerSel = document.getElementById('expTargetLedger');
  if (inboxSenderGroup) inboxSenderGroup.classList.add('hidden');
  if (resolvedType !== 'ledger-transfer' && showTargetLedgerPicker && targetLedgerSel) {
    targetLedgerSel.innerHTML = ledgers
      .map((l) => `<option value="${escapeHtml(l.id)}">${escapeHtml(l.name)}</option>`)
      .join('');
    targetLedgerSel.value = defaultTargetLedger;
    targetLedgerSel.disabled = false;
    if (targetLedgerGroup) targetLedgerGroup.classList.remove('hidden');
    if (ledgerSenderRow) {
      ledgerSenderRow.classList.remove('hidden');
      ledgerSenderRow.classList.add('is-single-col');
    }
  } else {
    if (targetLedgerGroup) targetLedgerGroup.classList.add('hidden');
    if (ledgerSenderRow) {
      ledgerSenderRow.classList.add('hidden');
      ledgerSenderRow.classList.remove('is-single-col');
    }
  }

  if (resolvedType === 'ledger-transfer') {
    const pair = getDefaultTransferLedgerPair();
    populateTransferLedgerSelects(pair.fromId, pair.toId);
  } else if (effectivePresetCat1) {
    const c1Sel = document.getElementById('expCategory1');
    if (c1Sel && c1Sel.querySelector(`option[value="${effectivePresetCat1}"]`)) {
      c1Sel.value = effectivePresetCat1;
      updateExpCategory2Options();
    }
  }

  // Set default date aligned with target month (future scheduled months fall back to today)
  if (resolvedMonth) {
    const today = getTodayDateStr();
    const todayYm = today.slice(0, 7);
    const datePart =
      todayYm === resolvedMonth || resolvedMonth > todayYm ? today : `${resolvedMonth}-01`;
    const nowTime = getCurrentLocalDatetime().split('T')[1] || '12:00';
    setCustomDatetimeValue(`${datePart}T${nowTime}`);
  }

  if (typeof syncExpenseModalLedgerBadge === 'function') syncExpenseModalLedgerBadge();
  populateLinkedAssetSelect(presetLinkedAssetId || '', defaultTargetLedger);
  syncExpModalFieldsByType({ isEdit: false, isInbox: false });

  // Apply explicit saving account & amount prefills after syncExpModalFieldsByType (prevents auto-match overwrite)
  if (resolvedType === 'saving' && presetLinkedAssetId) {
    const ledgerAssets =
      typeof getAssetsForLedger === 'function' ? getAssetsForLedger(defaultTargetLedger) : state.assets || [];
    const targetAsset = ledgerAssets.find((a) => a.id === presetLinkedAssetId);
    if (targetAsset) {
      const c2Sel = document.getElementById('expCategory2');
      if (c2Sel && targetAsset.type && Array.from(c2Sel.options).some((o) => o.value === targetAsset.type)) {
        c2Sel.value = targetAsset.type;
      }
      populateLinkedAssetSelect(presetLinkedAssetId, defaultTargetLedger);
      const linkedSel = document.getElementById('expLinkedAsset');
      if (linkedSel) linkedSel.value = presetLinkedAssetId;
      const titleInp = document.getElementById('expTitle');
      if (titleInp && !titleInp.value.trim()) {
        titleInp.value = `${targetAsset.rawName || targetAsset.name} 납입`;
      }
    }
  }
  if (presetAmount && Number(presetAmount) > 0) {
    const amtInp = document.getElementById('expAmount');
    if (amtInp) amtInp.value = formatCommaNumber(Math.round(Number(presetAmount)));
  }

  syncAllCustomSelects();
  document.getElementById('expenseModal').classList.remove('hidden');
  if (focusNew) {
    setTimeout(() => {
      if (resolvedType === 'saving' && presetLinkedAssetId && Number(presetAmount) > 0) {
        document.getElementById('expTitle')?.focus();
      } else if (resolvedType === 'saving' && presetLinkedAssetId) {
        document.getElementById('expAmount')?.focus();
      } else {
        document.getElementById('expTitle')?.focus();
      }
    }, 50);
  }
}

window.startEditLedgerTransfer = function (transferId) {
  if (!transferId) return;
  const pair = findLedgerTransferPair(transferId);
  const exp = pair.expense;
  const inc = pair.income;
  if (!exp && !inc) {
    showToast('이체 내역을 찾을 수 없습니다.');
    return;
  }

  if (typeof clearPassiveToasts === 'function') clearPassiveToasts();
  resetExpenseForm();

  const ref = exp || inc;
  const fromId = exp?.transferFromLedgerId || pair.expenseOwner || ref.transferFromLedgerId || '';
  const toId = inc?.transferToLedgerId || pair.incomeOwner || ref.transferToLedgerId || '';

  state.expModalContext = 'ledger';
  state.editingTxType = 'ledger-transfer';
  state.expTxType = 'ledger-transfer';
  state.editingTransferId = transferId;

  const formEl = document.getElementById('expenseForm');
  if (formEl) {
    formEl.dataset.context = 'ledger';
    formEl.dataset.ownerKey = fromId || toId || state.currentUser;
    formEl.dataset.editingInstallment = 'false';
    formEl.dataset.inboxItemId = '';
    formEl.dataset.origTxType = 'ledger-transfer';
  }

  document.getElementById('expenseId').value = transferId;
  document.getElementById('expTitle').value = ref.title || '';
  document.getElementById('expAmount').value = formatCommaNumber(ref.amount || 0);
  setCustomDatetimeValue(ref.datetime || getCurrentLocalDatetime());
  document.getElementById('expMemo').value = ref.memo || '';

  populateTransferLedgerSelects(fromId, toId);
  const ledgers = getLedgersList();
  const targetLedgerSel = document.getElementById('expTargetLedger');
  if (targetLedgerSel) {
    targetLedgerSel.innerHTML = ledgers
      .map((l) => `<option value="${escapeHtml(l.id)}">${escapeHtml(l.name)}</option>`)
      .join('');
    const defaultTarget = ledgers.some((l) => l.id === fromId)
      ? fromId
      : ledgers[0]?.id || 'heehwan';
    targetLedgerSel.value = defaultTarget;
    targetLedgerSel.disabled = false;
  }
  syncExpModalFieldsByType({ isEdit: true, isInbox: false });

  const extraActionsEl = document.getElementById('expenseEditExtraActions');
  if (extraActionsEl) extraActionsEl.classList.remove('hidden');

  document.getElementById('expenseFormTitle').textContent = '이체 수정';
  document.getElementById('expenseSubmitBtn').textContent = '저장';
  renderExpTransferPreview();
  syncAllCustomSelects();
  document.getElementById('expenseModal').classList.remove('hidden');
};

window.deleteLedgerTransfer = async function (transferId) {
  if (!transferId) return;
  const pair = findLedgerTransferPair(transferId);
  const exp = pair.expense;
  const inc = pair.income;
  const ref = exp || inc;
  if (!ref) {
    showToast('삭제할 이체 내역을 찾을 수 없습니다.');
    return;
  }

  const fromId = exp?.transferFromLedgerId || pair.expenseOwner || ref.transferFromLedgerId || '';
  const toId = inc?.transferToLedgerId || pair.incomeOwner || ref.transferToLedgerId || '';
  const fromName = ref.transferFromLedgerName || getLedgerLabel(fromId);
  const toName = ref.transferToLedgerName || getLedgerLabel(toId);
  const amt = Number(ref.amount || 0);

  const confirmed = await showConfirmModal({
    title: '가계부 간 이체 삭제',
    message: `'${ref.title}' (${formatKRW(amt)}) 이체 내역을 삭제할까요?\n\n· ${fromName} 가계부 지출(-${formatKRW(amt)})\n· ${toName} 가계부 수입(+${formatKRW(amt)})\n양쪽 가계부에서 함께 삭제됩니다.`,
    confirmText: '양쪽 삭제'
  });
  if (!confirmed) return;

  try {
    const res = await apiCall(`/api/transfers/${encodeURIComponent(transferId)}`, {
      method: 'DELETE'
    });
    const expModal = document.getElementById('expenseModal');
    if (expModal && !expModal.classList.contains('hidden')) {
      closeExpenseModal();
    }
    if (res.state) {
      applyServerState(res.state, {
        preserveCurrentUser: document.body.classList.contains('is-home-view')
      });
    }
    if (typeof renderHomeDashboard === 'function' && document.body.classList.contains('is-home-view')) {
      renderHomeDashboard();
    }

    const canRestore = Boolean(fromId && toId && fromId !== toId && getLedgersList().some((l) => l.id === fromId) && getLedgersList().some((l) => l.id === toId));
    const backupPayload = {
      fromLedgerId: fromId,
      toLedgerId: toId,
      title: ref.title || '가계부 이체',
      amount: amt,
      datetime: ref.datetime || getCurrentLocalDatetime(),
      memo: ref.memo || ''
    };
    showToast(
      `'${ref.title}' 이체 삭제됨 (${fromName} → ${toName})`,
      canRestore
        ? {
            duration: 4800,
            actionText: '되돌리기',
            onAction: async () => {
              try {
                const restoreRes = await apiCall('/api/transfers', {
                  method: 'POST',
                  body: JSON.stringify(backupPayload)
                });
                if (restoreRes.state) {
                  applyServerState(restoreRes.state, {
                    preserveCurrentUser: document.body.classList.contains('is-home-view')
                  });
                }
                if (typeof renderHomeDashboard === 'function' && document.body.classList.contains('is-home-view')) {
                  renderHomeDashboard();
                }
                showToast('이체 내역 복구 완료');
              } catch (restoreErr) {
                showToast('복구 실패: ' + restoreErr.message);
              }
            }
          }
        : {}
    );
  } catch (err) {
    showToast(err.message);
  }
};

function closeExpenseModal() {
  hideExpTitleSuggestions();
  closeDtPopover();
  closeAllCustomSelects();
  document.getElementById('quickNewAssetBox')?.classList.add('hidden');
  document.getElementById('quickNewCardBox')?.classList.add('hidden');
  document.getElementById('expenseModal').classList.add('hidden');
  // Explicit state isolation on close
  const formEl = document.getElementById('expenseForm');
  if (formEl) {
    formEl.dataset.inboxItemId = '';
    formEl.dataset.context = 'ledger';
    formEl.dataset.editingInstallment = 'false';
    formEl.dataset.origTxType = '';
  }
  state.editingInboxItemId = '';
  state.expModalContext = 'ledger';
  state.editingTxType = '';
  state.editingTransferId = '';
  state.expLegacyRawPm = '';
}

window.startEditExpense = function (id, ownerKey = state.currentUser) {
  const exp = state.expenses.find((e) => e.id === id && (!ownerKey || ownerKey === ALL_LEDGERS_KEY || e._ownerKey === ownerKey));
  if (exp && typeof isLedgerTransfer === 'function' && isLedgerTransfer(exp)) {
    window.startEditLedgerTransfer(exp.transferId);
    return;
  }
  const t = exp ? resolveEntryType(exp) : 'expense';
  window.startEditTransaction(id, t, exp?._ownerKey || ownerKey);
};

window.startEditTransaction = function (id, txType = 'expense', ownerKey = state.currentUser) {
  if (typeof clearPassiveToasts === 'function') clearPassiveToasts();
  resetExpenseForm();

  const resolvedOwner = ownerKey || state.currentUser;
  const formEl = document.getElementById('expenseForm');

  if (txType === 'income') {
    const inc = (typeof getProfileIncomesForMonth === 'function' ? getProfileIncomesForMonth(resolvedOwner, '') : []).find(
      (it) => it.id === id
    );
    if (!inc) return;
    if (typeof isLedgerTransfer === 'function' && isLedgerTransfer(inc)) {
      window.startEditLedgerTransfer(inc.transferId);
      return;
    }

    state.expModalContext = 'ledger';
    state.editingTxType = 'income';
    state.expTxType = 'income';
    const dtStr = String(inc.datetime || '');
    state.editingIncomeOrigTime =
      dtStr.includes('T') && /^\d{2}:\d{2}/.test(dtStr.split('T')[1] || '')
        ? dtStr.split('T')[1].slice(0, 5)
        : '09:00';

    if (formEl) {
      formEl.dataset.ownerKey = resolvedOwner;
      formEl.dataset.context = 'ledger';
      formEl.dataset.editingInstallment = 'false';
      formEl.dataset.inboxItemId = '';
      formEl.dataset.origTxType = 'income';
    }

    document.getElementById('expenseId').value = inc.id;
    document.getElementById('expTitle').value = inc.title || '';
    document.getElementById('expAmount').value = formatCommaNumber(inc.amount || 0);
    setCustomDatetimeValue(dtStr.includes('T') ? dtStr.slice(0, 16) : `${dtStr.slice(0, 10) || getTodayDateStr()}T09:00`);
    document.getElementById('expMemo').value = inc.memo || '';

    if (typeof populateExpIncomeCategorySelect === 'function') {
      populateExpIncomeCategorySelect(inc.category || '기타수입');
    }

    syncExpModalFieldsByType({ isEdit: true, isInbox: false });

    const extraActionsEl = document.getElementById('expenseEditExtraActions');
    if (extraActionsEl) extraActionsEl.classList.remove('hidden');

    document.getElementById('expenseFormTitle').textContent = '거래 수정';
    document.getElementById('expenseSubmitBtn').textContent = '저장';
    if (typeof syncExpenseModalLedgerBadge === 'function') syncExpenseModalLedgerBadge();
    syncAllCustomSelects();
    document.getElementById('expenseModal').classList.remove('hidden');
    return;
  }

  const exp = state.expenses.find(
    (e) => e.id === id && (!resolvedOwner || resolvedOwner === ALL_LEDGERS_KEY || e._ownerKey === resolvedOwner)
  );
  if (!exp) return;
  if (typeof isLedgerTransfer === 'function' && isLedgerTransfer(exp)) {
    window.startEditLedgerTransfer(exp.transferId);
    return;
  }
  const exactOwner = exp._ownerKey || resolvedOwner;

  const entryType = resolveEntryType(exp);
  const isTransfer = entryType === 'transfer';
  const isSaving = isSavingTransfer(exp);
  const isLegacyNormalTransfer = isTransfer && !isSaving;
  const instMonths = Number(exp.installmentMonths || 1);
  const instCurr = Number(exp.installmentCurrent || 1);

  state.expModalContext = 'ledger';
  state.editingTxType = isLegacyNormalTransfer ? 'legacy-transfer' : isSaving ? 'saving' : 'expense';
  state.expTxType = isLegacyNormalTransfer ? 'ledger-transfer' : isSaving ? 'saving' : 'expense';
  state.expTransferSub = isSaving ? 'saving' : 'normal';
  state.editingTransferId = '';

  if (formEl) {
    formEl.dataset.ownerKey = exactOwner;
    formEl.dataset.context = 'ledger';
    formEl.dataset.editingInstallment = !isTransfer && instMonths > 1 ? 'true' : 'false';
    formEl.dataset.inboxItemId = '';
    formEl.dataset.origTxType = isLegacyNormalTransfer ? 'legacy-transfer' : isSaving ? 'saving' : 'expense';
  }

  const instCheck = document.getElementById('expInstallmentCheck');
  const instSel = document.getElementById('expInstallmentMonths');
  const isInst = !isTransfer && instMonths > 1;
  if (instCheck) instCheck.checked = isInst;
  if (instSel) instSel.value = String(isInst ? instMonths : 2);

  let baseDt = exp.datetime;
  if (isInst && exp.installmentGroupId) {
    const firstItem = state.expenses.find(
      (e) =>
        e._ownerKey === exactOwner &&
        e.installmentGroupId === exp.installmentGroupId &&
        Number(e.installmentCurrent || 1) === 1
    );
    if (firstItem && firstItem.datetime) {
      baseDt = firstItem.datetime;
    } else if (instCurr > 1 && exp.datetime && exp.datetime.includes('T')) {
      const [dPart, tPart] = exp.datetime.split('T');
      baseDt = `${addMonthsToDateStr(dPart, -(instCurr - 1))}T${tPart}`;
    }
  }

  const displayAmount = isInst
    ? Number(exp.installmentTotalAmount || exp.amount * instMonths)
    : Number(exp.amount || 0);

  document.getElementById('expenseId').value = exp.id;
  document.getElementById('expTitle').value = exp.title;

  if (isLegacyNormalTransfer) {
    const defaultPair = getDefaultTransferLedgerPair(exactOwner);
    populateTransferLedgerSelects(defaultPair.fromId, defaultPair.toId);
  } else if (isSaving) {
    const c1Sel = document.getElementById('expCategory1');
    if (c1Sel && c1Sel.querySelector('option[value="저축"]')) {
      c1Sel.value = '저축';
    }
    updateExpCategory2Options(exp.category2);
  } else {
    document.getElementById('expCategory1').value = exp.category1;
    updateExpCategory2Options(exp.category2);
  }

  const editPm = typeof getEffectivePaymentMethod === 'function' ? getEffectivePaymentMethod(exp) : '';
  const hasCardMaster = Boolean(exp.cardId && typeof getCardById === 'function' && getCardById(exp.cardId));
  state.expLegacyRawPm = !isTransfer && (editPm === 'pay' || editPm === 'other') ? editPm : '';
  state.expPaymentMethod = isLegacyNormalTransfer || isSaving ? 'transfer' : editPm;
  state.expDeletedCardSnapshotName = !hasCardMaster && exp.cardName ? exp.cardName : '';
  state.expClearCardSnapshot = false;

  syncExpModalFieldsByType({ isEdit: true, isInbox: false });

  if (!isTransfer) {
    if (instCheck) instCheck.checked = isInst;
    if (instSel) instSel.value = String(isInst ? instMonths : 2);
  }
  if (isSaving) {
    populateLinkedAssetSelect(exp.linkedAssetId || '', exactOwner);
    const linkedSel = document.getElementById('expLinkedAsset');
    if (linkedSel) linkedSel.value = exp.linkedAssetId || '';
  }
  if (!isTransfer && typeof populateExpCardSelect === 'function') {
    populateExpCardSelect(
      hasCardMaster ? exp.cardId : '',
      exp._ownerKey || resolvedOwner,
      state.expDeletedCardSnapshotName
    );
  }
  document.getElementById('expAmount').value = formatCommaNumber(displayAmount);
  setCustomDatetimeValue(baseDt);
  document.getElementById('expPlace').value = exp.place || '';
  document.getElementById('expMemo').value = exp.memo || '';
  if (isLegacyNormalTransfer) {
    renderExpTransferPreview();
  }
  syncExpPaymentMethodUI({ preserveInstallment: true });
  updateInstallmentPreview();
  syncAllCustomSelects();

  const noticeEl = document.getElementById('expEditInstallmentNotice');
  if (noticeEl) {
    if (isInst) {
      noticeEl.textContent = `할부 ${instMonths}개월 수정 시 전체 회차 반영`;
      noticeEl.classList.remove('hidden');
    } else if (isLegacyNormalTransfer) {
      noticeEl.textContent = '기존 단일 이체 내역입니다. 저장 시 보내는 가계부(지출)와 받는 가계부(수입) 쌍으로 전환됩니다.';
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

  document.getElementById('expenseFormTitle').textContent = isLegacyNormalTransfer ? '이체 수정' : '거래 수정';
  document.getElementById('expenseSubmitBtn').textContent = '저장';
  if (typeof syncExpenseModalLedgerBadge === 'function') syncExpenseModalLedgerBadge();
  hideExpTitleSuggestions();
  document.getElementById('expenseModal').classList.remove('hidden');
};

function resetExpenseForm() {
  const formEl = document.getElementById('expenseForm');
  if (formEl) {
    formEl.dataset.ownerKey = state.currentUser;
    formEl.dataset.context = 'ledger';
    formEl.dataset.editingInstallment = 'false';
    formEl.dataset.inboxItemId = '';
    formEl.dataset.origTxType = '';
  }
  state.editingInboxItemId = '';
  state.expModalContext = 'ledger';
  state.editingTxType = '';
  state.editingTransferId = '';
  state.expTxType = 'expense';
  state.expTransferSub = 'saving';
  state.expLegacyRawPm = '';
  state.editingIncomeOrigTime = '09:00';

  const originBanner = document.getElementById('expBanksaladOriginBanner');
  if (originBanner) {
    originBanner.innerHTML = '';
    originBanner.classList.add('hidden');
  }
  const ledgerSenderRow = document.getElementById('expLedgerSenderRow');
  if (ledgerSenderRow) {
    ledgerSenderRow.classList.add('hidden');
    ledgerSenderRow.classList.remove('is-single-col');
  }
  const targetLedgerGroup = document.getElementById('expTargetLedgerGroup');
  if (targetLedgerGroup) targetLedgerGroup.classList.add('hidden');
  const targetLedgerSel = document.getElementById('expTargetLedger');
  if (targetLedgerSel) targetLedgerSel.disabled = false;
  const inboxSenderGroup = document.getElementById('expInboxSenderGroup');
  if (inboxSenderGroup) inboxSenderGroup.classList.add('hidden');
  const inboxSenderSel = document.getElementById('expInboxSenderKey');
  if (inboxSenderSel) {
    inboxSenderSel.value = '';
    inboxSenderSel.disabled = false;
  }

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
  document.getElementById('quickNewAssetBox')?.classList.add('hidden');
  document.getElementById('quickNewCardBox')?.classList.add('hidden');
  state.expPaymentMethod = 'card';
  state.expDeletedCardSnapshotName = '';
  state.expClearCardSnapshot = false;
  if (typeof populateExpCardSelect === 'function') {
    populateExpCardSelect('', state.currentUser, '');
  }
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
  // AC-10 safety net: restore all fields that may have been locked by confirmed inbox view
  ['expTitle', 'expAmount', 'expPlace', 'expMemo'].forEach((elId) => {
    const el = document.getElementById(elId);
    if (el) {
      el.readOnly = false;
      el.disabled = false;
    }
  });
  [
    'expTargetLedger',
    'expTransferFromLedger',
    'expTransferToLedger',
    'expInboxSenderKey',
    'expCategory1',
    'expCategory2',
    'expIncomeCategory',
    'expTransferCategory',
    'expLinkedAsset',
    'expCardId',
    'expInstallmentCheck',
    'dtPickerTriggerBtn',
    'goManageCategoryBtn',
    'toggleQuickNewAssetBtn',
    'toggleQuickNewCardBtn',
    'openCardManageFromExpBtn'
  ].forEach((elId) => {
    const el = document.getElementById(elId);
    if (el) el.disabled = false;
  });
  document
    .querySelectorAll('#expenseForm .payment-method-btn, #expQuickAmountBar button, #expTransferSubSwitcher button, #expInstallmentInputArea .inst-chip')
    .forEach((btn) => {
      btn.disabled = false;
    });

  document.querySelectorAll('#expTypeSwitcher [data-tx-type]').forEach((btn) => {
    btn.disabled = false;
  });
  syncExpModalFieldsByType({ isEdit: false, isInbox: false });
  updateInstallmentPreview();

  document.getElementById('expenseFormTitle').textContent = '거래 기록';
  const submitBtnEl = document.getElementById('expenseSubmitBtn');
  if (submitBtnEl) {
    submitBtnEl.textContent = '저장';
    submitBtnEl.disabled = false;
  }
  syncAllCustomSelects();
}

window.deleteExpense = async function (id, ownerKey = state.currentUser) {
  const exp = state.expenses.find(
    (e) => e.id === id && (!ownerKey || ownerKey === ALL_LEDGERS_KEY || e._ownerKey === ownerKey)
  );
  if (!exp) return;
  if (typeof isLedgerTransfer === 'function' && isLedgerTransfer(exp)) {
    await window.deleteLedgerTransfer(exp.transferId);
    return;
  }
  const instMonths = Number(exp.installmentMonths || 1);
  const instCurr = Number(exp.installmentCurrent || 1);
  const targetUser = exp._ownerKey || ownerKey || state.currentUser;

  let backupBaseDt = exp.datetime;
  if (instMonths > 1 && exp.installmentGroupId) {
    const firstItem = state.expenses.find(
      (e) =>
        e._ownerKey === targetUser &&
        e.installmentGroupId === exp.installmentGroupId &&
        Number(e.installmentCurrent || 1) === 1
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

    const backupEntryType = resolveEntryType(exp);
    const rawBackupPm = typeof getEffectivePaymentMethod === 'function' ? getEffectivePaymentMethod(exp) : '';
    const backupPm =
      backupEntryType === 'transfer'
        ? 'transfer'
        : rawBackupPm === 'card' || rawBackupPm === 'cash'
        ? rawBackupPm
        : rawBackupPm === 'pay' && exp.cardId
        ? 'card'
        : '';
    const backupCardId = backupPm === 'card' ? exp.cardId || '' : '';

    const backupPayload = {
      entryType: backupEntryType,
      title: exp.title,
      category1: exp.category1,
      category2: exp.category2,
      amount: backupAmount,
      datetime: backupBaseDt,
      linkedAssetId: backupEntryType === 'transfer' ? exp.linkedAssetId || '' : '',
      place: exp.place || '',
      memo: exp.memo || '',
      installmentMonths: backupEntryType === 'transfer' ? 1 : instMonths,
      paymentMethod: backupPm,
      cardId: backupCardId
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
              : '삭제한 내역이 복구되었습니다.'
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
  const isAllMode = typeof isAllLedgersMode === 'function' && isAllLedgersMode();
  const targetUser =
    (id && formEl?.dataset?.ownerKey) ||
    document.getElementById('expTargetLedger')?.value ||
    (isAllMode ? getLedgersList()[0]?.id || 'heehwan' : state.currentUser);
  const isLegacyTransfer = state.expTxType === 'transfer';
  const isSaving = typeof isExpSavingSelected === 'function' ? isExpSavingSelected() : isLegacyTransfer && state.expTransferSub === 'saving';
  const isTransfer = isLegacyTransfer || isSaving;
  const category1 = isSaving
    ? '저축'
    : isLegacyTransfer
    ? '이체'
    : document.getElementById('expCategory1').value;
  const category2 = isSaving
    ? document.getElementById('expCategory2').value
    : isLegacyTransfer
    ? document.getElementById('expTransferCategory')?.value || getTransferCategoriesList()[0]
    : document.getElementById('expCategory2').value;
  const linkedAssetId = isSaving ? document.getElementById('expLinkedAsset').value : '';
  const instMonths = isTransfer ? 1 : getSelectedInstallmentMonths();

  const title = document.getElementById('expTitle').value.trim();
  const amount = parseCommaNumber(document.getElementById('expAmount').value);
  if (!title || amount <= 0) {
    showToast('내용과 금액을 확인해주세요.');
    return;
  }

  if (instMonths > 1) {
    const confirmed = await showConfirmModal({
      title: '할부 내역 오늘 날짜로 복제',
      message: `'${title}' 내역을 오늘부터 시작하는 ${instMonths}개월 할부(총 ${formatKRW(amount)})로 새로 복제하시겠습니까?`,
      confirmText: '할부 복제',
      danger: false
    });
    if (!confirmed) return;
  }

  const nowDt = getCurrentLocalDatetime();
  const pmCardPayload = getSelectedExpCardPayload();
  const payload = {
    entryType: isTransfer ? 'transfer' : 'expense',
    title,
    category1,
    category2,
    amount,
    datetime: nowDt,
    linkedAssetId,
    place: isTransfer ? '' : document.getElementById('expPlace').value,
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
                  showToast('복제한 내역이 취소되었습니다.');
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
                <span class="monthly-delete-meta">+${formatKRW(info.total)}</span>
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
      const instMeta = info.instCount > 0 ? ' · 할부 포함' : '';
      return `
        <div class="monthly-delete-item">
          <div class="monthly-delete-info">
            <strong>${escapeHtml(formatMonthLabel(ym))}${isFuture ? ' <span style="font-size:11px; color:var(--user-accent-text, var(--user-accent));">(예정)</span>' : ''}</strong>
            <span class="monthly-delete-meta">${formatKRW(info.total)}${instMeta}</span>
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

  const instNotice =
    instGroups.size > 0
      ? `\n\n※ 이 달에 포함된 할부 ${instGroups.size}건(타 월 연결 회차 ${extraLinkedCount}건)도 데이터 정합성을 위해 함께 삭제됩니다.`
      : '';
  const transferCount = monthExps.filter((e) => typeof isLedgerTransfer === 'function' && isLedgerTransfer(e)).length;
  const transferNotice =
    transferCount > 0
      ? `\n\n※ 이 달에 포함된 가계부 이체 지출 ${transferCount}건과 연결된 상대 가계부의 수입 내역도 함께 삭제됩니다.`
      : '';
  const label = formatMonthLabel(ym);
  const confirmed = await showConfirmModal({
    title: `${label} 전체 삭제`,
    message: `${label} 지출 내역 ${monthExps.length}건을 모두 삭제하시겠습니까?${instNotice}${transferNotice}\n이 작업은 되돌릴 수 없습니다.`,
    confirmText: '월 전체 삭제'
  });
  if (!confirmed) {
    return;
  }
  try {
    const res = await apiCall(`/api/expenses/month/${ym}?cascadeTransfer=true`, { method: 'DELETE' });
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

