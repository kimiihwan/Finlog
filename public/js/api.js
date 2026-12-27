const state = {
  currentUser: 'heehwan', // default or custom ledger id
  ledgers: [],
  categories: {},
  categoryMeta: {},
  budgets: {},
  rawAssets: [],
  rawExpenses: [],
  allProfiles: {},
  assets: [],
  expenses: [],
  expensesByMonth: {},
  profileCounts: {},
  expTitleSuggestIndex: -1,
  expTitleSuggestions: [],
  expenseSortMode: 'date-group', // 'date-group' | 'latest' | 'amount-desc'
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
  homeDataLoaded: false,
  homeDataError: '',
  // Banksalad Inbox state
  inboxPendingCount: 0,
  inboxData: null,
  inboxStatusTab: 'pending',
  inboxFilterMonth: 'ALL',
  inboxFilterType: 'ALL',
  inboxFilterLedger: 'ALL',
  inboxSearchQuery: '',
  inboxSelectedIds: [],
  inboxTokenRevealed: false,
  editingInboxItemId: ''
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
  return maxYm;
}

// API helper (automatically sends active user & viewer headers)
async function apiCall(url, options = {}) {
  const viewerUser = state.currentUser || 'heehwan';
  const mergedHeaders = {
    'Content-Type': 'application/json',
    'X-Finlog-User': viewerUser,
    'X-Finlog-Viewer': viewerUser,
    ...(options.headers || {})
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
  const ownerLabel = getLedgerLabel(state.currentUser);
  state.assets = (state.rawAssets || []).map((a) => ({
    ...a,
    rawName: a.name,
    _ownerKey: state.currentUser,
    _ownerLabel: ownerLabel
  }));
  const byMonth = {};
  state.expenses = (state.rawExpenses || []).map((e) => {
    const item = {
      ...e,
      _ownerKey: state.currentUser,
      _ownerLabel: ownerLabel
    };
    const ym = (item.datetime || '').slice(0, 7);
    if (ym) {
      if (!byMonth[ym]) byMonth[ym] = [];
      byMonth[ym].push(item);
    }
    return item;
  });
  state.expensesByMonth = byMonth;
}

function applyServerState(db) {
  state.ledgers = Array.isArray(db.ledgers) && db.ledgers.length ? db.ledgers : DEFAULT_LEDGERS_FALLBACK;
  if (db.user) {
    state.currentUser = db.user;
  }
  if (typeof readAuthSession === 'function' && typeof saveAuthSession === 'function') {
    const activeSession = readAuthSession();
    if (activeSession && activeSession.user !== state.currentUser) {
      saveAuthSession(activeSession.step || 'app', state.currentUser);
    }
  }
  state.categories = db.categories || {};
  state.categoryMeta = db.categoryMeta || {};
  const activeProfile = db.allProfiles?.[state.currentUser];
  state.budgets = activeProfile?.budgets || db.budgets || {};
  state.rawAssets = activeProfile?.assets || db.assets || [];
  state.rawExpenses = activeProfile?.expenses || db.expenses || [];
  state.allProfiles = db.allProfiles || {};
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
  if (typeof syncExpenseModalLedgerBadge === 'function') {
    syncExpenseModalLedgerBadge();
  }
  renderNewGroupPreviewButton();
  populateCategorySelects();
  populateLinkedAssetSelect();
  renderAll();
  if (typeof syncInboxBadges === 'function') {
    syncInboxBadges();
  }
  if (typeof renderInboxView === 'function' && document.body.classList.contains('is-inbox-view')) {
    renderInboxView();
  }
}

