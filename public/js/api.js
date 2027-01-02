const state = {
  currentUser: 'heehwan', // default or custom ledger id
  ledgers: [],
  cards: [],
  categories: {},
  categoryMeta: {},
  budgets: {},
  rawAssets: [],
  rawExpenses: [],
  rawIncomes: [],
  allProfiles: {},
  assets: [],
  expenses: [],
  expensesByMonth: {},
  incomes: [],
  incomesByMonth: {},
  profileCounts: {},
  filterPaymentMethod: 'ALL',
  filterTxType: 'ALL', // 'ALL' | 'expense' | 'income'
  expPaymentMethod: 'card',
  expLegacyRawPm: '',
  expTxType: 'expense', // 'expense' | 'income' | 'ledger-transfer' | 'transfer' (legacy inbox)
  expTransferSub: 'saving', // 'saving' | 'normal' (legacy inbox compatibility)
  editingTransferId: '',
  expModalContext: 'ledger', // 'ledger' | 'home'
  editingTxType: '', // '' | 'expense' | 'income' | 'ledger-transfer' | 'transfer'
  editingIncomeOrigTime: '09:00',
  transferCategories: [],
  expDeletedCardSnapshotName: '',
  expClearCardSnapshot: false,
  expTitleSuggestIndex: -1,
  expTitleSuggestions: [],
  editingSubCat: null, // { category1, oldSubName, draftValue } | null
  selectedMonth: '2026-10',
  analyticsScope: 'all', // 'all' | 'consume'
  expCompareMode: 'mom', // 'mom' | 'target'
  reportPeriodMode: 'mom', // 'mom' | 'qoq' | 'hoh' | 'yoy'
  compSortMode: 'curr', // 'curr' | 'diff'
  selectedAccountFilter: 'ALL', // 'ALL' | asset.id | 'UNLINKED'
  pickerYear: 2026,
  dtCalYear: 2026,
  dtCalMonth: 10,
  dtSelectedDate: '2026-10-20',
  dtSelectedHour: '14',
  dtSelectedMinute: '30',
  // New category style draft
  newGroupIconKey: 'pet',
  newGroupColor: '#7c3aed',
  // Category edit modal state
  editingIconKey: 'utensils',
  editingColor: '#ea580c',
  // Ledger create/edit modal state
  ledgerEditMode: 'create',
  ledgerEditId: '',
  ledgerEditType: 'purpose',
  ledgerEditIconKey: 'sparkles',
  ledgerEditColor: '#7c3aed',
  ledgerEditManualIcon: false,
  ledgerEditManualColor: false,
  ledgerEditFromLanding: false,
  // Home Dashboard state
  homeMonth: '',
  homeScope: 'default', // 'default' | 'all'
  homeCardTypeFilter: 'ALL', // 'ALL' | 'credit' | 'check'
  homeCardExpanded: false,
  homeRecentExpanded: false,
  homeDataLoaded: false,
  homeDataError: '',
  // Banksalad Inbox state
  inboxPendingCount: 0,
  inboxData: null,
  inboxStatusTab: 'pending',
  inboxFilterMonth: 'ALL',
  inboxFilterSender: 'ALL',
  inboxFilterType: 'ALL',
  inboxFilterLedger: 'ALL',
  inboxUploadSender: 'heehwan',
  inboxSearchQuery: '',
  inboxSelectedIds: [],
  inboxTokenRevealed: false,
  editingInboxItemId: '',
  // Card manage modal state
  cardFormOpen: false,
  editingCardId: '',
  cardEditColor: '#2563eb',
  cardManageTypeFilter: 'ALL', // 'ALL' | 'credit' | 'check'
  // Assets tab & modals state
  assetChartMode: 'growth', // 'growth' | 'returns'
  returnModalAssetId: '',
  returnModalOwnerKey: '',
  returnModalYm: '',
  returnSign: 'plus', // 'plus' | 'minus'
  backfillModalAssetId: '',
  backfillModalOwnerKey: '',
  backfillMode: 'monthly', // 'monthly' | 'single'
  assetIsInvestmentManual: false
};

let cat1PieChartInstance = null;
let focusedCat2PieChartInstance = null;
let accountSharePieChartInstance = null;
let assetGrowthChartInstance = null;


function getMaxNavigableYearMonth() {
  let maxYm = getCurrentYearMonth();
  Object.keys(state.expensesByMonth || {}).forEach((ym) => {
    if (ym > maxYm) {
      maxYm = ym;
    }
  });
  Object.keys(state.incomesByMonth || {}).forEach((ym) => {
    if (ym > maxYm) {
      maxYm = ym;
    }
  });
  return maxYm;
}

// API helper (automatically sends active user & viewer headers)
async function apiCall(url, options = {}) {
  const viewerUser = state.currentUser || 'heehwan';
  const providedHeaders = options.headers || {};
  const hasExplicitUserHeader = Object.keys(providedHeaders).some(
    (k) => k.toLowerCase() === 'x-finlog-user'
  );
  let targetUser = viewerUser;
  if (
    !hasExplicitUserHeader &&
    typeof isAllLedgersMode === 'function' &&
    isAllLedgersMode(viewerUser) &&
    /^\/api\/(categories|cards|ledgers|inbox|transfers)(\/|\?|$)/.test(String(url || ''))
  ) {
    targetUser =
      (typeof getLedgersList === 'function' && getLedgersList()[0]?.id) || 'heehwan';
  }
  const mergedHeaders = {
    'Content-Type': 'application/json',
    'X-Finlog-User': targetUser,
    'X-Finlog-Viewer': viewerUser,
    ...providedHeaders
  };
  let res;
  try {
    res = await fetch(url, {
      ...options,
      headers: mergedHeaders
    });
  } catch {
    throw new Error('네트워크 연결을 확인해주세요.');
  }
  const text = await res.text();
  let data = {};
  try {
    data = text ? JSON.parse(text) : {};
  } catch {
    data = { error: text || '요청 처리 중 오류가 발생했습니다.' };
  }
  if (!res.ok) {
    throw new Error(data.error || '요청 처리 중 오류가 발생했습니다.');
  }
  return data;
}


function recomputeActiveProfileData() {
  const byMonth = {};
  const incByMonth = {};

  if (typeof isAllLedgersMode === 'function' && isAllLedgersMode()) {
    const ledgers = getLedgersList();
    const mergedAssets = [];
    const mergedExpenses = [];
    const mergedIncomes = [];
    const mergedBudgets = {};

    ledgers.forEach((ledger) => {
      const prof = state.allProfiles?.[ledger.id] || {};
      const ownerLabel = ledger.name || getLedgerLabel(ledger.id);
      const ownerColor = ledger.color || '#4f46e5';

      (Array.isArray(prof.assets) ? prof.assets : []).forEach((a) => {
        mergedAssets.push({
          ...a,
          rawName: a.name,
          _ownerKey: ledger.id,
          _ownerLabel: ownerLabel,
          _ownerColor: ownerColor
        });
      });

      (Array.isArray(prof.expenses) ? prof.expenses : []).forEach((e) => {
        const item = {
          ...e,
          entryType: resolveEntryType(e),
          _ownerKey: ledger.id,
          _ownerLabel: ownerLabel,
          _ownerColor: ownerColor
        };
        mergedExpenses.push(item);
        const ym = (item.datetime || '').slice(0, 7);
        if (ym) {
          if (!byMonth[ym]) byMonth[ym] = [];
          byMonth[ym].push(item);
        }
      });

      (Array.isArray(prof.incomes) ? prof.incomes : []).forEach((inc) => {
        const item = {
          ...inc,
          _ownerKey: ledger.id,
          _ownerLabel: ownerLabel,
          _ownerColor: ownerColor
        };
        mergedIncomes.push(item);
        const ym = String(item.datetime || '').slice(0, 7);
        if (ym) {
          if (!incByMonth[ym]) incByMonth[ym] = [];
          incByMonth[ym].push(item);
        }
      });

      const profBudgets = prof.budgets && typeof prof.budgets === 'object' ? prof.budgets : {};
      Object.entries(profBudgets).forEach(([cat1, rawVal]) => {
        const amt = Math.round(Number(rawVal) || 0);
        if (amt > 0) {
          mergedBudgets[cat1] = (mergedBudgets[cat1] || 0) + amt;
        }
      });
    });

    state.assets = mergedAssets;
    state.expenses = mergedExpenses;
    state.expensesByMonth = byMonth;
    state.incomes = mergedIncomes;
    state.incomesByMonth = incByMonth;
    state.budgets = mergedBudgets;
    return;
  }

  const activeLedger = typeof getLedgerById === 'function' ? getLedgerById(state.currentUser) : null;
  const ownerLabel = getLedgerLabel(state.currentUser);
  const ownerColor = activeLedger?.color || '#4f46e5';
  state.assets = (state.rawAssets || []).map((a) => ({
    ...a,
    rawName: a.name,
    _ownerKey: state.currentUser,
    _ownerLabel: ownerLabel,
    _ownerColor: ownerColor
  }));
  state.expenses = (state.rawExpenses || []).map((e) => {
    const item = {
      ...e,
      entryType: resolveEntryType(e),
      _ownerKey: state.currentUser,
      _ownerLabel: ownerLabel,
      _ownerColor: ownerColor
    };
    const ym = (item.datetime || '').slice(0, 7);
    if (ym) {
      if (!byMonth[ym]) byMonth[ym] = [];
      byMonth[ym].push(item);
    }
    return item;
  });
  state.expensesByMonth = byMonth;
  state.incomes = (state.rawIncomes || []).map((inc) => {
    const item = {
      ...inc,
      _ownerKey: state.currentUser,
      _ownerLabel: ownerLabel,
      _ownerColor: ownerColor
    };
    const ym = String(item.datetime || '').slice(0, 7);
    if (ym) {
      if (!incByMonth[ym]) incByMonth[ym] = [];
      incByMonth[ym].push(item);
    }
    return item;
  });
  state.incomesByMonth = incByMonth;
}

function applyServerState(db, { preserveCurrentUser = false } = {}) {
  state.ledgers = Array.isArray(db.ledgers) && db.ledgers.length ? db.ledgers : DEFAULT_LEDGERS_FALLBACK;
  state.cards = Array.isArray(db.cards) ? db.cards : [];
  if (Array.isArray(db.transferCategories) && db.transferCategories.length > 0) {
    state.transferCategories = db.transferCategories;
  } else if (!Array.isArray(state.transferCategories) || state.transferCategories.length === 0) {
    state.transferCategories = [...TRANSFER_CATEGORIES_FALLBACK];
  }
  if (!preserveCurrentUser && db.user) {
    state.currentUser = db.user === ALL_LEDGERS_KEY ? ALL_LEDGERS_KEY : db.user;
  }
  if (typeof readAuthSession === 'function' && typeof saveAuthSession === 'function') {
    const activeSession = readAuthSession();
    if (activeSession && activeSession.user !== state.currentUser) {
      saveAuthSession(activeSession.step || 'app', state.currentUser);
    }
  }
  state.categories = db.categories || {};
  state.categoryMeta = db.categoryMeta || {};
  state.allProfiles = db.allProfiles || {};
  if (typeof isAllLedgersMode === 'function' && isAllLedgersMode()) {
    state.budgets = {};
    state.rawAssets = [];
    state.rawExpenses = [];
    state.rawIncomes = [];
  } else {
    const activeProfile = db.allProfiles?.[state.currentUser];
    state.budgets = activeProfile?.budgets || db.budgets || {};
    state.rawAssets = activeProfile?.assets || db.assets || [];
    state.rawExpenses = activeProfile?.expenses || db.expenses || [];
    state.rawIncomes = activeProfile?.incomes || db.incomes || [];
  }
  if (db.profileCounts) {
    state.profileCounts = db.profileCounts;
  }
  if (typeof db.inboxPendingCount === 'number') {
    state.inboxPendingCount = db.inboxPendingCount;
  }
  state.homeDataLoaded = true;
  state.homeDataError = '';
  recomputeActiveProfileData();
  syncHeaderUserBadge();
  renderUserSelectionCounts();
  if (typeof renderLedgerManageModalIfOpen === 'function') {
    renderLedgerManageModalIfOpen();
  }
  if (typeof renderCardManageModalIfOpen === 'function') {
    renderCardManageModalIfOpen();
  }
  if (typeof syncExpenseModalLedgerBadge === 'function') {
    syncExpenseModalLedgerBadge();
  }
  renderNewGroupPreviewButton();
  populateCategorySelects();
  populateLinkedAssetSelect();
  if (typeof populateExpCardSelect === 'function') {
    const formEl = document.getElementById('expenseForm');
    const expModal = document.getElementById('expenseModal');
    if (expModal && !expModal.classList.contains('hidden')) {
      populateExpCardSelect(
        document.getElementById('expCardId')?.value || '',
        formEl?.dataset?.ownerKey || state.currentUser,
        state.expDeletedCardSnapshotName || ''
      );
    } else {
      populateExpCardSelect();
    }
  }
  if (typeof populateFilterPaymentMethodSelect === 'function') {
    populateFilterPaymentMethodSelect();
  }
  renderAll();
  if (typeof syncInboxBadges === 'function') {
    syncInboxBadges();
  }
  if (typeof renderInboxView === 'function' && document.body.classList.contains('is-inbox-view')) {
    renderInboxView();
  }
}

