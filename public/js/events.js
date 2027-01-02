function switchTab(tabId) {
  document.body.classList.remove('is-inbox-view');

  document.querySelectorAll('.tab-btn').forEach((b) => {
    b.classList.toggle('active', b.dataset.tab === tabId);
  });
  document.querySelectorAll('.tab-panel').forEach((p) => {
    p.classList.toggle('active', p.id === tabId);
  });
  if (typeof saveAuthSession === 'function') {
    saveAuthSession('app', state.currentUser);
  }
  if (typeof syncHeaderUserBadge === 'function') {
    syncHeaderUserBadge();
  }
  renderAll();
  if (tabId === 'tab-analytics') {
    requestAnimationFrame(drawStackedBridgeRibbons);
  }
}

// Event Bindings (modularized by feature domain)
function bindEvents() {
  bindAuthEvents();
  bindNavigationAndPickerEvents();
  bindExpenseEvents();
  bindCardAndIncomeEvents();
  bindAnalyticsEvents();
  bindAssetEvents();
  bindInboxEvents();
  bindCategoryAndSettingsEvents();
  bindGlobalModalEvents();
}

function bindCardAndIncomeEvents() {
  // Transaction Type 3-segment switcher inside Unified Modal
  document.getElementById('expTypeSwitcher')?.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-tx-type]');
    if (!btn || btn.disabled) return;
    if (typeof window.setExpTxType === 'function') {
      window.setExpTxType(btn.dataset.txType);
    }
  });

  // Transfer Sub-Type toggle (저축 적립 | 일반 이체 — legacy inbox compatibility)
  document.getElementById('expTransferSubSwitcher')?.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-transfer-sub]');
    if (!btn) return;
    if (typeof window.setExpTransferSub === 'function') {
      window.setExpTransferSub(btn.dataset.transferSub);
    }
  });

  // Ledger-to-Ledger Transfer Selectors & Swap Button
  document.getElementById('expTransferFromLedger')?.addEventListener('change', () => {
    const fromSel = document.getElementById('expTransferFromLedger');
    const toSel = document.getElementById('expTransferToLedger');
    if (fromSel && toSel && fromSel.value === toSel.value) {
      const other = getLedgersList().find((l) => l.id !== fromSel.value);
      if (other) {
        toSel.value = other.id;
        if (typeof renderCustomSelectVisual === 'function') renderCustomSelectVisual('expTransferToLedger');
      }
    }
    if (typeof renderExpTransferPreview === 'function') renderExpTransferPreview();
  });
  document.getElementById('expTransferToLedger')?.addEventListener('change', () => {
    const fromSel = document.getElementById('expTransferFromLedger');
    const toSel = document.getElementById('expTransferToLedger');
    if (fromSel && toSel && fromSel.value === toSel.value) {
      const other = getLedgersList().find((l) => l.id !== toSel.value);
      if (other) {
        fromSel.value = other.id;
        if (typeof renderCustomSelectVisual === 'function') renderCustomSelectVisual('expTransferFromLedger');
      }
    }
    if (typeof renderExpTransferPreview === 'function') renderExpTransferPreview();
  });
  document.getElementById('expTransferSwapBtn')?.addEventListener('click', () => {
    if (typeof window.swapTransferLedgers === 'function') window.swapTransferLedgers();
  });

  // Feed 4-way Transaction Type Filter (전체 | 지출 | 수입 | 이체)
  document.getElementById('txTypeFilterBar')?.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-tx-filter]');
    if (!btn) return;
    if (typeof window.selectTxTypeFilter === 'function') {
      window.selectTxTypeFilter(btn.dataset.txFilter);
    }
  });

  // Card Manage Modal Type Filter (전체 | 신용 | 체크)
  document.getElementById('cardManageTypeFilter')?.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-card-type-filter]');
    if (!btn) return;
    if (typeof window.selectCardManageTypeFilter === 'function') {
      window.selectCardManageTypeFilter(btn.dataset.cardTypeFilter);
    }
  });

  // Payment Method 2-button grid inside Expense Modal (카드 | 현금)
  const pmGrid = document.getElementById('expPaymentMethodGrid');
  if (pmGrid) {
    pmGrid.addEventListener('click', (e) => {
      const btn = e.target.closest('.payment-method-btn[data-pm]');
      if (!btn) return;
      const nextPm = btn.dataset.pm === 'cash' ? 'cash' : 'card';
      const keepCard = nextPm === 'card';
      if (typeof setExpPaymentMethod === 'function') {
        setExpPaymentMethod(nextPm, {
          preserveInstallment: keepCard,
          resetCard: !keepCard
        });
      }
    });
  }

  // Track intentional clear of deleted card snapshot when user changes #expCardId
  const expCardSel = document.getElementById('expCardId');
  if (expCardSel) {
    expCardSel.addEventListener('change', () => {
      const val = expCardSel.value || '';
      if (val === '') {
        state.expClearCardSnapshot = Boolean(state.expDeletedCardSnapshotName);
        state.expDeletedCardSnapshotName = '';
      } else if (val !== '__DELETED_SNAPSHOT__') {
        state.expClearCardSnapshot = false;
        state.expDeletedCardSnapshotName = '';
      }
    });
  }

  // Quick New Card Inline Box inside Expense Modal
  document.getElementById('toggleQuickNewCardBtn')?.addEventListener('click', () => {
    const box = document.getElementById('quickNewCardBox');
    if (!box) return;
    box.classList.toggle('hidden');
    if (!box.classList.contains('hidden')) {
      document.getElementById('quickCardName')?.focus();
    }
  });
  document.getElementById('cancelQuickCardBtn')?.addEventListener('click', () => {
    document.getElementById('quickNewCardBox')?.classList.add('hidden');
  });
  document.getElementById('saveQuickCardBtn')?.addEventListener('click', () => {
    if (typeof saveQuickNewCard === 'function') saveQuickNewCard();
  });
  ['quickCardName', 'quickCardMonthlyTarget'].forEach((id) => {
    document.getElementById(id)?.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        document.getElementById('saveQuickCardBtn')?.click();
      }
    });
  });
  document.getElementById('openCardManageFromExpBtn')?.addEventListener('click', () => {
    if (typeof openCardManageModal === 'function') openCardManageModal();
  });
  bindCommaAmountInput(document.getElementById('quickCardMonthlyTarget'));

  // Card Manage Modal (#cardManageModal)
  const cardModal = document.getElementById('cardManageModal');
  document.getElementById('closeCardManageModalBtn')?.addEventListener('click', () => {
    if (typeof closeCardManageModal === 'function') closeCardManageModal();
  });
  if (cardModal) {
    bindModalBackdropClose(cardModal, () => {
      if (typeof closeCardManageModal === 'function') closeCardManageModal();
    });
  }
  document.getElementById('toggleCardFormBtn')?.addEventListener('click', () => {
    if (typeof toggleCardForm === 'function') toggleCardForm();
  });
  document.getElementById('cardCancelEditBtn')?.addEventListener('click', () => {
    if (typeof resetCardForm === 'function') resetCardForm(false);
  });
  document.getElementById('cardForm')?.addEventListener('submit', (e) => {
    if (typeof handleCardFormSubmit === 'function') handleCardFormSubmit(e);
  });
  document.getElementById('cardIssuer')?.addEventListener('input', () => {
    if (typeof renderCardIssuerPresets === 'function') renderCardIssuerPresets();
  });
  bindCommaAmountInput(document.getElementById('cardMonthlyTarget'));

  // Open Card Manager from Settings Modal
  document.getElementById('openCardManageFromSettingsBtn')?.addEventListener('click', () => {
    document.getElementById('dataModal')?.classList.add('hidden');
    if (typeof openCardManageModal === 'function') openCardManageModal();
  });
}

function bindAuthEvents() {
  // Landing Quiz Gate & User Profile Switcher
  document.getElementById('quizGateForm').addEventListener('submit', handleQuizGateSubmit);
  document.getElementById('lockAppBtn').addEventListener('click', lockToQuizGate);
  document.getElementById('headerUserSwitchBtn').addEventListener('click', (e) => {
    e.stopPropagation();
    toggleHeaderUserPopover();
  });
  const openFullProfileBtn = document.getElementById('openFullProfileScreenBtn');
  if (openFullProfileBtn) {
    openFullProfileBtn.addEventListener('click', () => {
      closeHeaderUserPopover();
      openHomeScreen();
    });
  }
  const brandHomeBtn = document.getElementById('brandHomeBtn');
  if (brandHomeBtn) {
    brandHomeBtn.addEventListener('click', () => {
      openHomeScreen();
    });
  }
  document.getElementById('switchUserFromSettingsBtn').addEventListener('click', () => {
    const dataModal = document.getElementById('dataModal');
    if (dataModal) dataModal.classList.add('hidden');
    openLedgerManageModal();
  });

  // Home Dashboard Shell Bindings
  document.getElementById('homeBrandBtn')?.addEventListener('click', scrollHomeToTop);
  document.getElementById('homePrevMonthBtn')?.addEventListener('click', () => shiftHomeMonth(-1));
  document.getElementById('homeNextMonthBtn')?.addEventListener('click', () => shiftHomeMonth(1));
  document.getElementById('homeCurrMonthBtn')?.addEventListener('click', resetHomeMonthToCurrent);
  document.getElementById('homeThemeToggleBtn')?.addEventListener('click', () => toggleColorTheme());
  document.getElementById('homeManageLedgerBtn')?.addEventListener('click', openLedgerManageModal);
  document.getElementById('homeLockBtn')?.addEventListener('click', lockToQuizGate);
  document.getElementById('homeCreateLedgerHeaderBtn')?.addEventListener('click', () => {
    openCreateLedgerModal({ fromLanding: true });
  });
  document.querySelectorAll('#homeScopeSwitcher [data-home-scope]').forEach((btn) => {
    btn.addEventListener('click', () => {
      selectHomeScope(btn.dataset.homeScope);
    });
  });
  const popCreateBtn = document.getElementById('popoverCreateLedgerBtn');
  if (popCreateBtn) {
    popCreateBtn.addEventListener('click', () => {
      closeHeaderUserPopover();
      openCreateLedgerModal({ fromLanding: false });
    });
  }
  const popManageBtn = document.getElementById('popoverManageLedgerBtn');
  if (popManageBtn) {
    popManageBtn.addEventListener('click', () => {
      closeHeaderUserPopover();
      openLedgerManageModal();
    });
  }
  const openCreateFromManageBtn = document.getElementById('openCreateLedgerFromManageBtn');
  if (openCreateFromManageBtn) {
    openCreateFromManageBtn.addEventListener('click', () => {
      openCreateLedgerModal({ fromLanding: false });
    });
  }
  const ledgerManageModal = document.getElementById('ledgerManageModal');
  const closeLedgerManageBtn = document.getElementById('closeLedgerManageModalBtn');
  if (closeLedgerManageBtn) {
    closeLedgerManageBtn.addEventListener('click', closeLedgerManageModal);
  }
  if (ledgerManageModal) {
    bindModalBackdropClose(ledgerManageModal, closeLedgerManageModal);
  }

  const ledgerEditModal = document.getElementById('ledgerEditModal');
  const closeLedgerEditBtn = document.getElementById('closeLedgerEditModalBtn');
  const cancelLedgerEditBtn = document.getElementById('cancelLedgerEditModalBtn');
  if (closeLedgerEditBtn) {
    closeLedgerEditBtn.addEventListener('click', closeLedgerEditModal);
  }
  if (cancelLedgerEditBtn) {
    cancelLedgerEditBtn.addEventListener('click', closeLedgerEditModal);
  }
  if (ledgerEditModal) {
    bindModalBackdropClose(ledgerEditModal, closeLedgerEditModal);
  }
  const ledgerEditForm = document.getElementById('ledgerEditForm');
  if (ledgerEditForm) {
    ledgerEditForm.addEventListener('submit', handleLedgerEditSubmit);
  }
  const ledgerEditNameInp = document.getElementById('ledgerEditName');
  if (ledgerEditNameInp) {
    ledgerEditNameInp.addEventListener('input', renderLedgerEditUI);
  }
  const ledgerEditDescInp = document.getElementById('ledgerEditDesc');
  if (ledgerEditDescInp) {
    ledgerEditDescInp.addEventListener('input', renderLedgerEditUI);
  }
  const ledgerEditCustomColorInp = document.getElementById('ledgerEditCustomColorInput');
  if (ledgerEditCustomColorInp) {
    ledgerEditCustomColorInp.addEventListener('input', (e) => {
      state.ledgerEditColor = e.target.value;
      state.ledgerEditManualColor = true;
      renderLedgerEditUI();
    });
  }
}

function bindNavigationAndPickerEvents() {
  // Tabs
  document.querySelectorAll('.tab-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      switchTab(btn.dataset.tab);
    });
  });

  // Custom Month Selector Events
  document.getElementById('prevMonthBtn').addEventListener('click', () => {
    state.selectedMonth = shiftMonth(state.selectedMonth, -1);
    state.previewCurrentMonthReport = false;
    renderAll();
  });
  document.getElementById('nextMonthBtn').addEventListener('click', () => {
    const maxNavYm = getMaxNavigableYearMonth();
    const nextYm = shiftMonth(state.selectedMonth, 1);
    if (nextYm > maxNavYm) return;
    state.selectedMonth = nextYm;
    state.previewCurrentMonthReport = false;
    renderAll();
  });
  document.getElementById('currentMonthBtn').addEventListener('click', () => {
    state.selectedMonth = getCurrentYearMonth();
    state.previewCurrentMonthReport = false;
    renderAll();
  });
  document.getElementById('monthPickerTrigger').addEventListener('click', (e) => {
    e.stopPropagation();
    toggleMonthPopover();
  });
  document.getElementById('pickerPrevYearBtn').addEventListener('click', (e) => {
    e.stopPropagation();
    state.pickerYear -= 1;
    renderMonthPopover();
  });
  document.getElementById('pickerNextYearBtn').addEventListener('click', (e) => {
    e.stopPropagation();
    const [maxY] = getMaxNavigableYearMonth().split('-').map(Number);
    if (state.pickerYear >= maxY) return;
    state.pickerYear += 1;
    renderMonthPopover();
  });
  document.getElementById('popoverThisMonthBtn').addEventListener('click', () => {
    state.selectedMonth = getCurrentYearMonth();
    state.previewCurrentMonthReport = false;
    closeMonthPopover();
    renderAll();
  });

  document.addEventListener('click', (e) => {
    const wrap = document.querySelector('.custom-month-picker-wrap');
    if (wrap && !wrap.contains(e.target)) {
      closeMonthPopover();
    }
    const userWrap = document.querySelector('.header-user-switcher-wrap');
    if (userWrap && !userWrap.contains(e.target)) {
      closeHeaderUserPopover();
    }
    if (!e.target.closest('.finlog-select')) {
      closeAllCustomSelects();
    }
    if (!e.target.closest('.finlog-date-field') && !e.target.closest('#finlogDatePickerPortal')) {
      if (typeof closeCustomDatePicker === 'function') closeCustomDatePicker();
    }
    if (!e.target.closest('#expTitleAutocompleteWrap')) {
      hideExpTitleSuggestions();
    }
  });

  // Custom Datetime Picker Events inside Expense Modal
  document.getElementById('dtPickerTriggerBtn').addEventListener('click', () => {
    toggleDtPopover();
  });
  document.getElementById('calPrevMonthBtn').addEventListener('click', () => {
    state.dtCalMonth -= 1;
    if (state.dtCalMonth < 1) {
      state.dtCalMonth = 12;
      state.dtCalYear -= 1;
    }
    renderCustomDtPopover();
  });
  document.getElementById('calNextMonthBtn').addEventListener('click', () => {
    const currYm = getCurrentYearMonth();
    let ny = state.dtCalYear;
    let nm = state.dtCalMonth + 1;
    if (nm > 12) {
      nm = 1;
      ny += 1;
    }
    if (`${ny}-${String(nm).padStart(2, '0')}` > currYm) return;
    state.dtCalYear = ny;
    state.dtCalMonth = nm;
    renderCustomDtPopover();
  });
  document.getElementById('dtQuickTodayBtn').addEventListener('click', () => {
    const now = new Date();
    state.dtCalYear = now.getFullYear();
    state.dtCalMonth = now.getMonth() + 1;
    state.dtSelectedDate = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
    renderCustomDtPopover();
  });
  document.getElementById('dtQuickYesterdayBtn').addEventListener('click', () => {
    const yest = new Date();
    yest.setDate(yest.getDate() - 1);
    state.dtCalYear = yest.getFullYear();
    state.dtCalMonth = yest.getMonth() + 1;
    state.dtSelectedDate = `${yest.getFullYear()}-${String(yest.getMonth() + 1).padStart(2, '0')}-${String(yest.getDate()).padStart(2, '0')}`;
    renderCustomDtPopover();
  });
  document.getElementById('dtQuickNowBtn').addEventListener('click', () => {
    setCustomDatetimeValue(getCurrentLocalDatetime());
    renderCustomDtPopover();
  });
  document.getElementById('dtConfirmBtn').addEventListener('click', () => {
    closeDtPopover();
  });
}

function bindExpenseEvents() {
  // '+' Box & Hero Button to Open Unified Transaction Modal
  document.getElementById('openAddExpenseBoxBtn').addEventListener('click', () => openNewExpenseModal());
  const heroAddBtn = document.getElementById('heroAddExpenseBtn');
  if (heroAddBtn) {
    heroAddBtn.addEventListener('click', () => openNewExpenseModal());
  }
  const fabAddBtn = document.getElementById('fabAddExpenseBtn');
  if (fabAddBtn) {
    fabAddBtn.addEventListener('click', () => openNewExpenseModal());
  }
  document.getElementById('closeExpenseModalBtn').addEventListener('click', closeExpenseModal);
  document.getElementById('expenseCancelModalBtn').addEventListener('click', closeExpenseModal);

  // Expense Title Historical Autocomplete Events
  const expTitleInput = document.getElementById('expTitle');
  if (expTitleInput) {
    const triggerTitleSuggest = () => {
      renderExpTitleSuggestions(expTitleInput.value);
    };
    expTitleInput.addEventListener('input', triggerTitleSuggest);
    expTitleInput.addEventListener('compositionupdate', triggerTitleSuggest);
    expTitleInput.addEventListener('keyup', (e) => {
      if (['ArrowDown', 'ArrowUp', 'Enter', 'Escape'].includes(e.key)) return;
      triggerTitleSuggest();
    });
    expTitleInput.addEventListener('focus', () => {
      if (expTitleInput.value.trim()) {
        triggerTitleSuggest();
      }
    });
    expTitleInput.addEventListener('keydown', (e) => {
      const menuEl = document.getElementById('expTitleSuggestMenu');
      const isOpen = menuEl && !menuEl.classList.contains('hidden');
      const items = state.expTitleSuggestions || [];
      if (!isOpen || items.length === 0) return;

      if (e.key === 'ArrowDown') {
        e.preventDefault();
        state.expTitleSuggestIndex = (state.expTitleSuggestIndex + 1) % items.length;
        updateExpTitleSuggestActiveHighlight();
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        state.expTitleSuggestIndex =
          state.expTitleSuggestIndex <= 0 ? items.length - 1 : state.expTitleSuggestIndex - 1;
        updateExpTitleSuggestActiveHighlight();
      } else if (e.key === 'Enter' && state.expTitleSuggestIndex >= 0) {
        e.preventDefault();
        window.pickExpTitleSuggestion(state.expTitleSuggestIndex);
      } else if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        hideExpTitleSuggestions();
      }
    });
  }

  // Category Monthly Target Budget Modal Events
  const budgetModal = document.getElementById('budgetModal');
  const openBudgetBtn = document.getElementById('openBudgetModalBtn');
  if (openBudgetBtn) {
    openBudgetBtn.addEventListener('click', () => window.openBudgetModal());
  }
  const openBudgetSettingsBtn = document.getElementById('openBudgetFromSettingsBtn');
  if (openBudgetSettingsBtn) {
    openBudgetSettingsBtn.addEventListener('click', () => {
      document.getElementById('dataModal').classList.add('hidden');
      window.openBudgetModal();
    });
  }
  const closeBudgetBtn = document.getElementById('closeBudgetModalBtn');
  if (closeBudgetBtn) {
    closeBudgetBtn.addEventListener('click', closeBudgetModal);
  }
  const cancelBudgetBtn = document.getElementById('cancelBudgetModalBtn');
  if (cancelBudgetBtn) {
    cancelBudgetBtn.addEventListener('click', closeBudgetModal);
  }
  if (budgetModal) {
    bindModalBackdropClose(budgetModal, closeBudgetModal);
  }
  const fillPrevBudgetsBtn = document.getElementById('fillPrevMonthBudgetsBtn');
  if (fillPrevBudgetsBtn) {
    fillPrevBudgetsBtn.addEventListener('click', fillPrevMonthBudgets);
  }
  const clearAllBudgetsBtn = document.getElementById('clearAllBudgetsBtn');
  if (clearAllBudgetsBtn) {
    clearAllBudgetsBtn.addEventListener('click', clearAllBudgets);
  }
  const budgetTargetSel = document.getElementById('budgetTargetLedgerSelect');
  if (budgetTargetSel) {
    budgetTargetSel.addEventListener('change', () => {
      if (typeof renderBudgetModalInputs === 'function') {
        renderBudgetModalInputs('', budgetTargetSel.value);
      }
    });
  }
  const budgetFormEl = document.getElementById('budgetForm');
  if (budgetFormEl) {
    budgetFormEl.addEventListener('submit', async (e) => {
      e.preventDefault();
      const targetLedgerId =
        typeof getBudgetTargetLedgerId === 'function'
          ? getBudgetTargetLedgerId()
          : state.currentUser || 'heehwan';
      const nextBudgets = {};
      document.querySelectorAll('#budgetCategoryInputsList .budget-cat-input').forEach((inp) => {
        const c1 = inp.dataset.cat1;
        const amt = parseCommaNumber(inp.value);
        if (c1 && amt > 0) {
          nextBudgets[c1] = amt;
        }
      });
      await withButtonLoading(budgetFormEl.querySelector('button[type="submit"]'), async () => {
        try {
          const res = await apiCall('/api/budgets', {
            method: 'PUT',
            headers: { 'X-Finlog-User': targetLedgerId },
            body: JSON.stringify({ budgets: nextBudgets })
          });
          closeBudgetModal();
          applyServerState(res.state);
          showToast(
            typeof isAllLedgersMode === 'function' && isAllLedgersMode()
              ? `'${getLedgerLabel(targetLedgerId)}' 월별 목표 지출이 저장되었습니다.`
              : '월별 목표 지출이 저장되었습니다.'
          );
        } catch (err) {
          showToast(err.message);
        }
      });
    });
  }

  bindModalBackdropClose(document.getElementById('expenseModal'), closeExpenseModal);

  document.getElementById('goManageCategoryBtn').addEventListener('click', () => {
    renderCategoryManager();
    document.getElementById('categoryManageModal').classList.remove('hidden');
  });

  // Target Ledger change inside Expense Modal (Banksalad edit mode)
  const expTargetLedgerSel = document.getElementById('expTargetLedger');
  if (expTargetLedgerSel) {
    expTargetLedgerSel.addEventListener('change', () => {
      const formEl = document.getElementById('expenseForm');
      const nextLedgerId = expTargetLedgerSel.value || state.currentUser;
      if (formEl) {
        formEl.dataset.ownerKey = nextLedgerId;
      }
      if (typeof syncExpenseModalLedgerBadge === 'function') {
        syncExpenseModalLedgerBadge();
      }
      populateLinkedAssetSelect('', nextLedgerId);
      if (typeof populateExpCardSelect === 'function') {
        const curCardVal = document.getElementById('expCardId')?.value || '';
        const keepId = curCardVal === '__DELETED_SNAPSHOT__' ? '' : curCardVal;
        populateExpCardSelect(keepId, nextLedgerId, keepId ? '' : state.expDeletedCardSnapshotName || '');
      }
      if (typeof isExpSavingSelected === 'function' ? isExpSavingSelected() : state.expTxType === 'transfer' && state.expTransferSub === 'saving') {
        autoMatchAccountBySubcategory(document.getElementById('expCategory2')?.value || '', nextLedgerId);
      }
      syncAllCustomSelects();
    });
  }

  // 분류 & 상세분류 change in Expense Modal
  document.getElementById('expCategory1').addEventListener('change', () => {
    updateExpCategory2Options();
    toggleSavingLinkBanner();
  });
  document.getElementById('expCategory2').addEventListener('change', (e) => {
    if (typeof isExpSavingSelected === 'function' ? isExpSavingSelected() : state.expTxType === 'transfer' && state.expTransferSub === 'saving') {
      const formEl = document.getElementById('expenseForm');
      const isAllMode = typeof isAllLedgersMode === 'function' && isAllLedgersMode();
      const useTargetSel =
        Boolean(formEl?.dataset?.inboxItemId) ||
        state.expModalContext === 'home' ||
        (!document.getElementById('expenseId')?.value && isAllMode);
      const activeLedgerId = useTargetSel
        ? document.getElementById('expTargetLedger')?.value ||
          formEl?.dataset?.ownerKey ||
          getLedgersList()[0]?.id ||
          'heehwan'
        : (document.getElementById('expenseId')?.value && formEl?.dataset?.ownerKey) ||
          (isAllMode ? getLedgersList()[0]?.id || 'heehwan' : state.currentUser);
      autoMatchAccountBySubcategory(e.target.value, activeLedgerId);
    }
  });

  // Quick Inline New Account inside Expense Modal
  document.getElementById('toggleQuickNewAssetBtn').addEventListener('click', () => {
    const box = document.getElementById('quickNewAssetBox');
    box.classList.toggle('hidden');
    if (!box.classList.contains('hidden')) {
      document.getElementById('quickAssetName').focus();
    }
  });
  document.getElementById('cancelQuickAssetBtn').addEventListener('click', () => {
    document.getElementById('quickNewAssetBox').classList.add('hidden');
  });
  ['quickAssetName', 'quickAssetMemo'].forEach((id) => {
    document.getElementById(id)?.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        document.getElementById('saveQuickAssetBtn')?.click();
      }
    });
  });
  document.getElementById('saveQuickAssetBtn').addEventListener('click', async () => {
    const name = document.getElementById('quickAssetName').value.trim();
    const memo = document.getElementById('quickAssetMemo').value.trim();
    const type = document.getElementById('expCategory2').value || '예금/비상금';
    if (!name) {
      showToast('계좌명을 입력해주세요.');
      return;
    }
    const formEl = document.getElementById('expenseForm');
    const expId = document.getElementById('expenseId').value;
    const isAllMode = typeof isAllLedgersMode === 'function' && isAllLedgersMode();
    const isScopedEdit =
      Boolean(formEl?.dataset?.inboxItemId) ||
      state.expModalContext === 'home' ||
      (!expId && isAllMode);
    const targetLedgerId = isScopedEdit
      ? document.getElementById('expTargetLedger')?.value ||
        formEl?.dataset?.ownerKey ||
        getLedgersList()[0]?.id ||
        'heehwan'
      : (expId && formEl?.dataset?.ownerKey) ||
        (isAllMode ? getLedgersList()[0]?.id || 'heehwan' : state.currentUser);

    await withButtonLoading(document.getElementById('saveQuickAssetBtn'), async () => {
      try {
        const res = await apiCall('/api/assets', {
          method: 'POST',
          headers: { 'X-Finlog-User': targetLedgerId },
          body: JSON.stringify({
            name,
            type,
            firstDepositDate: state.dtSelectedDate || '',
            memo
          })
        });
        if (res.state) {
          if (res.state.allProfiles) state.allProfiles = res.state.allProfiles;
          if (res.state.profileCounts) state.profileCounts = res.state.profileCounts;
          if (targetLedgerId === state.currentUser && !isAllMode) {
            state.rawAssets = res.state.assets || state.allProfiles?.[targetLedgerId]?.assets || [];
            recomputeActiveProfileData();
          } else if (isAllMode) {
            recomputeActiveProfileData();
          }
        }
        populateLinkedAssetSelect(res.asset.id, targetLedgerId);
        document.getElementById('expLinkedAsset').value = res.asset.id;
        syncAllCustomSelects();
        document.getElementById('quickAssetName').value = '';
        document.getElementById('quickAssetMemo').value = '';
        document.getElementById('quickNewAssetBox').classList.add('hidden');
        if (targetLedgerId === state.currentUser || isAllMode) {
          renderAssetsTab();
          renderTopKpis(state.selectedMonth, getPrevMonth(state.selectedMonth));
          if (typeof syncHeaderUserBadge === 'function') syncHeaderUserBadge();
        }
        showToast(`'${name}' 계좌 생성 완료`);
      } catch (err) {
        showToast(err.message);
      }
    });
  });

  // Comma formatting on amount inputs
  bindCommaAmountInput(document.getElementById('expAmount'));
  bindCommaAmountInput(document.getElementById('assetMonthlyTarget'));
  bindCommaAmountInput(document.getElementById('assetTargetAmount'));
  bindCommaAmountInput(document.getElementById('backfillMonthlyAmount'));
  bindCommaAmountInput(document.getElementById('backfillSingleAmount'));
  bindCommaAmountInput(document.getElementById('returnAmountInput'));
  bindCommaAmountInput(document.getElementById('valuationCurrentInput'));

  const expAmountInp = document.getElementById('expAmount');
  if (expAmountInp) {
    expAmountInp.addEventListener('input', () => {
      updateInstallmentPreview();
      if (state.expTxType === 'ledger-transfer' && typeof renderExpTransferPreview === 'function') {
        renderExpTransferPreview();
      }
    });
  }

  // Installment checkbox, select & quick chip buttons
  const instCheckEl = document.getElementById('expInstallmentCheck');
  const instSelEl = document.getElementById('expInstallmentMonths');
  if (instCheckEl) {
    instCheckEl.addEventListener('change', () => {
      if (instCheckEl.checked && instSelEl && (!instSelEl.value || Number(instSelEl.value) < 2)) {
        instSelEl.value = '2';
      }
      updateInstallmentPreview();
      syncAllCustomSelects();
    });
  }
  if (instSelEl) {
    instSelEl.addEventListener('change', () => {
      updateInstallmentPreview();
      syncAllCustomSelects();
    });
  }
  document.querySelectorAll('.inst-chip[data-inst-months]').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (instCheckEl && !instCheckEl.checked) return;
      const m = btn.dataset.instMonths || '2';
      if (instSelEl) {
        instSelEl.value = m;
      }
      updateInstallmentPreview();
      syncAllCustomSelects();
    });
  });

  // Expense Modal Extra Edit Actions (Delete / Duplicate to Today)
  const expModalDeleteBtn = document.getElementById('expenseModalDeleteBtn');
  if (expModalDeleteBtn) {
    expModalDeleteBtn.addEventListener('click', () => {
      const id = document.getElementById('expenseId').value;
      const formEl = document.getElementById('expenseForm');
      const ownerKey = formEl?.dataset?.ownerKey || state.currentUser;
      const origTxType = formEl?.dataset?.origTxType || '';
      if (!id) return;
      if ((origTxType === 'ledger-transfer' || state.editingTransferId) && typeof window.deleteLedgerTransfer === 'function') {
        window.deleteLedgerTransfer(state.editingTransferId || id);
      } else if (origTxType === 'income' && typeof window.deleteIncome === 'function') {
        window.deleteIncome(id, ownerKey);
      } else {
        window.deleteExpense(id, ownerKey);
      }
    });
  }
  const expModalDuplicateBtn = document.getElementById('expenseModalDuplicateBtn');
  if (expModalDuplicateBtn) {
    expModalDuplicateBtn.addEventListener('click', () => {
      window.duplicateCurrentExpenseToToday();
    });
  }

  // Quick amount buttons (event delegation so chips dynamically swap for income/expense/transfer)
  document.getElementById('expQuickAmountBar')?.addEventListener('click', (e) => {
    const addBtn = e.target.closest('[data-add-amount]');
    if (addBtn) {
      const input = document.getElementById('expAmount');
      if (!input) return;
      const cur = parseCommaNumber(input.value);
      input.value = formatCommaNumber(cur + Number(addBtn.dataset.addAmount));
      updateInstallmentPreview();
      if (state.expTxType === 'ledger-transfer' && typeof renderExpTransferPreview === 'function') {
        renderExpTransferPreview();
      }
      return;
    }
    const resetBtn = e.target.closest('[data-reset-amount]');
    if (resetBtn) {
      const input = document.getElementById('expAmount');
      if (input) input.value = '';
      updateInstallmentPreview();
      if (state.expTxType === 'ledger-transfer' && typeof renderExpTransferPreview === 'function') {
        renderExpTransferPreview();
      }
    }
  });

  // Banksalad Draft Save button inside Expense Modal
  const expInboxDraftBtn = document.getElementById('expenseInboxDraftBtn');
  if (expInboxDraftBtn) {
    expInboxDraftBtn.addEventListener('click', () => {
      if (typeof window.submitInboxExpenseModal === 'function') {
        window.submitInboxExpenseModal(false);
      }
    });
  }

  // Unified Transaction Form Submit (지출 / 수입 / 이체)
  document.getElementById('expenseForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const formEl = document.getElementById('expenseForm');
    if (formEl?.dataset?.inboxItemId) {
      if (typeof window.submitInboxExpenseModal === 'function') {
        await window.submitInboxExpenseModal(true);
      }
      return;
    }

    const id = document.getElementById('expenseId').value;
    const origTxType = formEl?.dataset?.origTxType || '';
    const txType = state.expTxType || 'expense';
    const isHomeCtx = state.expModalContext === 'home';
    const isAllMode = typeof isAllLedgersMode === 'function' && isAllLedgersMode();
    const fallbackLedgerId = getLedgersList()[0]?.id || 'heehwan';
    const isConvertingFromPairedTransfer = Boolean(
      state.editingTransferId &&
        origTxType === 'ledger-transfer' &&
        txType !== 'ledger-transfer'
    );
    const targetUser = isConvertingFromPairedTransfer
      ? document.getElementById('expTargetLedger')?.value || formEl?.dataset?.ownerKey || fallbackLedgerId
      : id
      ? formEl?.dataset?.ownerKey || fallbackLedgerId
      : isHomeCtx || isAllMode
      ? document.getElementById('expTargetLedger')?.value || fallbackLedgerId
      : state.currentUser;
    const isEditingInstallment = Boolean(id && formEl?.dataset?.editingInstallment === 'true');
    const title = document.getElementById('expTitle').value.trim();
    const amount = parseCommaNumber(document.getElementById('expAmount').value);
    const datetime = document.getElementById('expDatetime').value;
    const memo = document.getElementById('expMemo').value;

    if (!title) {
      showToast('내용을 입력해주세요.');
      document.getElementById('expTitle')?.focus();
      return;
    }
    if (!amount || amount <= 0) {
      showToast('금액을 1원 이상 입력해주세요.');
      document.getElementById('expAmount')?.focus();
      return;
    }

    if (txType === 'income') {
      if (isConvertingFromPairedTransfer) {
        const confirmed = await showConfirmModal({
          title: '가계부 간 이체 → 수입 전환',
          message: `기존 양방향 이체 내역을 삭제하고 '${getLedgerLabel(targetUser)}' 가계부의 수입으로 전환하시겠습니까?`,
          confirmText: '전환하기',
          danger: false
        });
        if (!confirmed) return;
      } else if (isEditingInstallment && origTxType !== 'income') {
        const confirmed = await showConfirmModal({
          title: '할부 내역 수입 전환',
          message: '할부 회차가 삭제되고 단일 수입 내역으로 변경됩니다.\n계속하시겠습니까?',
          confirmText: '전환하기',
          danger: false
        });
        if (!confirmed) return;
      }
      const category = document.getElementById('expIncomeCategory')?.value || '기타수입';
      const isConvertingToIncome = Boolean(
        isConvertingFromPairedTransfer ||
          (id && origTxType && origTxType !== 'income' && origTxType !== 'ledger-transfer')
      );
      const incPayload = {
        title,
        category,
        amount,
        datetime,
        memo,
        ...(isConvertingFromPairedTransfer
          ? { replaceTransferId: state.editingTransferId }
          : isConvertingToIncome
          ? { replaceExpenseId: id }
          : {})
      };

      await withButtonLoading(document.getElementById('expenseSubmitBtn'), async () => {
        try {
          let res;
          if (id && !isConvertingToIncome) {
            res = await apiCall(`/api/incomes/${encodeURIComponent(id)}`, {
              method: 'PUT',
              headers: { 'X-Finlog-User': targetUser },
              body: JSON.stringify(incPayload)
            });
            showToast('수정 완료');
          } else {
            res = await apiCall('/api/incomes', {
              method: 'POST',
              headers: { 'X-Finlog-User': targetUser },
              body: JSON.stringify(incPayload)
            });
            showToast(isConvertingToIncome ? '수입으로 변경 완료' : '수입 기록 완료');
          }
          if (datetime && datetime.length >= 7) {
            const dtYm = datetime.slice(0, 7);
            if (isHomeCtx) state.homeMonth = dtYm;
            else state.selectedMonth = dtYm;
          }
          resetExpenseForm();
          closeExpenseModal();
          applyServerState(res.state, { preserveCurrentUser: isHomeCtx });
          if (typeof renderHomeDashboard === 'function' && document.body.classList.contains('is-home-view')) {
            renderHomeDashboard();
          }
        } catch (err) {
          showToast(err.message);
        }
      });
      return;
    }

    if (txType === 'ledger-transfer') {
      const fromLedgerId = document.getElementById('expTransferFromLedger')?.value || '';
      const toLedgerId = document.getElementById('expTransferToLedger')?.value || '';
      if (!fromLedgerId || !toLedgerId || fromLedgerId === toLedgerId) {
        showToast('보내는 가계부와 받는 가계부를 서로 다르게 선택해주세요.');
        return;
      }
      const editTransferId = state.editingTransferId || '';
      const isConvertingToTransfer = Boolean(
        !editTransferId &&
          id &&
          (origTxType === 'expense' ||
            origTxType === 'saving' ||
            origTxType === 'legacy-transfer' ||
            origTxType === 'income')
      );
      if (isEditingInstallment && isConvertingToTransfer) {
        const confirmed = await showConfirmModal({
          title: '할부 내역 이체 전환',
          message: '할부 회차가 삭제되고 가계부 간 이체 내역으로 변경됩니다.\n계속하시겠습니까?',
          confirmText: '전환하기',
          danger: false
        });
        if (!confirmed) return;
      }
      const transferPayload = {
        fromLedgerId,
        toLedgerId,
        title,
        amount,
        datetime,
        memo,
        ...(isConvertingToTransfer
          ? {
              replaceLegacy: {
                type: origTxType === 'income' ? 'income' : 'expense',
                ledgerId: targetUser,
                id
              }
            }
          : {})
      };
      await withButtonLoading(document.getElementById('expenseSubmitBtn'), async () => {
        try {
          let res;
          if (editTransferId) {
            res = await apiCall(`/api/transfers/${encodeURIComponent(editTransferId)}`, {
              method: 'PUT',
              body: JSON.stringify(transferPayload)
            });
            showToast('이체 수정 완료');
          } else {
            res = await apiCall('/api/transfers', {
              method: 'POST',
              body: JSON.stringify(transferPayload)
            });
            showToast(
              isConvertingToTransfer
                ? `기존 내역이 ${getLedgerLabel(fromLedgerId)} → ${getLedgerLabel(toLedgerId)} 이체로 변경되었습니다.`
                : `${getLedgerLabel(fromLedgerId)} → ${getLedgerLabel(toLedgerId)} 이체 완료`
            );
          }
          if (datetime && datetime.length >= 7) {
            const dtYm = datetime.slice(0, 7);
            if (isHomeCtx) state.homeMonth = dtYm;
            else state.selectedMonth = dtYm;
          }
          resetExpenseForm();
          closeExpenseModal();
          applyServerState(res.state, { preserveCurrentUser: isHomeCtx });
          if (typeof renderHomeDashboard === 'function' && document.body.classList.contains('is-home-view')) {
            renderHomeDashboard();
          }
        } catch (err) {
          showToast(err.message);
        }
      });
      return;
    }

    const isLegacyTransfer = txType === 'transfer';
    const isSaving =
      txType === 'saving' ||
      (typeof isExpSavingSelected === 'function' ? isExpSavingSelected() : isLegacyTransfer && state.expTransferSub === 'saving');
    const isTransferRecord = isLegacyTransfer || isSaving;
    const isConvertingFromIncome = Boolean(!isConvertingFromPairedTransfer && id && origTxType === 'income');

    if (isConvertingFromPairedTransfer) {
      const targetLabel = isSaving ? '저축' : '지출';
      const confirmed = await showConfirmModal({
        title: `가계부 간 이체 → ${targetLabel} 전환`,
        message: `기존 양방향 이체 내역을 삭제하고 '${getLedgerLabel(targetUser)}' 가계부의 ${targetLabel} 내역으로 전환하시겠습니까?`,
        confirmText: '전환하기',
        danger: false
      });
      if (!confirmed) return;
    } else if (isTransferRecord && isEditingInstallment && !isConvertingFromIncome) {
      const confirmed = await showConfirmModal({
        title: isSaving ? '할부 내역 저축 전환' : '할부 내역 이체 전환',
        message: isSaving
          ? '할부 회차가 삭제되고 단일 저축 내역으로 변경됩니다.\n계속하시겠습니까?'
          : '할부 회차가 삭제되고 단일 이체 내역으로 변경됩니다.\n계속하시겠습니까?',
        confirmText: '전환하기',
        danger: false
      });
      if (!confirmed) return;
    }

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
    const instMonths = isTransferRecord ? 1 : getSelectedInstallmentMonths();
    const pmCardPayload =
      typeof getSelectedExpCardPayload === 'function'
        ? getSelectedExpCardPayload()
        : { paymentMethod: isTransferRecord ? 'transfer' : '', cardId: '', clearCardSnapshot: isTransferRecord };

    const isReplacingExisting = isConvertingFromIncome || isConvertingFromPairedTransfer;
    const payload = {
      entryType: isTransferRecord ? 'transfer' : 'expense',
      title,
      category1,
      category2,
      amount,
      datetime,
      linkedAssetId,
      place: isTransferRecord ? '' : document.getElementById('expPlace').value,
      memo,
      installmentMonths: instMonths,
      paymentMethod: pmCardPayload.paymentMethod,
      cardId: pmCardPayload.cardId,
      ...(id && !isReplacingExisting && pmCardPayload.clearCardSnapshot ? { clearCardSnapshot: true } : {}),
      ...(isConvertingFromIncome ? { replaceIncomeId: id } : {}),
      ...(isConvertingFromPairedTransfer ? { replaceTransferId: state.editingTransferId } : {})
    };

    await withButtonLoading(document.getElementById('expenseSubmitBtn'), async () => {
      try {
        let res;
        if (id && !isReplacingExisting) {
          res = await apiCall(`/api/expenses/${id}`, {
            method: 'PUT',
            headers: { 'X-Finlog-User': targetUser },
            body: JSON.stringify(payload)
          });
          showToast(instMonths > 1 ? `할부(${instMonths}개월) 수정 완료` : '수정 완료');
        } else {
          res = await apiCall('/api/expenses', {
            method: 'POST',
            headers: { 'X-Finlog-User': targetUser },
            body: JSON.stringify(payload)
          });
          showToast(
            isReplacingExisting
              ? isSaving
                ? '저축으로 변경 완료'
                : '지출로 변경 완료'
              : isSaving
              ? '저축 기록 완료'
              : isLegacyTransfer
              ? '이체 기록 완료'
              : instMonths > 1
              ? `${instMonths}개월 할부 기록 완료`
              : '기록 완료'
          );
        }
        const currYm = getCurrentYearMonth();
        if (!isEditingInstallment && payload.datetime && payload.datetime.length >= 7) {
          const dtYm = payload.datetime.slice(0, 7);
          if (isHomeCtx) {
            state.homeMonth = dtYm;
          } else {
            state.selectedMonth = dtYm <= currYm ? dtYm : currYm;
          }
        }
        resetExpenseForm();
        closeExpenseModal();
        applyServerState(res.state, { preserveCurrentUser: isHomeCtx });
        if (typeof renderHomeDashboard === 'function' && document.body.classList.contains('is-home-view')) {
          renderHomeDashboard();
        }
      } catch (err) {
        showToast(err.message);
      }
    });
  });

  // Expense list filters
  document.getElementById('filterCategory1').addEventListener('change', () => {
    updateFilterCategory2Options();
    renderCategoryIconFilterBar(state.selectedMonth);
    renderExpenseList(state.selectedMonth);
  });
  document.getElementById('filterCategory2').addEventListener('change', () => {
    renderExpenseList(state.selectedMonth);
  });
  document.getElementById('filterPaymentMethod')?.addEventListener('change', (e) => {
    state.filterPaymentMethod = e.target.value || 'ALL';
    renderExpenseList(state.selectedMonth);
  });
  let searchRafId = 0;
  document.getElementById('searchExpenseInput').addEventListener('input', () => {
    if (searchRafId) cancelAnimationFrame(searchRafId);
    searchRafId = requestAnimationFrame(() => {
      searchRafId = 0;
      renderExpenseList(state.selectedMonth);
    });
  });
}

function bindAnalyticsEvents() {
  // Analytics Scope Toggle (synced between Donut Hero and Monthly Closing Report)
  document.querySelectorAll('.seg-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const scope = btn.dataset.scope;
      state.analyticsScope = scope;
      document.querySelectorAll('.seg-btn').forEach((b) => {
        b.classList.toggle('active', b.dataset.scope === scope);
      });
      renderAll();
    });
  });

  // Monthly Closing Report Period Tabs (전월 / 전 분기 / 전 반기 / 전 년도)
  document.querySelectorAll('#reportPeriodTabBar .report-period-tab').forEach((btn) => {
    btn.addEventListener('click', () => {
      window.selectReportPeriodMode(btn.dataset.period);
    });
  });

  // Button on '리포트 생성 중' card to jump to the latest completed month
  const goPrevClosedBtn = document.getElementById('goPrevClosedMonthReportBtn');
  if (goPrevClosedBtn) {
    goPrevClosedBtn.addEventListener('click', () => {
      const now = new Date();
      const currentYM = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
      state.selectedMonth = shiftMonth(currentYM, -1);
      state.previewCurrentMonthReport = false;
      renderAll();
    });
  }

  // Live Mid-Month Report Preview toggle buttons
  const previewCurrMonthBtn = document.getElementById('previewCurrMonthReportBtn');
  if (previewCurrMonthBtn) {
    previewCurrMonthBtn.addEventListener('click', () => {
      state.previewCurrentMonthReport = true;
      renderAnalyticsTab(state.selectedMonth, getPrevMonth(state.selectedMonth));
    });
  }
  const exitPreviewBtn = document.getElementById('exitReportPreviewBtn');
  if (exitPreviewBtn) {
    exitPreviewBtn.addEventListener('click', () => {
      state.previewCurrentMonthReport = false;
      renderAnalyticsTab(state.selectedMonth, getPrevMonth(state.selectedMonth));
    });
  }

  // Month Comparison Sort Toggle (당월 지출순 vs 증감폭순)
  document.querySelectorAll('.comp-sort-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.comp-sort-btn').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      state.compSortMode = btn.dataset.sort;
      renderAnalyticsTab(state.selectedMonth, getPrevMonth(state.selectedMonth));
    });
  });

  let resizeRafId = 0;
  window.addEventListener('resize', () => {
    if (getActiveTabId() !== 'tab-analytics') return;
    if (resizeRafId) cancelAnimationFrame(resizeRafId);
    resizeRafId = requestAnimationFrame(() => {
      resizeRafId = 0;
      drawStackedBridgeRibbons();
    });
  });
}

function bindAssetEvents() {
  // Open Account Create Modal
  document.getElementById('toggleAssetFormBtn')?.addEventListener('click', () => {
    if (typeof window.openNewAssetModal === 'function') window.openNewAssetModal();
  });

  // Asset Chart Mode Switcher (자산 추이 | 월별 투자수익)
  document.getElementById('assetChartModeSwitcher')?.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-asset-chart-mode]');
    if (!btn) return;
    if (typeof window.selectAssetChartMode === 'function') {
      window.selectAssetChartMode(btn.dataset.assetChartMode);
    }
  });

  // Asset Modal Close / Backdrop
  const assetModal = document.getElementById('assetModal');
  document.getElementById('closeAssetModalBtn')?.addEventListener('click', () => {
    if (typeof window.closeAssetModal === 'function') window.closeAssetModal();
  });
  document.getElementById('assetCancelEditBtn')?.addEventListener('click', () => {
    if (typeof window.closeAssetModal === 'function') window.closeAssetModal();
  });
  if (assetModal) {
    bindModalBackdropClose(assetModal, () => {
      if (typeof window.closeAssetModal === 'function') window.closeAssetModal();
    });
  }

  // Account Form Owner Ledger Sync
  document.getElementById('assetOwnerLedger')?.addEventListener('change', (e) => {
    const formEl = document.getElementById('assetForm');
    if (formEl && !document.getElementById('assetId')?.value) {
      formEl.dataset.ownerKey = e.target.value || getLedgersList()[0]?.id || 'heehwan';
    }
  });

  // Auto-toggle investment tracking on type change (new account only, until manually changed)
  document.getElementById('assetType')?.addEventListener('change', (e) => {
    const id = document.getElementById('assetId')?.value || '';
    if (!id && !state.assetIsInvestmentManual) {
      const invChk = document.getElementById('assetIsInvestment');
      if (invChk) {
        invChk.checked = ['주식/ETF', '연금저축'].includes(e.target.value);
      }
    }
  });
  document.getElementById('assetIsInvestment')?.addEventListener('change', () => {
    state.assetIsInvestmentManual = true;
  });

  // Dynamic Goal Suggestion & Backfill-After-Save Checkbox Visibility
  ['assetFirstDepositDate', 'assetMaturityDate'].forEach((elId) => {
    document.getElementById(elId)?.addEventListener('change', () => {
      if (typeof window.updateAssetGoalSuggestion === 'function') window.updateAssetGoalSuggestion();
      if (typeof window.syncAssetOpenBackfillRow === 'function') window.syncAssetOpenBackfillRow();
    });
  });
  document.getElementById('assetMonthlyTarget')?.addEventListener('input', () => {
    if (typeof window.updateAssetGoalSuggestion === 'function') window.updateAssetGoalSuggestion();
  });

  // Open Backfill Helper directly from Edit Account Modal
  document.getElementById('openBackfillFromEditBtn')?.addEventListener('click', () => {
    const id = document.getElementById('assetId')?.value || '';
    const ownerKey = document.getElementById('assetForm')?.dataset?.ownerKey || state.currentUser;
    if (!id) return;
    if (typeof window.closeAssetModal === 'function') window.closeAssetModal();
    if (typeof window.openAssetBackfillModal === 'function') window.openAssetBackfillModal(id, ownerKey);
  });

  // Account Form Submit (Create / Update)
  document.getElementById('assetForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const formEl = document.getElementById('assetForm');
    const id = document.getElementById('assetId')?.value || '';
    const isAllMode = typeof isAllLedgersMode === 'function' && isAllLedgersMode();
    const fallbackLedgerId = getLedgersList()[0]?.id || 'heehwan';
    const targetUser = id
      ? formEl?.dataset?.ownerKey || fallbackLedgerId
      : isAllMode
      ? document.getElementById('assetOwnerLedger')?.value || fallbackLedgerId
      : state.currentUser;
    const assetName = (document.getElementById('assetName')?.value || '').trim();
    if (!assetName) {
      showToast('계좌명을 입력해주세요.');
      document.getElementById('assetName')?.focus();
      return;
    }
    const firstDepositDate = document.getElementById('assetFirstDepositDate')?.value || '';
    const maturityDate = document.getElementById('assetMaturityDate')?.value || '';
    if (maturityDate && firstDepositDate && maturityDate < firstDepositDate) {
      showToast('만기일은 첫 납입일보다 빠를 수 없습니다.');
      document.getElementById('finlogDateTrigger-assetMaturityDate')?.focus();
      return;
    }
    const openBackfillAfter = !id && Boolean(document.getElementById('assetOpenBackfillAfterSave')?.checked);
    const payload = {
      name: assetName,
      type: document.getElementById('assetType')?.value || '예금/비상금',
      monthlyTarget: parseCommaNumber(document.getElementById('assetMonthlyTarget')?.value || ''),
      targetAmount: parseCommaNumber(document.getElementById('assetTargetAmount')?.value || ''),
      firstDepositDate,
      maturityDate,
      isInvestment: Boolean(document.getElementById('assetIsInvestment')?.checked),
      memo: document.getElementById('assetMemo')?.value || ''
    };

    await withButtonLoading(document.getElementById('assetSubmitBtn'), async () => {
      try {
        let res;
        if (id) {
          res = await apiCall(`/api/assets/${encodeURIComponent(id)}`, {
            method: 'PUT',
            headers: { 'X-Finlog-User': targetUser },
            body: JSON.stringify(payload)
          });
          showToast('계좌 수정 완료');
        } else {
          res = await apiCall('/api/assets', {
            method: 'POST',
            headers: { 'X-Finlog-User': targetUser },
            body: JSON.stringify(payload)
          });
          showToast('계좌 추가 완료');
        }
        resetAssetForm();
        if (typeof window.closeAssetModal === 'function') window.closeAssetModal();
        applyServerState(res.state);
        if (openBackfillAfter && res.asset?.id && typeof window.openAssetBackfillModal === 'function') {
          window.openAssetBackfillModal(res.asset.id, targetUser);
        }
      } catch (err) {
        showToast(err.message);
      }
    });
  });

  // Backfill Modal Events (#assetBackfillModal)
  const backfillModal = document.getElementById('assetBackfillModal');
  document.getElementById('closeAssetBackfillModalBtn')?.addEventListener('click', () => {
    if (typeof window.closeAssetBackfillModal === 'function') window.closeAssetBackfillModal();
  });
  document.getElementById('cancelAssetBackfillModalBtn')?.addEventListener('click', () => {
    if (typeof window.closeAssetBackfillModal === 'function') window.closeAssetBackfillModal();
  });
  if (backfillModal) {
    bindModalBackdropClose(backfillModal, () => {
      if (typeof window.closeAssetBackfillModal === 'function') window.closeAssetBackfillModal();
    });
  }
  document.getElementById('backfillModeSwitcher')?.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-backfill-mode]');
    if (!btn) return;
    if (typeof window.setBackfillMode === 'function') window.setBackfillMode(btn.dataset.backfillMode);
  });
  ['backfillStartDate', 'backfillEndMonth', 'backfillSkipExisting', 'backfillSingleDate'].forEach((elId) => {
    document.getElementById(elId)?.addEventListener('change', () => {
      if (typeof window.updateBackfillPreview === 'function') window.updateBackfillPreview();
    });
  });
  ['backfillMonthlyAmount', 'backfillSingleAmount'].forEach((elId) => {
    document.getElementById(elId)?.addEventListener('input', () => {
      if (typeof window.updateBackfillPreview === 'function') window.updateBackfillPreview();
    });
  });
  document.getElementById('assetBackfillForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const assetId = state.backfillModalAssetId;
    const targetUser = state.backfillModalOwnerKey || state.currentUser;
    if (!assetId) return;

    let payload;
    if (state.backfillMode === 'single') {
      const date = document.getElementById('backfillSingleDate')?.value || '';
      const amount = parseCommaNumber(document.getElementById('backfillSingleAmount')?.value || '');
      const title = (document.getElementById('backfillSingleTitle')?.value || '').trim();
      if (!date) {
        showToast('납입일을 선택해주세요.');
        return;
      }
      if (!amount || amount <= 0) {
        showToast('총 기납입 금액을 1원 이상 입력해주세요.');
        document.getElementById('backfillSingleAmount')?.focus();
        return;
      }
      payload = { mode: 'single', date, amount, ...(title ? { title } : {}) };
    } else {
      const startDate = document.getElementById('backfillStartDate')?.value || '';
      const endMonth = document.getElementById('backfillEndMonth')?.value || '';
      const amount = parseCommaNumber(document.getElementById('backfillMonthlyAmount')?.value || '');
      const skipExistingMonths = Boolean(document.getElementById('backfillSkipExisting')?.checked);
      if (!startDate || !endMonth) {
        showToast('시작일과 종료 월을 모두 선택해주세요.');
        return;
      }
      if (endMonth < startDate.slice(0, 7)) {
        showToast('종료 월은 시작일보다 빠를 수 없습니다.');
        return;
      }
      if (!amount || amount <= 0) {
        showToast('월 납입액을 1원 이상 입력해주세요.');
        document.getElementById('backfillMonthlyAmount')?.focus();
        return;
      }
      payload = { mode: 'monthly', startDate, endMonth, amount, skipExistingMonths };
    }

    await withButtonLoading(document.getElementById('backfillSubmitBtn'), async () => {
      try {
        const res = await apiCall(`/api/assets/${encodeURIComponent(assetId)}/backfill`, {
          method: 'POST',
          headers: { 'X-Finlog-User': targetUser },
          body: JSON.stringify(payload)
        });
        if (typeof window.closeAssetBackfillModal === 'function') window.closeAssetBackfillModal();
        applyServerState(res.state);
        const created = Number(res.createdCount || 0);
        const skippedCount = Array.isArray(res.skippedMonths) ? res.skippedMonths.length : 0;
        showToast(
          skippedCount > 0
            ? `${created}건 등록 완료 (${skippedCount}개월 건너뜀)`
            : `${created}건 등록 완료`
        );
      } catch (err) {
        showToast(err.message);
      }
    });
  });

  // Investment Monthly Return Modal Events (#assetReturnModal)
  const returnModal = document.getElementById('assetReturnModal');
  document.getElementById('closeAssetReturnModalBtn')?.addEventListener('click', () => {
    if (typeof window.closeAssetReturnModal === 'function') window.closeAssetReturnModal();
  });
  if (returnModal) {
    bindModalBackdropClose(returnModal, () => {
      if (typeof window.closeAssetReturnModal === 'function') window.closeAssetReturnModal();
    });
  }
  document.getElementById('returnPrevMonthBtn')?.addEventListener('click', () => {
    if (typeof window.shiftReturnModalMonth === 'function') window.shiftReturnModalMonth(-1);
  });
  document.getElementById('returnNextMonthBtn')?.addEventListener('click', () => {
    if (typeof window.shiftReturnModalMonth === 'function') window.shiftReturnModalMonth(1);
  });
  document.getElementById('returnSignSwitcher')?.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-return-sign]');
    if (!btn) return;
    if (typeof window.setReturnSign === 'function') window.setReturnSign(btn.dataset.returnSign);
  });
  document.getElementById('toggleValuationCalcBtn')?.addEventListener('click', () => {
    if (typeof window.toggleValuationCalcPanel === 'function') window.toggleValuationCalcPanel();
  });
  document.getElementById('valuationCurrentInput')?.addEventListener('input', () => {
    if (typeof window.updateValuationCalcPreview === 'function') window.updateValuationCalcPreview();
  });
  document.getElementById('applyValuationCalcBtn')?.addEventListener('click', () => {
    if (typeof window.applyValuationCalcResult === 'function') window.applyValuationCalcResult();
  });
  document.getElementById('returnDeleteCurrentBtn')?.addEventListener('click', () => {
    if (typeof window.deleteAssetReturn === 'function') {
      window.deleteAssetReturn(state.returnModalAssetId, state.returnModalOwnerKey, state.returnModalYm);
    }
  });
  document.getElementById('assetReturnForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const assetId = state.returnModalAssetId;
    const targetUser = state.returnModalOwnerKey || state.currentUser;
    const ym = state.returnModalYm;
    if (!assetId || !ym) return;
    const rawStr = (document.getElementById('returnAmountInput')?.value || '').trim();
    if (!rawStr) {
      showToast('수익 또는 손실 금액을 입력해주세요. (보합은 0 입력)');
      document.getElementById('returnAmountInput')?.focus();
      return;
    }
    const absVal = parseCommaNumber(rawStr);
    const signedAmt = absVal === 0 ? 0 : state.returnSign === 'minus' ? -absVal : absVal;

    await withButtonLoading(document.getElementById('returnSubmitBtn'), async () => {
      try {
        const res = await apiCall(
          `/api/assets/${encodeURIComponent(assetId)}/returns/${encodeURIComponent(ym)}`,
          {
            method: 'PUT',
            headers: { 'X-Finlog-User': targetUser },
            body: JSON.stringify({ amount: signedAmt })
          }
        );
        applyServerState(res.state);
        if (typeof window.openAssetReturnModal === 'function') {
          window.openAssetReturnModal(assetId, targetUser, ym);
        }
        showToast(`${formatMonthLabel(ym)} 투자 수익(${formatSignedKRW(signedAmt)}) 저장 완료`);
      } catch (err) {
        showToast(err.message);
      }
    });
  });
}

function bindCategoryAndSettingsEvents() {
  // Add new 분류 form + Style Picker
  document.getElementById('newGroupStyleBtn').addEventListener('click', openNewCategoryStyleModal);

  document.getElementById('addGroupForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const category1 = document.getElementById('newGroupNameInput').value.trim();
    const category2 = document.getElementById('newGroupFirstSubInput').value.trim();
    if (!category1 || !category2) {
      showToast('분류명과 첫 상세분류를 모두 입력해주세요.');
      if (!category1) document.getElementById('newGroupNameInput')?.focus();
      else document.getElementById('newGroupFirstSubInput')?.focus();
      return;
    }
    await withButtonLoading(document.querySelector('#addGroupForm button[type="submit"]'), async () => {
      try {
        const res = await apiCall('/api/categories', {
          method: 'POST',
          body: JSON.stringify({
            category1,
            category2,
            iconKey: state.newGroupIconKey,
            color: state.newGroupColor
          })
        });
        document.getElementById('newGroupNameInput').value = '';
        document.getElementById('newGroupFirstSubInput').value = '';
        applyServerState(res.state);
        showToast(`[${category1} · ${category2}] 추가 완료`);
      } catch (err) {
        showToast(err.message);
      }
    });
  });

  // Category Edit Modal (Name + Icon + Color)
  const categoryEditModal = document.getElementById('categoryEditModal');
  document.getElementById('closeCatEditModalBtn').addEventListener('click', closeCategoryEditModal);
  document.getElementById('cancelCatEditModalBtn').addEventListener('click', closeCategoryEditModal);
  bindModalBackdropClose(categoryEditModal, closeCategoryEditModal);

  document.getElementById('catEditNameInput').addEventListener('input', () => {
    renderCategoryEditPickerUI();
  });

  document.getElementById('catEditCustomColorInput').addEventListener('input', (e) => {
    state.editingColor = e.target.value;
    renderCategoryEditPickerUI();
  });

  document.getElementById('categoryEditForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const mode = document.getElementById('catEditMode').value;
    if (mode === 'new-style') {
      state.newGroupIconKey = state.editingIconKey;
      state.newGroupColor = state.editingColor;
      renderNewGroupPreviewButton();
      closeCategoryEditModal();
      showToast('새 분류 아이콘과 색상이 선택되었습니다.');
      return;
    }

    const oldName = document.getElementById('catEditOldName').value;
    const newName = document.getElementById('catEditNameInput').value.trim();
    if (!newName) {
      showToast('분류 이름을 입력해주세요.');
      return;
    }

    await withButtonLoading(document.querySelector('#categoryEditForm button[type="submit"]'), async () => {
      try {
        const res = await apiCall('/api/categories/group', {
          method: 'PUT',
          body: JSON.stringify({
            oldName,
            newName,
            iconKey: state.editingIconKey,
            color: state.editingColor
          })
        });
        closeCategoryEditModal();
        applyServerState(res.state);
        showToast(`'${newName}' 분류 설정이 저장되었습니다.`);
      } catch (err) {
        showToast(err.message);
      }
    });
  });

  // Category Manager Modal & Unified Settings Modal
  const categoryManageModal = document.getElementById('categoryManageModal');
  const dataModal = document.getElementById('dataModal');

  document.getElementById('openCategoryManagerBtn').addEventListener('click', () => {
    dataModal.classList.add('hidden');
    renderCategoryManager();
    categoryManageModal.classList.remove('hidden');
  });
  const cleanupCategoryManageClose = () => {
    if (state.editingSubCat && typeof window.cancelSubCategoryEdit === 'function') {
      window.cancelSubCategoryEdit();
    }
    state.editingSubCat = null;
    categoryManageModal.classList.add('hidden');
  };
  document.getElementById('closeCategoryManagerBtn').addEventListener('click', cleanupCategoryManageClose);
  bindModalBackdropClose(categoryManageModal, cleanupCategoryManageClose);

  document.getElementById('openDataModalBtn').addEventListener('click', () => {
    const isAllMode = typeof isAllLedgersMode === 'function' && isAllLedgersMode();
    dataModal.querySelectorAll('[data-single-ledger-only="true"]').forEach((el) => {
      el.classList.toggle('hidden', isAllMode);
    });
    const cardMeta = document.getElementById('settingsCardCountMeta');
    if (cardMeta && typeof getCardsList === 'function') {
      cardMeta.textContent = `${getCardsList().length}장`;
    }
    if (!isAllMode) {
      renderMonthlyDeleteList();
    }
    dataModal.classList.remove('hidden');
  });
  document.getElementById('closeDataModalBtn').addEventListener('click', () => {
    dataModal.classList.add('hidden');
  });
  bindModalBackdropClose(dataModal, () => {
    dataModal.classList.add('hidden');
  });

  // Theme Mode Toggle (Header + Settings Modal)
  const headerThemeToggleBtn = document.getElementById('headerThemeToggleBtn');
  if (headerThemeToggleBtn) {
    headerThemeToggleBtn.addEventListener('click', () => {
      toggleColorTheme();
    });
  }
  const toggleThemeFromSettingsBtn = document.getElementById('toggleThemeFromSettingsBtn');
  if (toggleThemeFromSettingsBtn) {
    toggleThemeFromSettingsBtn.addEventListener('click', () => {
      toggleColorTheme();
    });
  }

  // CSV Download
  document.getElementById('exportCsvBtn').addEventListener('click', () => {
    const isAllMode = typeof isAllLedgersMode === 'function' && isAllLedgersMode();
    const assetNameMap = new Map(state.assets.map((a) => [a.id, a.name]));
    const headerRow = [
      '일시',
      ...(isAllMode ? ['가계부'] : []),
      '유형',
      '내용',
      '사용장소',
      '분류',
      '상세분류',
      '결제수단',
      '카드명',
      '저축입금계좌',
      '금액(원)',
      '할부여부',
      '할부회차',
      '할부원금(원)',
      '메모'
    ];
    const rows = [headerRow];
    const combined = [
      ...(state.expenses || []).map((e) => ({ ...e, _csvType: resolveEntryType(e) })),
      ...(state.incomes || []).map((inc) => ({ ...inc, _csvType: 'income' }))
    ].sort((a, b) => (b.datetime || '').localeCompare(a.datetime || ''));

    combined.forEach((e) => {
      const ownerCol = isAllMode
        ? [`"${String(e._ownerLabel || getLedgerLabel(e._ownerKey)).replace(/"/g, '""')}"`]
        : [];
      if (e._csvType === 'income') {
        const incTypeLabel = typeof isLedgerTransfer === 'function' && isLedgerTransfer(e)
          ? `이체(수입 ← ${e.transferFromLedgerName || getLedgerLabel(e.transferFromLedgerId)})`
          : '수입';
        rows.push([
          e.datetime || '',
          ...ownerCol,
          `"${String(incTypeLabel).replace(/"/g, '""')}"`,
          `"${String(e.title || '').replace(/"/g, '""')}"`,
          '',
          `"${String(e.category || '기타수입').replace(/"/g, '""')}"`,
          '',
          '',
          '',
          '',
          e.amount || 0,
          '-',
          '-',
          e.amount || 0,
          `"${String(e.memo || '').replace(/"/g, '""')}"`
        ]);
        return;
      }
      const isTransfer = e._csvType === 'transfer';
      const isPairedOut = typeof isLedgerTransfer === 'function' && isLedgerTransfer(e);
      const isSaving = isSavingTransfer(e);
      const accName = isSaving && e.linkedAssetId ? assetNameMap.get(e.linkedAssetId) || '' : '';
      const pmLabel = isTransfer || isPairedOut
        ? '계좌이체'
        : typeof getPaymentMethodLabel === 'function'
        ? getPaymentMethodLabel(e.paymentMethod || '')
        : '';
      const cardLabel = isTransfer || isPairedOut
        ? ''
        : typeof formatExpenseCardLabel === 'function'
        ? formatExpenseCardLabel(e)
        : e.cardName || '';
      const instMonths = isTransfer || isPairedOut ? 1 : Number(e.installmentMonths || 1);
      const instCurrent = Number(e.installmentCurrent || 1);
      const isInst = instMonths > 1;
      const instTotal = isInst ? Number(e.installmentTotalAmount || e.amount * instMonths) : Number(e.amount || 0);
      const expTypeLabel = isPairedOut
        ? `이체(지출 → ${e.transferToLedgerName || getLedgerLabel(e.transferToLedgerId)})`
        : isTransfer
        ? isSaving
          ? '이체(저축)'
          : '이체'
        : '지출';
      rows.push([
        e.datetime || '',
        ...ownerCol,
        `"${String(expTypeLabel).replace(/"/g, '""')}"`,
        `"${String(e.title || '').replace(/"/g, '""')}"`,
        `"${String(e.place || '').replace(/"/g, '""')}"`,
        `"${String(e.category1 || '').replace(/"/g, '""')}"`,
        `"${String(e.category2 || '').replace(/"/g, '""')}"`,
        `"${String(pmLabel).replace(/"/g, '""')}"`,
        `"${String(cardLabel).replace(/"/g, '""')}"`,
        `"${String(accName).replace(/"/g, '""')}"`,
        e.amount || 0,
        isInst ? `할부(${instMonths}개월)` : '일시불',
        isInst ? `${instCurrent}/${instMonths}` : '-',
        isInst ? instTotal : e.amount || 0,
        `"${String(e.memo || '').replace(/"/g, '""')}"`
      ]);
    });
    const csvContent = '\uFEFF' + rows.map((r) => r.join(',')).join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    const todayStr = new Date().toISOString().slice(0, 10);
    const safeName = getLedgerLabel(state.currentUser).replace(/[\\/:*?"<>|\s]+/g, '_');
    a.download = `finlog_transactions_${safeName}_${todayStr}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('CSV 다운로드 완료');
  });

  // JSON Export
  document.getElementById('exportJsonBtn').addEventListener('click', () => {
    const backup = {
      categories: state.categories,
      categoryMeta: state.categoryMeta,
      budgets: state.budgets,
      assets: state.assets,
      expenses: state.expenses,
      incomes: state.incomes,
      cards: state.cards,
      exportedAt: new Date().toISOString()
    };
    const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `finlog_backup_${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('JSON 백업 완료');
  });

  // JSON Import
  document.getElementById('importJsonInput').addEventListener('change', async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const res = await apiCall('/api/import', {
        method: 'POST',
        body: JSON.stringify(parsed)
      });
      applyServerState(res.state);
      dataModal.classList.add('hidden');
      showToast('데이터 복원 완료');
    } catch (err) {
      showToast('복원 실패: ' + err.message);
    } finally {
      e.target.value = '';
    }
  });

  // Reset Sample / Empty
  document.getElementById('resetSampleBtn').addEventListener('click', async () => {
    const ledgerName = getLedgerLabel(state.currentUser);
    const confirmed = await showConfirmModal({
      title: '샘플 데이터 복원',
      message: `'${ledgerName}' 가계부의 데이터를 샘플 데이터로 복원하시겠습니까?`,
      confirmText: '샘플 복원',
      danger: false
    });
    if (!confirmed) return;
    await withButtonLoading(document.getElementById('resetSampleBtn'), async () => {
      const res = await apiCall('/api/reset', {
        method: 'POST',
        body: JSON.stringify({ mode: 'sample' })
      });
      state.selectedMonth = '2026-10';
      applyServerState(res.state);
      dataModal.classList.add('hidden');
      showToast('샘플 복원 완료');
    });
  });

  document.getElementById('resetEmptyBtn').addEventListener('click', async () => {
    const ledgerName = getLedgerLabel(state.currentUser);
    const confirmed = await showConfirmModal({
      title: '모든 데이터 초기화',
      message: `'${ledgerName}' 가계부의 모든 거래(지출·수입·이체)·목표 및 계좌 데이터를 비우시겠습니까?\n삭제된 데이터는 복구할 수 없습니다.`,
      confirmText: '전체 초기화'
    });
    if (!confirmed) return;
    await withButtonLoading(document.getElementById('resetEmptyBtn'), async () => {
      const res = await apiCall('/api/reset', {
        method: 'POST',
        body: JSON.stringify({ mode: 'empty' })
      });
      applyServerState(res.state);
      dataModal.classList.add('hidden');
      showToast('초기화 완료');
    });
  });
}

function bindInboxEvents() {
  const openBannerBtn = document.getElementById('openInboxFromBannerBtn');
  if (openBannerBtn) {
    openBannerBtn.addEventListener('click', openInboxView);
  }

  const toggleUploadBtn = document.getElementById('toggleInboxUploadBtn');
  if (toggleUploadBtn) {
    toggleUploadBtn.addEventListener('click', () => {
      const panel = document.getElementById('inboxUploadPanel');
      if (!panel) return;
      const willOpen = panel.classList.contains('hidden');
      panel.classList.toggle('hidden');
      if (willOpen) {
        state.inboxUploadSender = state.currentUser === 'woodam' ? 'woodam' : 'heehwan';
        if (typeof syncInboxUploadSourceUI === 'function') syncInboxUploadSourceUI();
      }
    });
  }

  document.getElementById('inboxUploadSourceSwitcher')?.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-upload-sender]');
    if (!btn) return;
    state.inboxUploadSender = btn.dataset.uploadSender === 'woodam' ? 'woodam' : 'heehwan';
    if (typeof syncInboxUploadSourceUI === 'function') syncInboxUploadSourceUI();
  });

  const openGmailBtn = document.getElementById('openGmailSyncModalBtn');
  if (openGmailBtn) {
    openGmailBtn.addEventListener('click', openGmailSyncModal);
  }

  // Dropzone & File Input
  const dropzone = document.getElementById('inboxDropzone');
  const fileInput = document.getElementById('inboxFileInput');
  if (dropzone && fileInput) {
    dropzone.addEventListener('click', (e) => {
      if (e.target === fileInput) return;
      fileInput.click();
    });
    dropzone.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        fileInput.click();
      }
    });
    dropzone.addEventListener('dragover', (e) => {
      e.preventDefault();
      dropzone.classList.add('is-dragover');
    });
    dropzone.addEventListener('dragenter', (e) => {
      e.preventDefault();
      dropzone.classList.add('is-dragover');
    });
    dropzone.addEventListener('dragleave', (e) => {
      if (!dropzone.contains(e.relatedTarget)) {
        dropzone.classList.remove('is-dragover');
      }
    });
    dropzone.addEventListener('drop', (e) => {
      e.preventDefault();
      dropzone.classList.remove('is-dragover');
      const file = e.dataTransfer?.files?.[0];
      if (file) handleInboxFileUpload(file);
    });
    fileInput.addEventListener('change', (e) => {
      const file = e.target.files?.[0];
      if (file) handleInboxFileUpload(file);
    });
  }

  const customPwdCheck = document.getElementById('inboxCustomPasswordCheck');
  if (customPwdCheck) {
    customPwdCheck.addEventListener('change', () => {
      const wrap = document.getElementById('inboxPasswordWrap');
      const pwdInput = document.getElementById('inboxPasswordInput');
      if (wrap) wrap.classList.toggle('hidden', !customPwdCheck.checked);
      if (customPwdCheck.checked && pwdInput) {
        pwdInput.focus();
      }
    });
  }

  // Status Tabs
  const statusTabs = document.getElementById('inboxStatusTabs');
  if (statusTabs) {
    statusTabs.addEventListener('click', (e) => {
      const btn = e.target.closest('.inbox-status-tab');
      if (!btn || !btn.dataset.status) return;
      if (state.inboxStatusTab === btn.dataset.status) return;
      state.inboxStatusTab = btn.dataset.status;
      state.inboxSelectedIds = [];
      renderInboxView();
    });
  }

  const purgeBtn = document.getElementById('inboxPurgeBtn');
  if (purgeBtn) {
    purgeBtn.addEventListener('click', handleInboxPurge);
  }

  // Filters & Search
  const filterMonth = document.getElementById('inboxFilterMonth');
  if (filterMonth) {
    filterMonth.addEventListener('change', () => {
      state.inboxFilterMonth = filterMonth.value || 'ALL';
      state.inboxSelectedIds = [];
      renderInboxView();
    });
  }
  const filterSender = document.getElementById('inboxFilterSender');
  if (filterSender) {
    filterSender.addEventListener('change', () => {
      state.inboxFilterSender = filterSender.value || 'ALL';
      state.inboxSelectedIds = [];
      renderInboxView();
    });
  }
  const filterType = document.getElementById('inboxFilterType');
  if (filterType) {
    filterType.addEventListener('change', () => {
      state.inboxFilterType = filterType.value || 'ALL';
      state.inboxSelectedIds = [];
      renderInboxView();
    });
  }
  const filterLedger = document.getElementById('inboxFilterLedger');
  if (filterLedger) {
    filterLedger.addEventListener('change', () => {
      state.inboxFilterLedger = filterLedger.value || 'ALL';
      state.inboxSelectedIds = [];
      renderInboxView();
    });
  }
  const searchInput = document.getElementById('inboxSearchInput');
  if (searchInput) {
    let inboxSearchRaf = 0;
    searchInput.addEventListener('input', () => {
      state.inboxSearchQuery = searchInput.value || '';
      state.inboxSelectedIds = [];
      if (inboxSearchRaf) cancelAnimationFrame(inboxSearchRaf);
      inboxSearchRaf = requestAnimationFrame(() => {
        inboxSearchRaf = 0;
        renderInboxView();
      });
    });
  }

  // Bulk Select & Actions
  const handleSelectAllToggle = (checked) => {
    const filtered = getFilteredInboxItems();
    const targetStatus = state.inboxStatusTab === 'excluded' ? 'excluded' : 'pending';
    const selectableIds = filtered
      .filter((it) => it.status === targetStatus)
      .map((it) => it.id);

    state.inboxSelectedIds = checked ? selectableIds : [];
    const selectedSet = new Set(state.inboxSelectedIds);

    document.querySelectorAll('#inboxItemsList .inbox-item-check').forEach((chk) => {
      const isChk = selectedSet.has(chk.dataset.id);
      chk.checked = isChk;
      chk.closest('.inbox-excel-row')?.classList.toggle('is-selected', isChk);
    });
    syncInboxBulkBar(filtered);
  };

  const selectAllCheck = document.getElementById('inboxSelectAllCheck');
  if (selectAllCheck) {
    selectAllCheck.addEventListener('change', () => {
      handleSelectAllToggle(selectAllCheck.checked);
    });
  }

  const bulkSenderSel = document.getElementById('inboxBulkSenderSelect');
  if (bulkSenderSel) {
    bulkSenderSel.addEventListener('change', () => {
      if (bulkSenderSel.value) {
        handleInboxBulkAssignSender(bulkSenderSel.value);
      }
    });
  }
  const bulkLedgerSel = document.getElementById('inboxBulkLedgerSelect');
  if (bulkLedgerSel) {
    bulkLedgerSel.addEventListener('change', () => {
      if (bulkLedgerSel.value) {
        handleInboxBulkAssignLedger(bulkLedgerSel.value);
      }
    });
  }
  document.getElementById('inboxBulkExcludeBtn')?.addEventListener('click', handleInboxBulkExclude);
  document.getElementById('inboxBulkConfirmBtn')?.addEventListener('click', handleInboxBulkConfirm);
  document.getElementById('inboxBulkRestoreBtn')?.addEventListener('click', handleInboxBulkRestore);

  // Delegated Spreadsheet Table Events
  const itemsList = document.getElementById('inboxItemsList');
  if (itemsList) {
    itemsList.addEventListener('change', (e) => {
      const tableSelectAll = e.target.closest('.inbox-table-select-all');
      if (tableSelectAll) {
        handleSelectAllToggle(tableSelectAll.checked);
        return;
      }

      const chk = e.target.closest('.inbox-item-check');
      if (chk) {
        const id = chk.dataset.id;
        const nextSet = new Set(state.inboxSelectedIds || []);
        if (chk.checked) nextSet.add(id);
        else nextSet.delete(id);
        state.inboxSelectedIds = Array.from(nextSet);
        chk.closest('.inbox-excel-row')?.classList.toggle('is-selected', chk.checked);
        syncInboxBulkBar(getFilteredInboxItems());
      }
    });

    itemsList.addEventListener('click', (e) => {
      const titleBtn = e.target.closest('.inbox-excel-title-btn');
      if (titleBtn && titleBtn.dataset.id) {
        openInboxExpenseEditModal(titleBtn.dataset.id);
        return;
      }

      const btn = e.target.closest('.inbox-action-btn');
      if (!btn) return;
      const id = btn.dataset.id;
      const action = btn.dataset.action;
      if (!id || !action) return;

      if (action === 'detail') {
        openInboxExpenseEditModal(id);
      } else if (action === 'exclude') {
        window.excludeInboxItem(id);
      } else if (action === 'confirm') {
        window.confirmInboxItem(id, btn);
      } else if (action === 'unconfirm') {
        window.unconfirmInboxItem(id, false);
      } else if (action === 'restore') {
        window.restoreInboxItem(id, false);
      }
    });

    itemsList.addEventListener('dblclick', (e) => {
      if (e.target.closest('input, button, a, label, select')) return;
      const row = e.target.closest('.inbox-excel-row[data-item-id]');
      if (row && row.dataset.itemId) {
        openInboxExpenseEditModal(row.dataset.itemId);
      }
    });
  }

  // Gmail Sync Modal Events (#gmailSyncModal)
  const gmailModal = document.getElementById('gmailSyncModal');
  document.getElementById('closeGmailSyncModalBtn')?.addEventListener('click', closeGmailSyncModal);
  if (gmailModal) {
    bindModalBackdropClose(gmailModal, closeGmailSyncModal);
  }
  document.getElementById('toggleGmailTokenBtn')?.addEventListener('click', () => {
    state.inboxTokenRevealed = !state.inboxTokenRevealed;
    renderGmailSyncModal();
  });
  document.getElementById('regenerateGmailTokenBtn')?.addEventListener('click', handleRegenerateGmailToken);
  document.getElementById('copyAppsScriptBtn')?.addEventListener('click', copyAppsScriptToClipboard);
  document.getElementById('saveGmailSenderMapBtn')?.addEventListener('click', () => {
    if (typeof handleSaveGmailSenderMap === 'function') handleSaveGmailSenderMap();
  });
  document.getElementById('refreshSyncLogsBtn')?.addEventListener('click', async () => {
    const btn = document.getElementById('refreshSyncLogsBtn');
    await withButtonLoading(
      btn,
      async () => {
        try {
          await loadInboxState();
          renderGmailSyncModal();
          showToast('동기화 상태를 새로고침했습니다.');
        } catch (err) {
          showToast(err.message);
        }
      },
      '조회 중...'
    );
  });
}

function bindGlobalModalEvents() {
  const categoryEditModal = document.getElementById('categoryEditModal');
  const categoryManageModal = document.getElementById('categoryManageModal');
  const dataModal = document.getElementById('dataModal');

  // Custom Confirm Modal Events
  const confirmModalEl = document.getElementById('finlogConfirmModal');
  const confirmCancelBtn = document.getElementById('confirmModalCancelBtn');
  const confirmOkBtn = document.getElementById('confirmModalOkBtn');
  if (confirmCancelBtn) {
    confirmCancelBtn.addEventListener('click', () => closeConfirmModal(false));
  }
  if (confirmOkBtn) {
    confirmOkBtn.addEventListener('click', () => closeConfirmModal(true));
  }
  if (confirmModalEl) {
    bindModalBackdropClose(confirmModalEl, () => closeConfirmModal(false));
  }

  // Global shortcut N (new transaction) + ESC key priority stack matching CSS 6-layer z-index
  document.addEventListener('keydown', (e) => {
    // Shortcut N: Open quick new transaction modal when idle
    if (
      (e.key === 'n' || e.key === 'N') &&
      !e.ctrlKey &&
      !e.metaKey &&
      !e.altKey &&
      !e.isComposing
    ) {
      const target = e.target;
      const tag = (target?.tagName || '').toUpperCase();
      const isEditable =
        tag === 'INPUT' ||
        tag === 'TEXTAREA' ||
        tag === 'SELECT' ||
        Boolean(target?.isContentEditable);
      const gateEl = document.getElementById('landingGate');
      const isGateVisible = gateEl && !gateEl.classList.contains('hidden');
      const hasOpenModal = Boolean(document.querySelector('.modal-backdrop:not(.hidden)'));
      const isInbox = document.body.classList.contains('is-inbox-view');
      if (!isEditable && !isGateVisible && !hasOpenModal && !isInbox) {
        if (document.body.classList.contains('is-home-view')) {
          e.preventDefault();
          if (typeof openNewExpenseModal === 'function') {
            openNewExpenseModal({
              context: 'home',
              month: typeof getHomeMonth === 'function' ? getHomeMonth() : ''
            });
          }
          return;
        }
        const appShellEl = document.getElementById('appShell');
        if (appShellEl && !appShellEl.classList.contains('hidden')) {
          e.preventDefault();
          if (typeof openNewExpenseModal === 'function') {
            openNewExpenseModal({ context: 'ledger' });
          }
          return;
        }
      }
    }

    if (e.key !== 'Escape') return;

    // z-1500: Custom Confirm Modal
    if (confirmModalEl && !confirmModalEl.classList.contains('hidden')) {
      closeConfirmModal(false);
      return;
    }

    // z-1350: Custom Date/Month Picker Portal (above modals)
    const dpPortalEl = document.getElementById('finlogDatePickerPortal');
    if (dpPortalEl && !dpPortalEl.classList.contains('hidden')) {
      if (typeof closeCustomDatePicker === 'function') closeCustomDatePicker();
      return;
    }

    // Popovers / Dropdowns (z-950 ~ z-970)
    const hasOpenSelect = CUSTOM_SELECT_IDS.some((id) => {
      const menuEl = document.getElementById(`finlogMenu-${id}`);
      return menuEl && !menuEl.classList.contains('hidden');
    });
    if (hasOpenSelect) {
      closeAllCustomSelects();
      return;
    }

    const suggestMenuEl = document.getElementById('expTitleSuggestMenu');
    if (suggestMenuEl && !suggestMenuEl.classList.contains('hidden')) {
      hideExpTitleSuggestions();
      return;
    }

    const dtPop = document.getElementById('dtPickerPopover');
    if (dtPop && !dtPop.classList.contains('hidden')) {
      closeDtPopover();
      return;
    }

    const userPop = document.getElementById('headerUserPopover');
    if (userPop && !userPop.classList.contains('hidden')) {
      closeHeaderUserPopover();
      return;
    }

    const monthPop = document.getElementById('monthPickerPopover');
    if (monthPop && !monthPop.classList.contains('hidden')) {
      closeMonthPopover();
      return;
    }

    // z-1120: Nested edit modals (higher than #categoryManageModal inline subcat edit)
    if (categoryEditModal && !categoryEditModal.classList.contains('hidden')) {
      closeCategoryEditModal();
      return;
    }

    const ledgerEditModalEl = document.getElementById('ledgerEditModal');
    if (ledgerEditModalEl && !ledgerEditModalEl.classList.contains('hidden')) {
      closeLedgerEditModal();
      return;
    }

    // Inline Subcategory Edit inside Category Manager (z-1080)
    if (state.editingSubCat) {
      window.cancelSubCategoryEdit();
      return;
    }

    // z-1080: Nested management modals
    const cardManageModalEl = document.getElementById('cardManageModal');
    if (cardManageModalEl && !cardManageModalEl.classList.contains('hidden')) {
      if (typeof closeCardManageModal === 'function') closeCardManageModal();
      return;
    }

    if (categoryManageModal && !categoryManageModal.classList.contains('hidden')) {
      if (state.editingSubCat && typeof window.cancelSubCategoryEdit === 'function') {
        window.cancelSubCategoryEdit();
      }
      state.editingSubCat = null;
      categoryManageModal.classList.add('hidden');
      return;
    }

    // z-1000: Base modals
    const assetReturnModalEl = document.getElementById('assetReturnModal');
    if (assetReturnModalEl && !assetReturnModalEl.classList.contains('hidden')) {
      if (typeof window.closeAssetReturnModal === 'function') window.closeAssetReturnModal();
      return;
    }

    const assetBackfillModalEl = document.getElementById('assetBackfillModal');
    if (assetBackfillModalEl && !assetBackfillModalEl.classList.contains('hidden')) {
      if (typeof window.closeAssetBackfillModal === 'function') window.closeAssetBackfillModal();
      return;
    }

    const assetModalEl = document.getElementById('assetModal');
    if (assetModalEl && !assetModalEl.classList.contains('hidden')) {
      if (typeof window.closeAssetModal === 'function') window.closeAssetModal();
      return;
    }

    const gmailSyncModalEl = document.getElementById('gmailSyncModal');
    if (gmailSyncModalEl && !gmailSyncModalEl.classList.contains('hidden')) {
      closeGmailSyncModal();
      return;
    }

    const ledgerManageModalEl = document.getElementById('ledgerManageModal');
    if (ledgerManageModalEl && !ledgerManageModalEl.classList.contains('hidden')) {
      closeLedgerManageModal();
      return;
    }

    const budgetModalEl = document.getElementById('budgetModal');
    if (budgetModalEl && !budgetModalEl.classList.contains('hidden')) {
      closeBudgetModal();
      return;
    }

    const expModal = document.getElementById('expenseModal');
    if (expModal && !expModal.classList.contains('hidden')) {
      closeExpenseModal();
      return;
    }

    if (dataModal && !dataModal.classList.contains('hidden')) {
      dataModal.classList.add('hidden');
      return;
    }
  });
}
