const CHART_COLORS = [
  '#4f46e5', // Indigo
  '#059669', // Emerald
  '#f59e0b', // Amber
  '#ec4899', // Pink
  '#0ea5e9', // Sky
  '#8b5cf6', // Violet
  '#ef4444', // Red
  '#14b8a6', // Teal
  '#64748b', // Slate
  '#84cc16'  // Lime
];

const WEEKDAYS_KO = ['일', '월', '화', '수', '목', '금', '토'];

// Bespoke Finlog SVG Icons per Category & Action
const ACTION_SVGS = {
  edit: `<svg class="svg-icon xs" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>`,
  del: `<svg class="svg-icon xs" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>`,
  bank: `<svg class="svg-icon xs" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M3 21h18M3 10h18M5 6l7-3 7 3M4 10v11M20 10v11M8 14v3M12 14v3M16 14v3"/></svg>`,
  pin: `<svg class="svg-icon xs" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>`,
  share: `<svg class="svg-icon xs" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>`,
  allGrid: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></svg>`,
  check: `<svg class="svg-icon xs" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>`,
  card: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="5" width="20" height="14" rx="2.5"/><line x1="2" y1="10" x2="22" y2="10"/><line x1="6" y1="15" x2="10" y2="15"/></svg>`
};

// Curated 24 Household Ledger SVG Icons
const FINLOG_ICON_LIBRARY = [
  {
    key: 'utensils',
    label: '식사/외식',
    svg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2"/><path d="M7 2v20"/><path d="M21 15V2v0a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3Zm0 0v7"/></svg>`
  },
  {
    key: 'coffee',
    label: '카페/디저트',
    svg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M17 8h1a4 4 0 1 1 0 8h-1"/><path d="M3 8h14v9a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4Z"/><line x1="6" y1="2" x2="6" y2="4"/><line x1="10" y1="2" x2="10" y2="4"/><line x1="14" y1="2" x2="14" y2="4"/></svg>`
  },
  {
    key: 'cart',
    label: '장보기/마트',
    svg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><circle cx="8" cy="21" r="1.5"/><circle cx="19" cy="21" r="1.5"/><path d="M2.05 2.05h2l2.66 12.42a2 2 0 0 0 2 1.58h9.78a2 2 0 0 0 1.95-1.57l1.65-7.43H5.12"/></svg>`
  },
  {
    key: 'bag',
    label: '쇼핑/패션',
    svg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z"/><path d="M3 6h18"/><path d="M16 10a4 4 0 0 1-8 0"/></svg>`
  },
  {
    key: 'car',
    label: '자동차/주유',
    svg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9L18 10l-2-4H8L6 10l-2.5 1.1C2.7 11.3 2 12.1 2 13v3c0 .6.4 1 1 1h2"/><circle cx="7" cy="17" r="2"/><path d="M9 17h6"/><circle cx="17" cy="17" r="2"/></svg>`
  },
  {
    key: 'bus',
    label: '대중교통',
    svg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="3" width="16" height="15" rx="3"/><path d="M4 11h16"/><path d="M8 15h.01"/><path d="M16 15h.01"/><path d="M6 18v3"/><path d="M18 18v3"/></svg>`
  },
  {
    key: 'home',
    label: '주거/관리비',
    svg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>`
  },
  {
    key: 'wifi',
    label: '통신/구독',
    svg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h.01"/><path d="M2 8.82a15 15 0 0 1 20 0"/><path d="M5 12.859a10 10 0 0 1 14 0"/><path d="M8.5 16.429a5 5 0 0 1 7 0"/></svg>`
  },
  {
    key: 'ticket',
    label: '문화/공연',
    svg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M2 9a3 3 0 0 1 0 6v2a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-2a3 3 0 0 1 0-6V7a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2Z"/><path d="M13 5v2"/><path d="M13 17v2"/><path d="M13 11v2"/></svg>`
  },
  {
    key: 'dumbbell',
    label: '운동/헬스',
    svg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M6.5 6.5 17.5 17.5"/><path d="M3 10l7-7"/><path d="M14 21l7-7"/><path d="m2 6 4-4"/><path d="m18 22 4-4"/></svg>`
  },
  {
    key: 'plane',
    label: '여행/휴가',
    svg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M17.8 19.2 16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.1-1.1.5l-.3.5c-.2.5-.1 1 .3 1.3L9 12l-2 3H4l-1 1 3 2 2 3 1-1v-3l3-2 3.5 5.3c.3.4.8.5 1.3.3l.5-.2c.4-.3.6-.7.5-1.2z"/></svg>`
  },
  {
    key: 'book',
    label: '교육/도서',
    svg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20"/></svg>`
  },
  {
    key: 'heart',
    label: '의료/건강',
    svg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/><path d="M12 8v6"/><path d="M9 11h6"/></svg>`
  },
  {
    key: 'pill',
    label: '약국/영양제',
    svg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="m10.5 20.5 10-10a4.95 4.95 0 1 0-7-7l-10 10a4.95 4.95 0 1 0 7 7Z"/><path d="m8.5 8.5 7 7"/></svg>`
  },
  {
    key: 'coin',
    label: '저축/적금',
    svg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M14.8 9A2 2 0 0 0 13 8h-2a2 2 0 0 0 0 4h2a2 2 0 0 1 0 4h-2a2 2 0 0 1-1.8-1"/><path d="M12 6v2m0 8v2"/></svg>`
  },
  {
    key: 'piggy',
    label: '금고/비상금',
    svg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="12" cy="12" r="3.5"/><path d="M12 8.5V7M12 17v-1.5M8.5 12H7M17 12h-1.5"/></svg>`
  },
  {
    key: 'chart',
    label: '투자/주식',
    svg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><polyline points="22 7 13.5 15.5 8.5 10.5 2 17"/><polyline points="16 7 22 7 22 13"/></svg>`
  },
  {
    key: 'gift',
    label: '경조사/선물',
    svg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="8" width="18" height="4" rx="1"/><path d="M12 8v13"/><path d="M19 12v7a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-7"/><path d="M7.5 8a2.5 2.5 0 0 1 0-5A4.8 8 0 0 1 12 8a4.8 8 0 0 1 4.5-5 2.5 2.5 0 0 1 0 5"/></svg>`
  },
  {
    key: 'pet',
    label: '반려동물',
    svg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="4" r="2"/><circle cx="18" cy="8" r="2"/><circle cx="20" cy="16" r="2"/><path d="M9 10a5 5 0 0 1 5 5v3.5a3.5 3.5 0 0 1-6.84 1.045Q6.52 17.48 4.46 16.84A3.5 3.5 0 0 1 5.5 10Z"/></svg>`
  },
  {
    key: 'baby',
    label: '육아/가족',
    svg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M9 10h.01"/><path d="M15 10h.01"/><path d="M9.5 15a3.5 3.5 0 0 0 5 0"/><path d="M12 3a2 2 0 0 0 0 4"/></svg>`
  },
  {
    key: 'sparkles',
    label: '뷰티/미용',
    svg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="m12 3-1.9 5.8a2 2 0 0 1-1.3 1.3L3 12l5.8 1.9a2 2 0 0 1 1.3 1.3L12 21l1.9-5.8a2 2 0 0 1 1.3-1.3L21 12l-5.8-1.9a2 2 0 0 1-1.3-1.3Z"/><path d="M5 3v4"/><path d="M3 5h4"/></svg>`
  },
  {
    key: 'laptop',
    label: 'IT/전자기기',
    svg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="12" rx="2"/><line x1="2" y1="20" x2="22" y2="20"/></svg>`
  },
  {
    key: 'beer',
    label: '모임/유흥',
    svg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M17 11h1a3 3 0 0 1 0 6h-1"/><path d="M9 12v6"/><path d="M13 12v6"/><path d="M5 7h12v11a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3V7Z"/></svg>`
  },
  {
    key: 'dues',
    label: '회비',
    svg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>`
  },
  {
    key: 'necessities',
    label: '생필품',
    svg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><rect x="6" y="9" width="12" height="13" rx="2.5"/><path d="M9 9V6a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v3"/><path d="M12 5V2"/><path d="M9 2h6l2 2"/><path d="M9.5 14.5h5"/><path d="M9.5 18h3"/></svg>`
  },
  {
    key: 'card',
    label: '카드/결제',
    svg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="5" width="20" height="14" rx="2.5"/><line x1="2" y1="10" x2="22" y2="10"/><line x1="6" y1="15" x2="10" y2="15"/></svg>`
  },
  {
    key: 'tag',
    label: '기타/일반',
    svg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2H2v10l9.29 9.29c.94.94 2.48.94 3.42 0l6.58-6.58c.94-.94.94-2.48 0-3.42L12 2Z"/><path d="M7 7h.01"/></svg>`
  }
];

const FINLOG_ICON_MAP = Object.fromEntries(FINLOG_ICON_LIBRARY.map((i) => [i.key, i.svg]));

// 12 Harmonious Finlog Color Swatches
const FINLOG_COLOR_SWATCHES = [
  '#ea580c', // Orange
  '#d97706', // Amber
  '#65a30d', // Lime
  '#059669', // Emerald
  '#0d9488', // Teal
  '#0284c7', // Sky
  '#2563eb', // Blue
  '#4f46e5', // Indigo
  '#7c3aed', // Violet
  '#db2777', // Pink
  '#e11d48', // Rose
  '#475569'  // Slate
];

function hexToSoftBg(hex) {
  const clean = String(hex || '').replace('#', '');
  if (clean.length === 6) {
    const r = parseInt(clean.slice(0, 2), 16);
    const g = parseInt(clean.slice(2, 4), 16);
    const b = parseInt(clean.slice(4, 6), 16);
    if (!Number.isNaN(r) && !Number.isNaN(g) && !Number.isNaN(b)) {
      return `rgba(${r}, ${g}, ${b}, 0.13)`;
    }
  }
  return '#f1f5f9';
}

function getDefaultMetaForName(cat1 = '') {
  if (cat1.includes('식비')) return { iconKey: 'utensils', color: '#ea580c' };
  if (cat1.includes('카페') || cat1.includes('간식')) return { iconKey: 'coffee', color: '#d97706' };
  if (cat1.includes('교통') || cat1.includes('차량')) return { iconKey: 'car', color: '#0284c7' };
  if (cat1.includes('주거') || cat1.includes('통신')) return { iconKey: 'home', color: '#4f46e5' };
  if (cat1.includes('생필품')) return { iconKey: 'necessities', color: '#0d9488' };
  if (cat1.includes('생활') || cat1.includes('쇼핑')) return { iconKey: 'bag', color: '#db2777' };
  if (cat1.includes('문화') || cat1.includes('여가')) return { iconKey: 'ticket', color: '#7c3aed' };
  if (cat1.includes('의료') || cat1.includes('건강')) return { iconKey: 'heart', color: '#e11d48' };
  if (cat1.includes('회비') || cat1.includes('모임')) return { iconKey: 'dues', color: '#2563eb' };
  if (cat1 === '저축') return { iconKey: 'coin', color: '#059669' };
  return { iconKey: 'tag', color: '#0d9488' };
}

function getCategoryTheme(cat1 = '') {
  const saved = (state.categoryMeta && state.categoryMeta[cat1]) || getDefaultMetaForName(cat1);
  const iconKey = FINLOG_ICON_MAP[saved.iconKey] ? saved.iconKey : 'tag';
  const color = saved.color || '#0d9488';
  return {
    iconKey,
    color,
    softBg: hexToSoftBg(color),
    svg: FINLOG_ICON_MAP[iconKey]
  };
}

function renderCatAvatarHtml(cat1, sizeClass = '') {
  const theme = getCategoryTheme(cat1);
  return `<div class="cat-svg-avatar ${sizeClass}" style="background:${theme.softBg}; color:${theme.color};">${theme.svg}</div>`;
}

const USER_LABELS = {
  woodam: '우담',
  heehwan: '희환',
  shared: '공동'
};

function normalizeAuthorLabel(author) {
  const val = String(author || '').trim();
  if (!val || val === '공통' || val === '공동') return '공동';
  return val;
}

const state = {
  currentUser: 'heehwan', // 'woodam' | 'heehwan' | 'shared'
  categories: {},
  categoryMeta: {},
  budgets: {},
  rawAssets: [],
  rawExpenses: [],
  allProfiles: {},
  assets: [],
  expenses: [],
  devRequests: [],
  profileCounts: {},
  expTitleSuggestIndex: -1,
  expTitleSuggestions: [],
  expenseSortMode: 'date-group', // 'date-group' | 'latest' | 'amount-desc'
  editingSubCat: null, // { category1, oldSubName, draftValue } | null
  devReqAuthor: '희환',
  devReqTag: '기능추가',
  devReqFilterAuthor: 'ALL', // 'ALL' | '우담' | '희환' | '공동'
  devReqFilterTag: 'ALL', // 'ALL' | '기능추가' | 'UI/디자인' | '수정요청'
  devReqFilter: 'all', // 'all' | 'open' | 'done'
  editingDevReqId: null,
  editingDevReqAuthor: '희환',
  editingDevReqTag: '기능추가',
  editingDevReqContent: '',
  selectedMonth: '2026-10',
  analyticsScope: 'all', // 'all' | 'consume'
  expDonutViewMode: 'main', // 'main' | 'sub'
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
  editingColor: '#ea580c'
};

let cat1PieChartInstance = null;
let subPieChartInstances = [];
let accountSharePieChartInstance = null;
let assetGrowthChartInstance = null;

// Formatting helpers
function formatKRW(num) {
  const n = Math.round(Number(num) || 0);
  return n.toLocaleString('ko-KR') + '원';
}

function formatCommaNumber(val) {
  const digits = String(val ?? '').replace(/[^\d]/g, '');
  if (!digits) return '';
  return Number(digits).toLocaleString('ko-KR');
}

function parseCommaNumber(val) {
  const digits = String(val ?? '').replace(/[^\d]/g, '');
  return Number(digits || 0);
}

function bindCommaAmountInput(inputEl) {
  if (!inputEl) return;
  inputEl.addEventListener('input', () => {
    const rawPos = inputEl.selectionStart || 0;
    const digitsBeforeCursor = inputEl.value.slice(0, rawPos).replace(/[^\d]/g, '').length;
    const formatted = formatCommaNumber(inputEl.value);
    inputEl.value = formatted;

    if (document.activeElement === inputEl) {
      let seenDigits = 0;
      let newPos = formatted.length;
      for (let i = 0; i < formatted.length; i++) {
        if (/\d/.test(formatted[i])) {
          seenDigits += 1;
        }
        if (seenDigits === digitsBeforeCursor) {
          newPos = i + 1;
          break;
        }
      }
      if (digitsBeforeCursor === 0) newPos = 0;
      inputEl.setSelectionRange(newPos, newPos);
    }
  });
}

function isKoreanTextTarget(el) {
  if (!el || (el.tagName !== 'INPUT' && el.tagName !== 'TEXTAREA')) return false;
  if (el.tagName === 'INPUT') {
    const type = (el.getAttribute('type') || 'text').toLowerCase();
    if (type !== 'text' && type !== 'search') return false;
    if (el.getAttribute('inputmode') === 'numeric') return false;
  }
  if (el.readOnly || el.disabled) return false;
  return true;
}

function initKoreanDefaultInput() {
  document.addEventListener('focusin', (e) => {
    if (isKoreanTextTarget(e.target)) {
      e.target.setAttribute('lang', 'ko');
    }
  });
}

function formatSignedKRW(num) {
  const n = Math.round(Number(num) || 0);
  if (n > 0) return '+' + n.toLocaleString('ko-KR') + '원';
  if (n < 0) return n.toLocaleString('ko-KR') + '원';
  return '0원';
}

function formatMonthLabel(ym) {
  if (!ym || !ym.includes('-')) return ym;
  const [y, m] = ym.split('-');
  return `${y}년 ${Number(m)}월`;
}

function getPrevMonth(ym) {
  const [y, m] = ym.split('-').map(Number);
  const d = new Date(y, m - 2, 1);
  const py = d.getFullYear();
  const pm = String(d.getMonth() + 1).padStart(2, '0');
  return `${py}-${pm}`;
}

function shiftMonth(ym, delta) {
  const [y, m] = ym.split('-').map(Number);
  const d = new Date(y, m - 1 + delta, 1);
  const ny = d.getFullYear();
  const nm = String(d.getMonth() + 1).padStart(2, '0');
  return `${ny}-${nm}`;
}

function formatShortDatetime(dtStr) {
  if (!dtStr) return '-';
  const [datePart, timePart] = dtStr.split('T');
  const [, m, d] = (datePart || '').split('-');
  const time = timePart ? timePart.slice(0, 5) : '';
  if (m && d) {
    return `${Number(m)}.${Number(d)} ${time}`.trim();
  }
  return `${datePart} ${time}`;
}

function getDaysInMonth(ym) {
  if (!ym || !ym.includes('-')) return 30;
  const [y, m] = ym.split('-').map(Number);
  if (!y || !m) return 30;
  return new Date(y, m, 0).getDate() || 30;
}

function formatKoreanFullDate(dateStr) {
  if (!dateStr) return '';
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  const w = WEEKDAYS_KO[dt.getDay()];
  return `${y}년 ${m}월 ${d}일 (${w})`;
}

function formatKoreanMonthDay(dateStr) {
  if (!dateStr) return '';
  const [y, m, d] = dateStr.split('-').map(Number);
  if (!y || !m || !d) return dateStr;
  const dt = new Date(y, m - 1, d);
  const w = WEEKDAYS_KO[dt.getDay()];
  return `${m}월 ${d}일 (${w})`;
}

function getCurrentYearMonth() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
}

function getTodayDateStr() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}

function getCurrentLocalDatetime() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  return `${y}-${m}-${d}T${hh}:${mm}`;
}

function getDefaultDatetimeForSelectedMonth() {
  const now = new Date();
  const currentYM = getCurrentYearMonth();
  if (!state.selectedMonth || state.selectedMonth >= currentYM) {
    return getCurrentLocalDatetime();
  }
  const [y, m] = state.selectedMonth.split('-').map(Number);
  const maxDay = getDaysInMonth(state.selectedMonth);
  const clampedDay = String(Math.min(now.getDate(), maxDay)).padStart(2, '0');
  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  return `${y}-${String(m).padStart(2, '0')}-${clampedDay}T${hh}:${mm}`;
}

function showToast(msg, options = {}) {
  const container = document.getElementById('toastContainer');
  if (!container) return;
  const el = document.createElement('div');
  el.className = 'toast';

  const textSpan = document.createElement('span');
  textSpan.textContent = msg;
  el.appendChild(textSpan);

  const duration = options.duration || (options.actionText ? 4800 : 2600);
  let timer = null;

  if (options.actionText && typeof options.onAction === 'function') {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'toast-action-btn';
    btn.textContent = options.actionText;
    btn.addEventListener('click', () => {
      if (timer) clearTimeout(timer);
      el.remove();
      options.onAction();
    });
    el.appendChild(btn);
  }

  container.appendChild(el);
  timer = setTimeout(() => {
    el.remove();
  }, duration);
}

let activeConfirmResolver = null;

function closeConfirmModal(result = false) {
  const modal = document.getElementById('finlogConfirmModal');
  if (modal) modal.classList.add('hidden');
  if (activeConfirmResolver) {
    const resolve = activeConfirmResolver;
    activeConfirmResolver = null;
    resolve(Boolean(result));
  }
}

function showConfirmModal({
  title = '확인',
  message = '계속 진행하시겠습니까?',
  confirmText = '확인',
  cancelText = '취소',
  danger = true
} = {}) {
  const modal = document.getElementById('finlogConfirmModal');
  if (!modal) {
    return Promise.resolve(window.confirm(message));
  }
  const titleEl = document.getElementById('confirmModalTitle');
  const msgEl = document.getElementById('confirmModalMessage');
  const okBtn = document.getElementById('confirmModalOkBtn');
  const cancelBtn = document.getElementById('confirmModalCancelBtn');
  const iconWrap = document.getElementById('confirmModalIconWrap');

  if (titleEl) titleEl.textContent = title;
  if (msgEl) msgEl.textContent = message;
  if (okBtn) {
    okBtn.textContent = confirmText;
    okBtn.className = danger ? 'btn btn-danger' : 'btn btn-primary';
  }
  if (cancelBtn) cancelBtn.textContent = cancelText;
  if (iconWrap) {
    iconWrap.classList.toggle('info', !danger);
  }

  modal.classList.remove('hidden');
  setTimeout(() => {
    if (okBtn) okBtn.focus();
  }, 30);

  return new Promise((resolve) => {
    activeConfirmResolver = resolve;
  });
}

async function withButtonLoading(btnEl, asyncFn, loadingLabel = '저장 중...') {
  if (!btnEl) {
    return asyncFn();
  }
  if (btnEl.dataset.loading === 'true') return;
  const origHtml = btnEl.innerHTML;
  btnEl.dataset.loading = 'true';
  btnEl.disabled = true;
  btnEl.classList.add('is-loading');
  btnEl.innerHTML = `<span class="btn-spinner"></span><span>${escapeHtml(loadingLabel)}</span>`;
  try {
    return await asyncFn();
  } finally {
    btnEl.dataset.loading = 'false';
    btnEl.disabled = false;
    btnEl.classList.remove('is-loading');
    btnEl.innerHTML = origHtml;
  }
}

function getMaxNavigableYearMonth() {
  let maxYm = getCurrentYearMonth();
  (state.expenses || []).forEach((e) => {
    const ym = (e.datetime || '').slice(0, 7);
    if (ym && ym > maxYm) {
      maxYm = ym;
    }
  });
  return maxYm;
}

// API helper (automatically sends active user header)
async function apiCall(url, options = {}) {
  const mergedHeaders = {
    'Content-Type': 'application/json',
    'X-Finlog-User': state.currentUser || 'heehwan',
    ...(options.headers || {})
  };
  const res = await fetch(url, {
    ...options,
    headers: mergedHeaders
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || '요청 처리 중 오류가 발생했습니다.');
  }
  return data;
}

let wrongQuizCount = 0;

// Session Persistence & 30-Minute Inactivity Auto-Lock
const AUTH_STORAGE_KEY = 'finlog_auth_session_v1';
const INACTIVITY_TIMEOUT_MS = 30 * 60 * 1000; // 30 minutes
let lastActivityWriteTs = 0;

function readAuthSession() {
  try {
    const raw = localStorage.getItem(AUTH_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || !parsed.unlocked) return null;
    const elapsed = Date.now() - Number(parsed.lastActiveAt || 0);
    if (elapsed >= INACTIVITY_TIMEOUT_MS) {
      localStorage.removeItem(AUTH_STORAGE_KEY);
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function saveAuthSession(step = 'app', userKey = state.currentUser) {
  try {
    const nowTs = Date.now();
    lastActivityWriteTs = nowTs;
    localStorage.setItem(
      AUTH_STORAGE_KEY,
      JSON.stringify({
        unlocked: true,
        step,
        user: ['woodam', 'heehwan', 'shared'].includes(userKey) ? userKey : 'heehwan',
        lastActiveAt: nowTs
      })
    );
  } catch {
    // ignore storage errors
  }
}

function clearAuthSession() {
  try {
    localStorage.removeItem(AUTH_STORAGE_KEY);
  } catch {
    // ignore
  }
}

function touchUserActivity() {
  const nowTs = Date.now();
  try {
    const raw = localStorage.getItem(AUTH_STORAGE_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw);
    if (!parsed || !parsed.unlocked) return;

    if (nowTs - Number(parsed.lastActiveAt || 0) >= INACTIVITY_TIMEOUT_MS) {
      lockToQuizGate();
      showToast('30분 동안 행동이 없어 자동으로 잠금 화면으로 전환되었습니다.');
      return;
    }

    if (nowTs - lastActivityWriteTs >= 4000) {
      lastActivityWriteTs = nowTs;
      parsed.lastActiveAt = nowTs;
      localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(parsed));
    }
  } catch {
    // ignore
  }
}

function initInactivityAutoLock() {
  const activityEvents = ['pointerdown', 'keydown', 'wheel', 'touchstart', 'scroll', 'mousemove'];
  activityEvents.forEach((evt) => {
    window.addEventListener(evt, touchUserActivity, { passive: true });
  });

  const checkInactivityExpired = () => {
    try {
      const raw = localStorage.getItem(AUTH_STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (!parsed || !parsed.unlocked) return;
      if (Date.now() - Number(parsed.lastActiveAt || 0) >= INACTIVITY_TIMEOUT_MS) {
        lockToQuizGate();
        showToast('30분 동안 행동이 없어 자동으로 잠금 화면으로 전환되었습니다.');
      }
    } catch {
      // ignore
    }
  };

  setInterval(checkInactivityExpired, 10000);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') {
      checkInactivityExpired();
    }
  });
}

function spawnQuizFloatingEmojis(emojiList) {
  for (let i = 0; i < 10; i++) {
    const el = document.createElement('div');
    el.className = 'floating-quiz-emoji';
    el.textContent = emojiList[i % emojiList.length];
    const randX = Math.floor(window.innerWidth * 0.25 + Math.random() * window.innerWidth * 0.5);
    const randY = Math.floor(window.innerHeight * 0.35 + Math.random() * window.innerHeight * 0.3);
    el.style.left = `${randX}px`;
    el.style.top = `${randY}px`;
    document.body.appendChild(el);
    setTimeout(() => el.remove(), 1200);
  }
}

function renderUserSelectionCounts() {
  const counts = state.profileCounts || {};
  const defaults = {
    woodam: '우담의 개인 가계부',
    heehwan: '희환의 개인 가계부',
    shared: '데이트 · 함께 쓴 지출 가계부'
  };
  ['woodam', 'heehwan', 'shared'].forEach((u) => {
    const el = document.getElementById(`userMeta-${u}`);
    if (!el) return;
    const info = counts[u];
    if (info && (info.expenses > 0 || info.assets > 0)) {
      el.textContent = `${defaults[u]} · 내역 ${info.expenses}건 / 계좌 ${info.assets}개`;
    } else {
      el.textContent = `${defaults[u]} · 새 가계부`;
    }
  });
}

function syncHeaderUserBadge() {
  const u = state.currentUser || 'heehwan';
  const label = USER_LABELS[u] || '희환';
  const pill = document.getElementById('headerUserSwitchBtn');
  const nameEl = document.getElementById('headerUserNameLabel');
  if (pill) {
    pill.classList.remove('woodam', 'heehwan', 'shared');
    pill.classList.add(u);
  }
  if (nameEl) {
    nameEl.textContent = label;
  }

  renderHeaderUserPopover();

  // Also default devReqAuthor to current user for writing new items
  state.devReqAuthor = label;
  const writeAuthorSel = document.getElementById('devReqWriteAuthor');
  if (writeAuthorSel) {
    writeAuthorSel.value = label;
    renderCustomSelectVisual('devReqWriteAuthor');
  }
  syncDevReqTabChips();
}

function renderHeaderUserPopover() {
  const listEl = document.getElementById('headerUserPopoverList');
  if (!listEl) return;
  const counts = state.profileCounts || {};
  const descMap = {
    woodam: '우담의 개인 가계부',
    heehwan: '희환의 개인 가계부',
    shared: '데이트 · 함께 쓴 가계부'
  };

  listEl.innerHTML = ['woodam', 'heehwan', 'shared']
    .map((uKey) => {
      const isCurrent = state.currentUser === uKey;
      const uLabel = USER_LABELS[uKey];
      const info = counts[uKey];
      const metaTxt =
        info && (info.expenses > 0 || info.assets > 0)
          ? `내역 ${info.expenses}건 · 계좌 ${info.assets}개`
          : descMap[uKey];
      return `
        <button
          type="button"
          class="user-popover-item ${isCurrent ? 'active' : ''}"
          onclick="quickSwitchFinlogUser('${uKey}')"
        >
          <span class="user-popover-left">
            <span class="user-popover-dot ${uKey}">${escapeHtml(uLabel.slice(0, 1))}</span>
            <span class="user-popover-texts">
              <strong>${escapeHtml(uLabel)} 가계부</strong>
              <small>${escapeHtml(metaTxt)}</small>
            </span>
          </span>
          ${isCurrent ? CHECK_OPT_SVG : ''}
        </button>
      `;
    })
    .join('');
}

function toggleHeaderUserPopover(forceOpen) {
  const pop = document.getElementById('headerUserPopover');
  const btn = document.getElementById('headerUserSwitchBtn');
  if (!pop || !btn) return;
  const isOpening = forceOpen !== undefined ? forceOpen : pop.classList.contains('hidden');
  if (isOpening) {
    renderHeaderUserPopover();
    pop.classList.remove('hidden');
    btn.classList.add('open');
    btn.setAttribute('aria-expanded', 'true');
  } else {
    closeHeaderUserPopover();
  }
}

function closeHeaderUserPopover() {
  const pop = document.getElementById('headerUserPopover');
  const btn = document.getElementById('headerUserSwitchBtn');
  if (pop) pop.classList.add('hidden');
  if (btn) {
    btn.classList.remove('open');
    btn.setAttribute('aria-expanded', 'false');
  }
}

window.quickSwitchFinlogUser = async function (userKey) {
  closeHeaderUserPopover();
  if (userKey === state.currentUser) return;
  await window.selectFinlogUser(userKey);
};

function syncDevReqTabChips() {
  document.querySelectorAll('#devFilterAuthorTrack .dev-seg-tab').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.filterAuthor === state.devReqFilterAuthor);
  });

  document.querySelectorAll('#devFilterTagTrack .dev-seg-tab').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.filterTag === state.devReqFilterTag);
  });

  document.querySelectorAll('.dev-filter-btn').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.filter === state.devReqFilter);
  });

  const isFiltered =
    state.devReqFilterAuthor !== 'ALL' ||
    state.devReqFilterTag !== 'ALL' ||
    state.devReqFilter !== 'all';
  const resetBtn = document.getElementById('devResetFiltersBtn');
  if (resetBtn) {
    resetBtn.classList.toggle('hidden', !isFiltered);
  }
}

function lockToQuizGate() {
  clearAuthSession();
  const dataModal = document.getElementById('dataModal');
  if (dataModal) dataModal.classList.add('hidden');
  toggleDevReqDrawer(false);
  const sideTrigger = document.getElementById('devReqSideTrigger');
  if (sideTrigger) sideTrigger.classList.add('hidden');

  const gate = document.getElementById('landingGate');
  const shell = document.getElementById('appShell');
  const card = document.getElementById('landingCard');
  const reactBox = document.getElementById('quizReactionBox');
  const input = document.getElementById('quizAnswerInput');
  const quizStep = document.getElementById('quizStepView');
  const userStep = document.getElementById('userSelectStepView');

  card.classList.remove('wrong-alert', 'correct-success');
  reactBox.classList.add('hidden');
  if (quizStep) quizStep.classList.remove('hidden');
  if (userStep) userStep.classList.add('hidden');

  document.getElementById('potLeftEmoji').textContent = '🪴';
  document.getElementById('potRightEmoji').textContent = '🌵';
  document.getElementById('quizStatusBubble').textContent = '암호를 대라닝겐 👀';
  input.value = '';

  shell.classList.add('hidden');
  gate.classList.remove('hidden', 'unlocking');
  setTimeout(() => input.focus(), 50);
}

function openUserSelectionScreen() {
  saveAuthSession('user-select', state.currentUser);
  const dataModal = document.getElementById('dataModal');
  if (dataModal) dataModal.classList.add('hidden');
  toggleDevReqDrawer(false);
  const sideTrigger = document.getElementById('devReqSideTrigger');
  if (sideTrigger) sideTrigger.classList.add('hidden');

  const gate = document.getElementById('landingGate');
  const shell = document.getElementById('appShell');
  const card = document.getElementById('landingCard');
  const quizStep = document.getElementById('quizStepView');
  const userStep = document.getElementById('userSelectStepView');

  card.classList.remove('wrong-alert');
  card.classList.add('correct-success');
  document.getElementById('potLeftEmoji').textContent = '🌱';
  document.getElementById('potRightEmoji').textContent = '🪴';
  document.getElementById('quizStatusBubble').textContent = '누구의 가계부를 열까요? 👇';

  if (quizStep) quizStep.classList.add('hidden');
  if (userStep) userStep.classList.remove('hidden');
  renderUserSelectionCounts();

  shell.classList.add('hidden');
  gate.classList.remove('hidden', 'unlocking');
}

window.selectFinlogUser = async function (userKey) {
  const validKey = ['woodam', 'heehwan', 'shared'].includes(userKey) ? userKey : 'heehwan';
  state.currentUser = validKey;
  state.selectedAccountFilter = 'ALL';
  saveAuthSession('app', validKey);
  syncHeaderUserBadge();

  try {
    const db = await apiCall(`/api/state?user=${validKey}`);
    applyServerState(db);

    const gate = document.getElementById('landingGate');
    const shell = document.getElementById('appShell');
    const sideTrigger = document.getElementById('devReqSideTrigger');

    gate.classList.add('unlocking');
    setTimeout(() => {
      gate.classList.add('hidden');
      shell.classList.remove('hidden');
      if (sideTrigger) sideTrigger.classList.remove('hidden');
      renderAll();
      showToast(`'${USER_LABELS[validKey]}' 가계부로 입장했습니다.`);
    }, 320);
  } catch (err) {
    showToast(err.message);
  }
};

function handleQuizGateSubmit(e) {
  e.preventDefault();
  const input = document.getElementById('quizAnswerInput');
  const rawAnswer = (input.value || '').trim();
  const normalized = rawAnswer.replace(/\s+/g, '');

  const card = document.getElementById('landingCard');
  const reactBox = document.getElementById('quizReactionBox');
  const reactTitle = document.getElementById('quizReactionTitle');
  const reactSub = document.getElementById('quizReactionSub');
  const potLeft = document.getElementById('potLeftEmoji');
  const potRight = document.getElementById('potRightEmoji');
  const bubble = document.getElementById('quizStatusBubble');

  if (rawAnswer === '희망이와 절망이' || normalized === '희망이와절망이') {
    saveAuthSession('user-select', state.currentUser);
    card.classList.remove('wrong-alert');
    card.classList.add('correct-success');
    potLeft.textContent = '🌱';
    potRight.textContent = '🪴';
    bubble.textContent = '🎉 주인님 인증 완료!';

    reactBox.classList.remove('hidden', 'wrong');
    reactBox.classList.add('correct');
    reactTitle.textContent = '정답!! 어서오세요 주인님 🌱✨';
    reactSub.textContent = '사용하실 가계부 프로필을 선택해주세요!';

    spawnQuizFloatingEmojis(['🎉', '✨', '🌱', '🪴', '💖', '💰']);

    setTimeout(() => {
      const quizStep = document.getElementById('quizStepView');
      const userStep = document.getElementById('userSelectStepView');
      bubble.textContent = '누구의 가계부를 열까요? 👇';
      if (quizStep) quizStep.classList.add('hidden');
      if (userStep) userStep.classList.remove('hidden');
      renderUserSelectionCounts();
    }, 520);
  } else {
    wrongQuizCount += 1;
    card.classList.remove('wrong-alert', 'correct-success');
    void card.offsetWidth;
    card.classList.add('wrong-alert');

    const wittySubs = [
      '삐빅— 침입자 감지!! 스투키 이름도 모르다니 수상해! 🕵️‍♂️🚨',
      '스투키 두 그루가 가시를 세우고 노려보고 있습니다... 😒🌵🪴',
      '주인님 사칭 금지!! 진짜 주인님만 들어올 수 있다구요! 😤💦',
      `벌써 ${wrongQuizCount}번째 오답!! 진짜 주인님을 모셔오세요! 🚓🚨`
    ];
    const emojiPairs = [
      ['🤨', '🌵'],
      ['😤', '🪴'],
      ['🚨', '🕵️‍♂️'],
      ['⚡', '👀']
    ];
    const pair = emojiPairs[(wrongQuizCount - 1) % emojiPairs.length];
    potLeft.textContent = pair[0];
    potRight.textContent = pair[1];
    bubble.textContent = '🚨 삐빅! 침입자 경보!!';

    reactBox.classList.remove('hidden', 'correct');
    reactBox.classList.add('wrong');
    reactTitle.textContent = '너는 누구냐!!! 🤨🚨';
    reactSub.textContent = wittySubs[(wrongQuizCount - 1) % wittySubs.length];

    spawnQuizFloatingEmojis(['🚨', '⚡', '💢', '🤨', '🌵', '🚫']);
    input.select();
  }
}

const CUSTOM_SELECT_IDS = [
  'filterCategory2',
  'assetType',
  'expCategory1',
  'expCategory2',
  'expLinkedAsset',
  'expInstallmentMonths',
  'devReqWriteAuthor',
  'devReqWriteTag'
];

const CARET_SVG = `<svg class="finlog-select-caret" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg>`;
const CHECK_OPT_SVG = `<svg class="finlog-opt-check" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>`;

function initCustomSelects() {
  CUSTOM_SELECT_IDS.forEach((id) => {
    const sel = document.getElementById(id);
    if (!sel) return;
    sel.classList.add('finlog-native-select-hidden');

    let wrap = document.querySelector(`.finlog-select[data-select-id="${id}"]`);
    if (!wrap) {
      wrap = document.createElement('div');
      wrap.className = 'finlog-select';
      wrap.dataset.selectId = id;
      wrap.innerHTML = `
        <button type="button" class="finlog-select-trigger" id="finlogTrigger-${id}">
          <span class="finlog-trigger-left"></span>
          ${CARET_SVG}
        </button>
        <div class="finlog-select-menu hidden" id="finlogMenu-${id}"></div>
      `;
      sel.insertAdjacentElement('afterend', wrap);

      const triggerBtn = wrap.querySelector('.finlog-select-trigger');
      triggerBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        toggleCustomSelectMenu(id);
      });
    }
  });

  syncAllCustomSelects();
}

function getCustomSelectOptionVisual(selectId, optValue, optText) {
  if (selectId === 'expCategory1') {
    const theme = getCategoryTheme(optValue);
    return {
      iconHtml: `<span class="finlog-trigger-icon" style="background:${theme.softBg}; color:${theme.color};">${theme.svg}</span>`,
      labelHtml: `<span class="finlog-opt-label">${escapeHtml(optText)}</span>`
    };
  }

  if (selectId === 'expCategory2') {
    const c1 = document.getElementById('expCategory1')?.value || '';
    const theme = getCategoryTheme(c1);
    return {
      iconHtml: `<span class="color-dot" style="background:${theme.color}; width:9px; height:9px;"></span>`,
      labelHtml: `<span class="finlog-opt-label">${escapeHtml(optText)}</span>`
    };
  }

  if (selectId === 'expLinkedAsset') {
    const isUnlinked = !optValue;
    const bg = isUnlinked ? '#f1f5f9' : '#ecfdf5';
    const col = isUnlinked ? '#64748b' : '#059669';
    return {
      iconHtml: `<span class="finlog-trigger-icon" style="background:${bg}; color:${col};">${ACTION_SVGS.bank}</span>`,
      labelHtml: `<span class="finlog-opt-label">${escapeHtml(optText)}</span>`
    };
  }

  if (selectId === 'assetType') {
    return {
      iconHtml: `<span class="finlog-trigger-icon" style="background:#eef2ff; color:#4f46e5;">${FINLOG_ICON_MAP.piggy}</span>`,
      labelHtml: `<span class="finlog-opt-label">${escapeHtml(optText)}</span>`
    };
  }

  if (selectId === 'devReqWriteAuthor') {
    const colorMap = { '우담': '#ec4899', '희환': '#4f46e5', '공동': '#059669', '공통': '#059669' };
    const dotColor = colorMap[optValue] || '#4f46e5';
    return {
      iconHtml: `<span class="color-dot" style="background:${dotColor}; width:8.5px; height:8.5px;"></span>`,
      labelHtml: `<span class="finlog-opt-label">작성: ${escapeHtml(optText)}</span>`
    };
  }

  if (selectId === 'devReqWriteTag') {
    const tagColors = { '기능추가': '#4f46e5', 'UI/디자인': '#db2777', '수정요청': '#d97706' };
    const col = tagColors[optValue] || '#475569';
    return {
      iconHtml: `<span class="finlog-trigger-icon" style="background:${hexToSoftBg(col)}; color:${col}; width:18px; height:18px;">${FINLOG_ICON_MAP.tag}</span>`,
      labelHtml: `<span class="finlog-opt-label">${escapeHtml(optText)}</span>`
    };
  }

  if (selectId === 'expInstallmentMonths') {
    const isInst = Number(optValue) > 1;
    const bg = isInst ? '#eef2ff' : '#f1f5f9';
    const col = isInst ? '#4f46e5' : '#64748b';
    return {
      iconHtml: `<span class="finlog-trigger-icon" style="background:${bg}; color:${col}; width:18px; height:18px;">${FINLOG_ICON_MAP.card}</span>`,
      labelHtml: `<span class="finlog-opt-label">${escapeHtml(optText)}</span>`
    };
  }

  // filterCategory2
  const c1Filter = document.getElementById('filterCategory1')?.value || 'ALL';
  const theme = c1Filter !== 'ALL' ? getCategoryTheme(c1Filter) : { softBg: '#eef2ff', color: '#4f46e5', svg: FINLOG_ICON_MAP.tag };
  return {
    iconHtml: `<span class="finlog-trigger-icon" style="background:${theme.softBg}; color:${theme.color}; width:20px; height:20px;">${theme.svg}</span>`,
    labelHtml: `<span class="finlog-opt-label">${escapeHtml(optText)}</span>`
  };
}

function renderCustomSelectVisual(selectId) {
  const sel = document.getElementById(selectId);
  const triggerBtn = document.getElementById(`finlogTrigger-${selectId}`);
  const menuEl = document.getElementById(`finlogMenu-${selectId}`);
  if (!sel || !triggerBtn || !menuEl) return;

  const isDisabled = Boolean(sel.disabled);
  triggerBtn.disabled = isDisabled;
  triggerBtn.classList.toggle('disabled', isDisabled);
  if (isDisabled) {
    triggerBtn.classList.remove('open');
    menuEl.classList.add('hidden');
  }

  const options = Array.from(sel.options);
  const selectedOpt = options.find((o) => o.value === sel.value) || options[0];

  if (selectId === 'expInstallmentMonths' && isDisabled) {
    triggerBtn.querySelector('.finlog-trigger-left').innerHTML = `
      <span class="finlog-trigger-icon" style="background:#f1f5f9; color:#94a3b8; width:18px; height:18px;">${FINLOG_ICON_MAP.card}</span>
      <span class="finlog-trigger-text">할부 개월 선택 (체크 시 활성화)</span>
    `;
  } else if (selectedOpt) {
    const vis = getCustomSelectOptionVisual(selectId, selectedOpt.value, selectedOpt.textContent);
    triggerBtn.querySelector('.finlog-trigger-left').innerHTML = `
      ${vis.iconHtml}
      <span class="finlog-trigger-text">${escapeHtml(selectedOpt.textContent)}</span>
    `;
  } else {
    triggerBtn.querySelector('.finlog-trigger-left').innerHTML = `<span class="finlog-trigger-text">선택</span>`;
  }

  menuEl.innerHTML = options
    .map((opt) => {
      const isSelected = opt.value === sel.value;
      const vis = getCustomSelectOptionVisual(selectId, opt.value, opt.textContent);
      return `
        <button
          type="button"
          class="finlog-select-option ${isSelected ? 'selected' : ''}"
          onclick="pickFinlogSelectOption('${escapeJsArg(selectId)}', '${escapeJsArg(opt.value)}')"
        >
          <span class="finlog-opt-left">
            ${vis.iconHtml}
            ${vis.labelHtml}
          </span>
          ${isSelected ? CHECK_OPT_SVG : ''}
        </button>
      `;
    })
    .join('');
}

function syncAllCustomSelects() {
  CUSTOM_SELECT_IDS.forEach((id) => renderCustomSelectVisual(id));
}

function toggleCustomSelectMenu(selectId) {
  const sel = document.getElementById(selectId);
  const triggerBtn = document.getElementById(`finlogTrigger-${selectId}`);
  const menuEl = document.getElementById(`finlogMenu-${selectId}`);
  if (!sel || sel.disabled || !triggerBtn || !menuEl) return;

  const isOpening = menuEl.classList.contains('hidden');
  closeAllCustomSelects();

  if (isOpening) {
    renderCustomSelectVisual(selectId);
    menuEl.classList.remove('hidden');
    triggerBtn.classList.add('open');
  }
}

function closeAllCustomSelects() {
  CUSTOM_SELECT_IDS.forEach((id) => {
    const triggerBtn = document.getElementById(`finlogTrigger-${id}`);
    const menuEl = document.getElementById(`finlogMenu-${id}`);
    if (triggerBtn) triggerBtn.classList.remove('open');
    if (menuEl) menuEl.classList.add('hidden');
  });
}

window.pickFinlogSelectOption = function (selectId, val) {
  const sel = document.getElementById(selectId);
  if (!sel) return;
  sel.value = val;
  closeAllCustomSelects();
  sel.dispatchEvent(new Event('change', { bubbles: true }));
  syncAllCustomSelects();
};

// Initialize App
async function initApp() {
  const now = new Date();
  const currentYM = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  state.selectedMonth = currentYM;
  state.pickerYear = now.getFullYear();

  setCustomDatetimeValue(getCurrentLocalDatetime());
  initCustomSelects();
  initKoreanDefaultInput();
  initInactivityAutoLock();
  bindEvents();

  // Restore active session if unlocked within the last 30 minutes
  const activeSession = readAuthSession();
  if (activeSession) {
    state.currentUser = ['woodam', 'heehwan', 'shared'].includes(activeSession.user)
      ? activeSession.user
      : 'heehwan';
    syncHeaderUserBadge();

    if (activeSession.step === 'user-select') {
      saveAuthSession('user-select', state.currentUser);
      openUserSelectionScreen();
    } else {
      saveAuthSession('app', state.currentUser);
      const gate = document.getElementById('landingGate');
      const shell = document.getElementById('appShell');
      const sideTrigger = document.getElementById('devReqSideTrigger');
      if (gate) gate.classList.add('hidden');
      if (shell) shell.classList.remove('hidden');
      if (sideTrigger) sideTrigger.classList.remove('hidden');
    }
  } else {
    setTimeout(() => {
      const qInput = document.getElementById('quizAnswerInput');
      if (qInput) qInput.focus();
    }, 50);
  }

  try {
    const db = await apiCall(`/api/state?user=${state.currentUser}`);
    applyServerState(db);
  } catch (err) {
    showToast(err.message);
  }
}

function recomputeActiveProfileData() {
  const ownerLabel = USER_LABELS[state.currentUser] || '희환';
  state.assets = (state.rawAssets || []).map((a) => ({
    ...a,
    rawName: a.name,
    _ownerKey: state.currentUser,
    _ownerLabel: ownerLabel
  }));
  state.expenses = (state.rawExpenses || []).map((e) => ({
    ...e,
    _ownerKey: state.currentUser,
    _ownerLabel: ownerLabel
  }));
}

function applyServerState(db) {
  if (db.user) {
    state.currentUser = db.user;
  }
  state.categories = db.categories || {};
  state.categoryMeta = db.categoryMeta || {};
  state.budgets = db.budgets || {};
  state.rawAssets = db.assets || [];
  state.rawExpenses = db.expenses || [];
  state.allProfiles = db.allProfiles || {};
  state.devRequests = Array.isArray(db.devRequests) ? db.devRequests : [];
  if (db.profileCounts) {
    state.profileCounts = db.profileCounts;
  }
  recomputeActiveProfileData();
  syncHeaderUserBadge();
  renderUserSelectionCounts();
  renderNewGroupPreviewButton();
  populateCategorySelects();
  populateLinkedAssetSelect();
  renderDevRequests();
  renderAll();
}

// === Shared Feature Request / Dev Board ===
function toggleDevReqDrawer(forceOpen) {
  const drawer = document.getElementById('devReqDrawer');
  const trigger = document.getElementById('devReqSideTrigger');
  const backdrop = document.getElementById('devReqBackdrop');
  if (!drawer) return;

  const shouldOpen = forceOpen !== undefined ? forceOpen : drawer.classList.contains('hidden');
  drawer.classList.toggle('hidden', !shouldOpen);
  if (trigger) trigger.classList.toggle('active', shouldOpen);
  if (backdrop) backdrop.classList.toggle('hidden', !shouldOpen);

  if (shouldOpen) {
    renderDevRequests();
    setTimeout(() => {
      const input = document.getElementById('devReqContentInput');
      if (input) input.focus();
    }, 60);
  }
}

function renderDevRequests() {
  const listEl = document.getElementById('devReqList');
  const badgeEl = document.getElementById('devReqSideBadge');
  if (!listEl) return;

  syncDevReqTabChips();

  const allReqs = Array.isArray(state.devRequests) ? state.devRequests : [];
  const totalOpenCount = allReqs.filter((r) => r.status !== 'done').length;

  if (badgeEl) {
    if (totalOpenCount > 0) {
      badgeEl.textContent = totalOpenCount;
      badgeEl.classList.remove('hidden');
    } else {
      badgeEl.classList.add('hidden');
    }
  }

  // Filter by selected Author tab and/or Tag tab first
  const tabFiltered = allReqs.filter((r) => {
    const normAuthor = normalizeAuthorLabel(r.author);
    const authorMatch =
      state.devReqFilterAuthor === 'ALL' || normAuthor === normalizeAuthorLabel(state.devReqFilterAuthor);
    const tagMatch =
      state.devReqFilterTag === 'ALL' || (r.tag || '기능추가') === state.devReqFilterTag;
    return authorMatch && tagMatch;
  });

  const openCount = tabFiltered.filter((r) => r.status !== 'done').length;
  const doneCount = tabFiltered.filter((r) => r.status === 'done').length;

  const countAllEl = document.getElementById('devCountAll');
  const countOpenEl = document.getElementById('devCountOpen');
  const countDoneEl = document.getElementById('devCountDone');
  if (countAllEl) countAllEl.textContent = tabFiltered.length;
  if (countOpenEl) countOpenEl.textContent = openCount;
  if (countDoneEl) countDoneEl.textContent = doneCount;

  const filtered = tabFiltered.filter((r) => {
    if (state.devReqFilter === 'open') return r.status !== 'done';
    if (state.devReqFilter === 'done') return r.status === 'done';
    return true;
  });

  if (filtered.length === 0) {
    listEl.innerHTML = `
      <div style="text-align:center; padding:34px 16px; color:#94a3b8; font-size:12.5px;">
        해당 조건의 요구사항이 없습니다.<br/>필요한 기능이나 수정 아이디어를 남겨보세요!
      </div>
    `;
    return;
  }

  listEl.innerHTML = filtered
    .map((item) => {
      const isDone = item.status === 'done';
      const author = normalizeAuthorLabel(item.author);
      const tag = item.tag || '기능추가';
      const shortDate = formatShortDatetime((item.createdAt || '').slice(0, 16));

      if (state.editingDevReqId === item.id) {
        const editAuthor = normalizeAuthorLabel(state.editingDevReqAuthor || author);
        const editTag = state.editingDevReqTag || tag;
        const dotClassMap = { '우담': 'woodam', '희환': 'heehwan', '공동': 'shared' };
        return `
          <div class="dev-req-edit-card">
            <div class="dev-seg-track cols-3">
              ${['우담', '희환', '공동']
                .map(
                  (a) => `
                <button
                  type="button"
                  class="dev-seg-tab ${editAuthor === a ? 'active' : ''}"
                  onclick="selectDevReqEditAuthor('${a}')"
                ><span class="seg-dot ${dotClassMap[a] || 'heehwan'}"></span>${a}</button>
              `
                )
                .join('')}
            </div>
            <div class="dev-seg-track cols-3">
              ${['기능추가', 'UI/디자인', '수정요청']
                .map(
                  (t) => `
                <button
                  type="button"
                  class="dev-seg-tab ${editTag === t ? 'active' : ''}"
                  onclick="selectDevReqEditTag('${t}')"
                >${t}</button>
              `
                )
                .join('')}
            </div>
            <textarea
              id="devReqEditTextarea-${escapeHtml(item.id)}"
              class="dev-req-edit-textarea"
              rows="3"
              oninput="updateDevReqEditDraft(this.value)"
            >${escapeHtml(state.editingDevReqContent)}</textarea>
            <div class="dev-req-edit-actions">
              <span class="dev-req-edit-label">요구사항 수정 중</span>
              <div class="dev-req-edit-btns">
                <button type="button" class="btn btn-outline btn-sm" onclick="cancelDevRequestEdit()">취소</button>
                <button type="button" class="btn btn-primary btn-sm" onclick="saveDevRequestEdit('${escapeJsArg(item.id)}')">저장</button>
              </div>
            </div>
          </div>
        `;
      }

      return `
        <div class="dev-req-item ${isDone ? 'done' : ''}">
          <button
            type="button"
            class="dev-req-check-btn"
            title="${isDone ? '대기중으로 변경' : '완료로 표시'}"
            onclick="toggleDevRequestStatus('${escapeJsArg(item.id)}', '${isDone ? 'open' : 'done'}')"
          >
            ${ACTION_SVGS.check}
          </button>
          <div class="dev-req-body">
            <div class="dev-req-item-top">
              <span class="dev-author-badge ${escapeHtml(author)}">${escapeHtml(author)}</span>
              <span class="dev-tag-badge">${escapeHtml(tag)}</span>
              <span class="dev-req-time">${escapeHtml(shortDate)}</span>
            </div>
            <div class="dev-req-text">${escapeHtml(item.content)}</div>
          </div>
          <div class="dev-req-actions">
            <button
              type="button"
              class="icon-action-btn"
              title="내용 수정"
              onclick="editDevRequestItem('${escapeJsArg(item.id)}')"
            >${ACTION_SVGS.edit}</button>
            <button
              type="button"
              class="icon-action-btn danger"
              title="삭제"
              onclick="deleteDevRequestItem('${escapeJsArg(item.id)}')"
            >${ACTION_SVGS.del}</button>
          </div>
        </div>
      `;
    })
    .join('');
}

window.toggleDevRequestStatus = async function (id, nextStatus) {
  try {
    const res = await apiCall(`/api/dev-requests/${id}`, {
      method: 'PUT',
      body: JSON.stringify({ status: nextStatus })
    });
    applyServerState(res.state);
  } catch (err) {
    showToast(err.message);
  }
};

window.editDevRequestItem = function (id) {
  const item = (state.devRequests || []).find((r) => r.id === id);
  if (!item) return;
  state.editingDevReqId = item.id;
  state.editingDevReqAuthor = item.author || '희환';
  state.editingDevReqTag = item.tag || '기능추가';
  state.editingDevReqContent = item.content || '';
  renderDevRequests();
  setTimeout(() => {
    const ta = document.getElementById(`devReqEditTextarea-${item.id}`);
    if (ta) {
      ta.focus();
      ta.setSelectionRange(ta.value.length, ta.value.length);
    }
  }, 30);
};

window.updateDevReqEditDraft = function (val) {
  state.editingDevReqContent = val;
};

window.selectDevReqEditAuthor = function (author) {
  state.editingDevReqAuthor = author;
  renderDevRequests();
};

window.selectDevReqEditTag = function (tag) {
  state.editingDevReqTag = tag;
  renderDevRequests();
};

window.cancelDevRequestEdit = function () {
  state.editingDevReqId = null;
  renderDevRequests();
};

window.saveDevRequestEdit = async function (id) {
  const ta = document.getElementById(`devReqEditTextarea-${id}`);
  const nextText = (ta ? ta.value : state.editingDevReqContent || '').trim();
  if (!nextText) {
    showToast('요구사항 내용을 입력해주세요.');
    return;
  }
  try {
    const res = await apiCall(`/api/dev-requests/${id}`, {
      method: 'PUT',
      body: JSON.stringify({
        author: state.editingDevReqAuthor,
        tag: state.editingDevReqTag,
        content: nextText
      })
    });
    state.editingDevReqId = null;
    applyServerState(res.state);
    showToast('요구사항이 수정되었습니다.');
  } catch (err) {
    showToast(err.message);
  }
};

window.deleteDevRequestItem = async function (id) {
  const confirmed = await showConfirmModal({
    title: '요구사항 삭제',
    message: '이 요구사항 메모를 삭제하시겠습니까?',
    confirmText: '삭제'
  });
  if (!confirmed) return;
  try {
    const res = await apiCall(`/api/dev-requests/${id}`, {
      method: 'DELETE'
    });
    applyServerState(res.state);
    showToast('삭제되었습니다.');
  } catch (err) {
    showToast(err.message);
  }
};

function renderNewGroupPreviewButton() {
  const el = document.getElementById('newGroupPreviewAvatar');
  if (!el) return;
  const iconSvg = FINLOG_ICON_MAP[state.newGroupIconKey] || FINLOG_ICON_MAP.tag;
  const color = state.newGroupColor || '#7c3aed';
  el.style.background = hexToSoftBg(color);
  el.style.color = color;
  el.innerHTML = iconSvg;
}

// === Custom Finlog Month Picker ===
function renderMonthPopover() {
  const currYm = getCurrentYearMonth();
  const maxNavYm = getMaxNavigableYearMonth();
  const [maxY] = maxNavYm.split('-').map(Number);
  if (state.pickerYear > maxY) {
    state.pickerYear = maxY;
  }

  document.getElementById('pickerYearLabel').textContent = `${state.pickerYear}년`;
  const nextYearBtn = document.getElementById('pickerNextYearBtn');
  if (nextYearBtn) {
    const isMaxYear = state.pickerYear >= maxY;
    nextYearBtn.disabled = isMaxYear;
    nextYearBtn.classList.toggle('disabled', isMaxYear);
  }

  const grid = document.getElementById('pickerMonthGrid');
  const [selY, selM] = state.selectedMonth.split('-').map(Number);

  const monthInstCountMap = {};
  (state.expenses || []).forEach((e) => {
    const ym = (e.datetime || '').slice(0, 7);
    if (ym && Number(e.installmentMonths || 1) > 1) {
      monthInstCountMap[ym] = (monthInstCountMap[ym] || 0) + 1;
    }
  });

  let html = '';
  for (let m = 1; m <= 12; m++) {
    const isSelected = state.pickerYear === selY && m === selM;
    const ymVal = `${state.pickerYear}-${String(m).padStart(2, '0')}`;
    const hasScheduledInst = ymVal > currYm && (monthInstCountMap[ymVal] || 0) > 0;
    const isBlockedFuture = ymVal > currYm && !hasScheduledInst;
    html += `
      <button
        type="button"
        class="month-cell-btn ${isSelected ? 'active' : ''} ${isBlockedFuture ? 'disabled-future' : ''} ${hasScheduledInst ? 'has-scheduled-inst' : ''}"
        ${
          isBlockedFuture
            ? 'disabled title="미래 월은 선택할 수 없습니다"'
            : `onclick="selectMonthFromPopover('${ymVal}')" title="${hasScheduledInst ? `예정된 할부 ${monthInstCountMap[ymVal]}건 조회` : `${m}월 조회`}"`
        }
      >
        <span>${m}월</span>
        ${hasScheduledInst ? `<span class="month-cell-inst-dot">할부 ${monthInstCountMap[ymVal]}</span>` : ''}
      </button>
    `;
  }
  grid.innerHTML = html;
}

window.selectMonthFromPopover = function (ymVal) {
  const maxNavYm = getMaxNavigableYearMonth();
  if (ymVal > maxNavYm) return;
  state.selectedMonth = ymVal;
  closeMonthPopover();
  renderAll();
};

function toggleMonthPopover() {
  const pop = document.getElementById('monthPickerPopover');
  const btn = document.getElementById('monthPickerTrigger');
  if (pop.classList.contains('hidden')) {
    const [y] = state.selectedMonth.split('-').map(Number);
    state.pickerYear = y;
    renderMonthPopover();
    pop.classList.remove('hidden');
    btn.classList.add('open');
  } else {
    closeMonthPopover();
  }
}

function closeMonthPopover() {
  document.getElementById('monthPickerPopover').classList.add('hidden');
  document.getElementById('monthPickerTrigger').classList.remove('open');
}

// === Custom Finlog Date & Time Picker ===
function setCustomDatetimeValue(isoStr) {
  const fallback = getCurrentLocalDatetime();
  const val = isoStr && isoStr.includes('T') ? isoStr : fallback;
  const [datePart, timePart] = val.split('T');
  const [y, m] = datePart.split('-').map(Number);
  const [hh, mm] = (timePart || '12:00').slice(0, 5).split(':');

  state.dtCalYear = y;
  state.dtCalMonth = m;
  state.dtSelectedDate = datePart;
  state.dtSelectedHour = String(hh || '12').padStart(2, '0');
  state.dtSelectedMinute = String(mm || '00').padStart(2, '0');

  syncDatetimeDom();
}

function syncDatetimeDom() {
  const combined = `${state.dtSelectedDate}T${state.dtSelectedHour}:${state.dtSelectedMinute}`;
  document.getElementById('expDatetime').value = combined;
  document.getElementById('dtDisplayDateText').textContent = formatKoreanFullDate(state.dtSelectedDate);
  document.getElementById('dtDisplayTimeText').textContent = `${state.dtSelectedHour}:${state.dtSelectedMinute}`;
  const preview = document.getElementById('dtPreviewFooterText');
  if (preview) {
    preview.textContent = `${formatKoreanFullDate(state.dtSelectedDate)} ${state.dtSelectedHour}:${state.dtSelectedMinute}`;
  }
  if (typeof updateInstallmentPreview === 'function') {
    updateInstallmentPreview();
  }
}

function renderCustomDtPopover() {
  const currYm = getCurrentYearMonth();
  const todayStr = getTodayDateStr();
  const [currY, currM] = currYm.split('-').map(Number);

  const calYm = `${state.dtCalYear}-${String(state.dtCalMonth).padStart(2, '0')}`;
  if (calYm > currYm) {
    state.dtCalYear = currY;
    state.dtCalMonth = currM;
  }

  const y = state.dtCalYear;
  const m = state.dtCalMonth;
  document.getElementById('calMonthYearTitle').textContent = `${y}년 ${m}월`;

  const calNextBtn = document.getElementById('calNextMonthBtn');
  if (calNextBtn) {
    const isAtOrAfterCurrentMonth = `${y}-${String(m).padStart(2, '0')}` >= currYm;
    calNextBtn.disabled = isAtOrAfterCurrentMonth;
    calNextBtn.classList.toggle('disabled', isAtOrAfterCurrentMonth);
  }

  const firstDay = new Date(y, m - 1, 1).getDay();
  const lastDate = new Date(y, m, 0).getDate();
  const prevLastDate = new Date(y, m - 1, 0).getDate();

  let daysHtml = '';
  for (let i = firstDay - 1; i >= 0; i--) {
    daysHtml += `<button type="button" class="cal-day-btn muted" disabled>${prevLastDate - i}</button>`;
  }

  for (let d = 1; d <= lastDate; d++) {
    const dateStr = `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    const isSelected = dateStr === state.dtSelectedDate;
    const isToday = dateStr === todayStr;
    const isFuture = dateStr > todayStr;
    daysHtml += `
      <button
        type="button"
        class="cal-day-btn ${isSelected ? 'selected' : ''} ${isToday ? 'today' : ''} ${isFuture ? 'disabled-future' : ''}"
        ${isFuture ? 'disabled title="미래 날짜는 선택할 수 없습니다"' : `onclick="pickCalendarDate('${dateStr}')"`}
      >
        ${d}
      </button>
    `;
  }

  document.getElementById('calDaysGrid').innerHTML = daysHtml;

  const hourList = document.getElementById('dtHourList');
  let hourHtml = '';
  for (let h = 0; h < 24; h++) {
    const hh = String(h).padStart(2, '0');
    const active = hh === state.dtSelectedHour;
    hourHtml += `<button type="button" class="dt-time-item ${active ? 'active' : ''}" onclick="pickCalendarHour('${hh}')">${hh}시</button>`;
  }
  hourList.innerHTML = hourHtml;

  const minList = document.getElementById('dtMinuteList');
  let minHtml = '';
  for (let min = 0; min < 60; min++) {
    const mm = String(min).padStart(2, '0');
    const active = mm === state.dtSelectedMinute;
    minHtml += `<button type="button" class="dt-time-item ${active ? 'active' : ''}" onclick="pickCalendarMinute('${mm}')">${mm}분</button>`;
  }
  minList.innerHTML = minHtml;

  syncDatetimeDom();
}

window.pickCalendarDate = function (dateStr) {
  if (dateStr > getTodayDateStr()) return;
  state.dtSelectedDate = dateStr;
  renderCustomDtPopover();
};

window.pickCalendarHour = function (hh) {
  state.dtSelectedHour = hh;
  renderCustomDtPopover();
};

window.pickCalendarMinute = function (mm) {
  state.dtSelectedMinute = mm;
  renderCustomDtPopover();
};

function toggleDtPopover() {
  const pop = document.getElementById('dtPickerPopover');
  const btn = document.getElementById('dtPickerTriggerBtn');
  if (pop.classList.contains('hidden')) {
    renderCustomDtPopover();
    pop.classList.remove('hidden');
    btn.classList.add('open');
    setTimeout(() => {
      const activeH = document.querySelector('#dtHourList .dt-time-item.active');
      const activeM = document.querySelector('#dtMinuteList .dt-time-item.active');
      if (activeH) activeH.scrollIntoView({ block: 'center' });
      if (activeM) activeM.scrollIntoView({ block: 'center' });
    }, 20);
  } else {
    closeDtPopover();
  }
}

function closeDtPopover() {
  document.getElementById('dtPickerPopover').classList.add('hidden');
  document.getElementById('dtPickerTriggerBtn').classList.remove('open');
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
    .filter((e) => e.category1 === '저축')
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

// Populate 분류 & 상세분류 selects in form and filter
function populateCategorySelects(preserveSelection = true) {
  const expCat1 = document.getElementById('expCategory1');
  const filterCat1 = document.getElementById('filterCategory1');

  const prevExpCat1 = preserveSelection ? expCat1.value : '';
  const prevFilterCat1 = preserveSelection ? filterCat1.value : 'ALL';

  const cat1Keys = Object.keys(state.categories);

  expCat1.innerHTML = cat1Keys
    .map((c1) => `<option value="${escapeHtml(c1)}">${escapeHtml(c1)}</option>`)
    .join('');

  if (prevExpCat1 && cat1Keys.includes(prevExpCat1)) {
    expCat1.value = prevExpCat1;
  }

  filterCat1.innerHTML =
    `<option value="ALL">전체 분류</option>` +
    cat1Keys.map((c1) => `<option value="${escapeHtml(c1)}">${escapeHtml(c1)}</option>`).join('');

  if (prevFilterCat1 && (prevFilterCat1 === 'ALL' || cat1Keys.includes(prevFilterCat1))) {
    filterCat1.value = prevFilterCat1;
  }

  updateExpCategory2Options();
  updateFilterCategory2Options();
  toggleSavingLinkBanner();
  syncAllCustomSelects();
}

function updateExpCategory2Options(selectedCat2 = '') {
  const c1 = document.getElementById('expCategory1').value;
  const expCat2 = document.getElementById('expCategory2');
  const subList =
    state.categories[c1] && state.categories[c1].length > 0 ? state.categories[c1] : ['기타'];

  expCat2.innerHTML = subList
    .map((c2) => `<option value="${escapeHtml(c2)}">${escapeHtml(c2)}</option>`)
    .join('');

  if (selectedCat2 && subList.includes(selectedCat2)) {
    expCat2.value = selectedCat2;
  }

  if (c1 === '저축') {
    autoMatchAccountBySubcategory(expCat2.value);
  }
  syncAllCustomSelects();
}

function autoMatchAccountBySubcategory(subcat) {
  const sel = document.getElementById('expLinkedAsset');
  if (!sel || state.assets.length === 0) return;
  const matching = state.assets.find((a) => a.type === subcat || a.name.includes(subcat));
  if (matching) {
    sel.value = matching.id;
  } else if (!sel.value && state.assets[0]) {
    sel.value = state.assets[0].id;
  }
  syncAllCustomSelects();
}

function updateFilterCategory2Options() {
  const c1 = document.getElementById('filterCategory1').value;
  const filterCat2 = document.getElementById('filterCategory2');
  const prevVal = filterCat2.value;

  const subSet = new Set();
  if (c1 === 'ALL') {
    Object.values(state.categories).forEach((arr) => arr.forEach((item) => subSet.add(item)));
  } else {
    (state.categories[c1] || []).forEach((item) => subSet.add(item));
  }

  const subArr = Array.from(subSet);
  filterCat2.innerHTML =
    `<option value="ALL">전체 상세분류</option>` +
    subArr.map((c2) => `<option value="${escapeHtml(c2)}">${escapeHtml(c2)}</option>`).join('');

  if (subArr.includes(prevVal)) {
    filterCat2.value = prevVal;
  } else {
    filterCat2.value = 'ALL';
  }
  syncAllCustomSelects();
}

function getSelectedInstallmentMonths() {
  const c1 = document.getElementById('expCategory1')?.value || '';
  const instCheck = document.getElementById('expInstallmentCheck');
  const instSel = document.getElementById('expInstallmentMonths');
  if (c1 === '저축' || !instCheck?.checked) return 1;
  return Math.max(2, Number(instSel?.value || 2));
}

function toggleSavingLinkBanner() {
  const c1 = document.getElementById('expCategory1').value;
  const box = document.getElementById('savingAssetLinkBox');
  const instGroup = document.getElementById('expInstallmentGroup');
  const rowEl = document.getElementById('expAmountInstallmentRow');
  const instCheck = document.getElementById('expInstallmentCheck');
  const instSel = document.getElementById('expInstallmentMonths');
  if (c1 === '저축') {
    box.classList.remove('hidden');
    if (instGroup) instGroup.classList.add('hidden');
    if (rowEl) rowEl.classList.add('saving-mode');
    if (instCheck) instCheck.checked = false;
    if (instSel) {
      instSel.value = '2';
      instSel.disabled = true;
    }
    populateLinkedAssetSelect();
    autoMatchAccountBySubcategory(document.getElementById('expCategory2').value);
  } else {
    box.classList.add('hidden');
    if (instGroup) instGroup.classList.remove('hidden');
    if (rowEl) rowEl.classList.remove('saving-mode');
  }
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
  const isEnabled = c1 !== '저축' && Boolean(instCheck?.checked);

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

function populateLinkedAssetSelect(selectedId = '') {
  const sel = document.getElementById('expLinkedAsset');
  const prev = selectedId || sel.value;
  const accMap = getAccountAccumulationMap();

  if (state.assets.length === 0) {
    sel.innerHTML = `<option value="">등록된 계좌 없음 (＋ 새 계좌 클릭)</option>`;
    syncAllCustomSelects();
    return;
  }

  sel.innerHTML =
    state.assets
      .map((a) => {
        const info = accMap[a.id];
        const totalTxt = info ? formatKRW(info.totalAmount) : '0원';
        return `<option value="${escapeHtml(a.id)}">${escapeHtml(a.name)} [${escapeHtml(a.type)}] · ${totalTxt}</option>`;
      })
      .join('') +
    `<option value="">계좌 미지정</option>`;

  if (prev && state.assets.some((a) => a.id === prev)) {
    sel.value = prev;
  } else if (state.assets[0]) {
    sel.value = state.assets[0].id;
  }
  syncAllCustomSelects();
}

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function escapeJsArg(str) {
  return String(str ?? '')
    .replace(/\\/g, '\\\\')
    .replace(/'/g, "\\'")
    .replace(/"/g, '&quot;');
}

// Render everything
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
  renderExpenseDonutDashboard(ym);
  renderCategoryIconFilterBar(ym);
  renderExpenseList(ym);
  renderAnalyticsTab(ym, prevYm);
  renderAssetsTab();
  renderCategoryManager();
  syncAllCustomSelects();
}

function getMonthExpenses(ym) {
  return state.expenses.filter((e) => (e.datetime || '').slice(0, 7) === ym);
}

// 1. Glance Summary inside '지출 요약' (1. 전월 대비 당월 소비 변화 · 2. 목표 대비 당월 소비 진행률)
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

  // Card 1: 1. 전월 대비 당월 소비 변화
  const momTitleEl = document.getElementById('glanceMomTitle');
  const momBadgeEl = document.getElementById('glanceMomBadge');
  const momCurrValEl = document.getElementById('glanceMomCurrVal');
  const momPrevTxtEl = document.getElementById('glanceMomPrevTxt');
  const momSubTxtEl = document.getElementById('glanceMomSubTxt');

  if (momTitleEl) {
    momTitleEl.textContent = isConsumeOnly ? '전월 대비 순수 소비' : '전월 대비 당월 소비';
  }
  if (momCurrValEl) {
    momCurrValEl.textContent = formatKRW(focusCurr);
  }
  if (momPrevTxtEl) {
    momPrevTxtEl.textContent = `전월 ${formatKRW(focusPrev)}`;
  }

  const currDays = getDaysInMonth(ym);
  const dailyAvg = Math.round(focusCurr / currDays);
  const breakdownHint =
    !isConsumeOnly && currSaving > 0
      ? `소비 ${formatKRW(currConsume)} · 저축 ${formatKRW(currSaving)}`
      : `일평균 ${formatKRW(dailyAvg)}`;

  if (momBadgeEl && momSubTxtEl) {
    momBadgeEl.className = 'glance-status-pill';
    if (focusPrev === 0 && focusCurr === 0) {
      momBadgeEl.classList.add('same');
      momBadgeEl.textContent = '변동 없음';
      momSubTxtEl.textContent = '전월 및 당월 지출 내역 없음';
    } else if (focusPrev === 0) {
      momBadgeEl.classList.add('same');
      momBadgeEl.textContent = '신규';
      momSubTxtEl.textContent = `전월 내역 없음 · ${breakdownHint}`;
    } else {
      const diff = focusCurr - focusPrev;
      const diffPct = Math.round((diff / focusPrev) * 1000) / 10;
      if (diff > 0) {
        momBadgeEl.classList.add('up');
        momBadgeEl.textContent = `▲ ${Math.abs(diffPct)}% (+${formatKRW(Math.abs(diff))})`;
        momSubTxtEl.textContent = `전월보다 ${formatKRW(Math.abs(diff))} 증가 · ${breakdownHint}`;
      } else if (diff < 0) {
        momBadgeEl.classList.add('down');
        momBadgeEl.textContent = `▼ ${Math.abs(diffPct)}% (-${formatKRW(Math.abs(diff))})`;
        momSubTxtEl.textContent = `전월보다 ${formatKRW(Math.abs(diff))} 절감 · ${breakdownHint}`;
      } else {
        momBadgeEl.classList.add('same');
        momBadgeEl.textContent = '전월 동일 (0%)';
        momSubTxtEl.textContent = `전월 지출액과 동일 · ${breakdownHint}`;
      }
    }
  }

  // Card 2: 2. 목표 대비 당월 소비 진행률
  const targetTitleEl = document.getElementById('glanceTargetTitle');
  const targetBadgeEl = document.getElementById('glanceTargetBadge');
  const targetCurrValEl = document.getElementById('glanceTargetCurrVal');
  const targetTotalTxtEl = document.getElementById('glanceTargetTotalTxt');
  const targetBarEl = document.getElementById('glanceTargetBar');
  const targetFillEl = document.getElementById('glanceTargetFill');
  const targetSubTxtEl = document.getElementById('glanceTargetSubTxt');

  const focusTarget = isConsumeOnly ? consumeTarget : totalTarget;
  // If user didn't set a saving budget, compare pure consumption against consumption target
  const targetCompareSpent =
    !isConsumeOnly && savingTarget === 0 ? currConsume : focusCurr;

  if (targetTitleEl) {
    targetTitleEl.textContent = '목표 대비 당월 소비';
  }

  if (focusTarget > 0) {
    const targetPct = Math.round((targetCompareSpent / focusTarget) * 1000) / 10;
    const remain = focusTarget - targetCompareSpent;
    const statusCls = targetPct > 100 ? 'over' : targetPct >= 80 ? 'warn' : 'ok';

    if (targetBadgeEl) {
      targetBadgeEl.className = `glance-status-pill ${statusCls}`;
      targetBadgeEl.textContent = `목표의 ${targetPct}%`;
    }
    if (targetCurrValEl) targetCurrValEl.textContent = formatKRW(targetCompareSpent);
    if (targetTotalTxtEl) targetTotalTxtEl.textContent = `/ 목표 ${formatKRW(focusTarget)}`;
    if (targetBarEl && targetFillEl) {
      targetBarEl.classList.remove('hidden');
      targetFillEl.className = `glance-target-fill ${statusCls}`;
      targetFillEl.style.width = `${Math.min(100, Math.max(0, Math.round(targetPct)))}%`;
    }
    if (targetSubTxtEl) {
      targetSubTxtEl.textContent =
        remain >= 0
          ? `잔여 예산 ${formatKRW(remain)} 여유`
          : `목표 예산보다 +${formatKRW(Math.abs(remain))} 초과`;
    }
  } else {
    if (targetBadgeEl) {
      targetBadgeEl.className = 'glance-status-pill same';
      targetBadgeEl.textContent = '목표 미설정';
    }
    if (targetCurrValEl) targetCurrValEl.textContent = formatKRW(currConsume);
    if (targetTotalTxtEl) targetTotalTxtEl.textContent = '/ 목표 미설정';
    if (targetBarEl) targetBarEl.classList.add('hidden');
    if (targetSubTxtEl) {
      targetSubTxtEl.textContent = '클릭하여 카테고리별 월 목표 금액을 설정해보세요';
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
            ? `<button type="button" class="inst-overview-jump-btn" onclick="selectMonthFromPopover('${nextYm}')">다음 달 예정 할부 보기 →</button>`
            : ''
        }
      `;
    } else {
      instBannerEl.classList.add('hidden');
      instBannerEl.innerHTML = '';
    }
  }
}

function updateDiffBadge(el, curr, prev) {
  if (!el) return;
  el.classList.remove('up', 'down');
  if (prev === 0 && curr === 0) {
    el.textContent = '0%';
    return;
  }
  if (prev === 0) {
    el.textContent = 'NEW';
    return;
  }
  const diff = curr - prev;
  const pct = Math.round((diff / prev) * 1000) / 10;
  if (diff > 0) {
    el.classList.add('up');
    el.textContent = `▲ ${Math.abs(pct)}%`;
  } else if (diff < 0) {
    el.classList.add('down');
    el.textContent = `▼ ${Math.abs(pct)}%`;
  } else {
    el.textContent = '0%';
  }
}

// Visual Category Icon Filter Strip (Synced with '전체 / 소비만' scope)
function renderCategoryIconFilterBar(ym) {
  const bar = document.getElementById('categoryIconFilterBar');
  if (!bar) return;

  const currentC1 = document.getElementById('filterCategory1').value;
  const monthExps = getMonthExpenses(ym);
  const isConsumeOnly = state.analyticsScope === 'consume';
  const scopeExps = isConsumeOnly ? monthExps.filter((e) => e.category1 !== '저축') : monthExps;

  const countMap = {};
  monthExps.forEach((e) => {
    countMap[e.category1] = (countMap[e.category1] || 0) + 1;
  });

  const catKeys = Object.keys(state.categories);

  let html = `
    <button type="button" class="cat-filter-chip ${currentC1 === 'ALL' ? 'active' : ''}" onclick="selectCategoryFilterChip('ALL')">
      <span class="chip-svg-wrap" style="background:#eef2ff; color:#4f46e5;">${ACTION_SVGS.allGrid}</span>
      <span>${isConsumeOnly ? '전체(소비)' : '전체'}</span>
      <span style="opacity:0.75; font-size:11.5px;">${scopeExps.length}</span>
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

window.switchExpenseDonutMode = function (mode) {
  state.expDonutViewMode = mode === 'sub' ? 'sub' : 'main';
  const mainPane = document.getElementById('expMainDonutPane');
  const subPane = document.getElementById('expSubDonutPane');
  const mainBtn = document.getElementById('expDonutMainModeBtn');
  const subBtn = document.getElementById('expDonutSubModeBtn');

  const isSub = state.expDonutViewMode === 'sub';
  if (mainPane) mainPane.classList.toggle('hidden', isSub);
  if (subPane) subPane.classList.toggle('hidden', !isSub);
  if (mainBtn) mainBtn.classList.toggle('active', !isSub);
  if (subBtn) subBtn.classList.toggle('active', isSub);

  renderExpenseDonutDashboard(state.selectedMonth);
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
  renderPerCategorySubCharts(scopeExpsCurr);
}

window.openBudgetModal = function (focusCat1 = '') {
  renderBudgetModalInputs(focusCat1);
  const modal = document.getElementById('budgetModal');
  if (modal) modal.classList.remove('hidden');
};

function closeBudgetModal() {
  const modal = document.getElementById('budgetModal');
  if (modal) modal.classList.add('hidden');
}

function renderBudgetModalInputs(focusCat1 = '') {
  const listEl = document.getElementById('budgetCategoryInputsList');
  if (!listEl) return;

  const currExps = getMonthExpenses(state.selectedMonth);
  const prevExps = getMonthExpenses(getPrevMonth(state.selectedMonth));

  const currMap = {};
  currExps.forEach((e) => {
    currMap[e.category1] = (currMap[e.category1] || 0) + Number(e.amount || 0);
  });

  const prevMap = {};
  prevExps.forEach((e) => {
    prevMap[e.category1] = (prevMap[e.category1] || 0) + Number(e.amount || 0);
  });

  const catKeys = Object.keys(state.categories || {});
  const budgets = state.budgets || {};

  listEl.innerHTML = catKeys
    .map((cat1, idx) => {
      const val = Number(budgets[cat1] || 0);
      const currAmt = Math.round(currMap[cat1] || 0);
      const prevAmt = Math.round(prevMap[cat1] || 0);
      const inputId = `budgetInput-${idx}`;

      return `
        <div class="budget-input-row" data-cat1="${escapeHtml(cat1)}">
          <div class="budget-input-cat">
            ${renderCatAvatarHtml(cat1, 'sm')}
            <div class="budget-input-cat-meta">
              <strong>${escapeHtml(cat1)}</strong>
              <small>당월 ${formatKRW(currAmt)} · 전월 ${formatKRW(prevAmt)}</small>
            </div>
          </div>
          <div class="budget-input-controls">
            <div class="budget-input-field-wrap">
              <input
                type="text"
                inputmode="numeric"
                id="${inputId}"
                class="budget-cat-input"
                data-cat1="${escapeHtml(cat1)}"
                placeholder="미설정 (0)"
                value="${val > 0 ? formatCommaNumber(val) : ''}"
              />
              <span class="budget-unit">원</span>
            </div>
            <div class="budget-quick-Step-btns">
              <button type="button" class="chip-btn" onclick="adjustBudgetInput('${inputId}', 50000)">+5만</button>
              <button type="button" class="chip-btn" onclick="adjustBudgetInput('${inputId}', 100000)">+10만</button>
              <button type="button" class="chip-btn reset" onclick="adjustBudgetInput('${inputId}', 0, true)">해제</button>
            </div>
          </div>
        </div>
      `;
    })
    .join('');

  listEl.querySelectorAll('.budget-cat-input').forEach((inp) => {
    bindCommaAmountInput(inp);
    inp.addEventListener('input', updateBudgetModalTotalSum);
  });

  updateBudgetModalTotalSum();

  if (focusCat1) {
    setTimeout(() => {
      const targetInp = Array.from(listEl.querySelectorAll('.budget-cat-input')).find(
        (el) => el.dataset.cat1 === focusCat1
      );
      if (targetInp) {
        targetInp.focus();
        targetInp.select();
      }
    }, 40);
  }
}

function updateBudgetModalTotalSum() {
  const sumEl = document.getElementById('budgetModalTotalSum');
  if (!sumEl) return;
  let total = 0;
  document.querySelectorAll('#budgetCategoryInputsList .budget-cat-input').forEach((inp) => {
    total += parseCommaNumber(inp.value);
  });
  sumEl.textContent = formatKRW(total);
}

window.adjustBudgetInput = function (inputId, delta, isClear = false) {
  const inp = document.getElementById(inputId);
  if (!inp) return;
  if (isClear) {
    inp.value = '';
  } else {
    const cur = parseCommaNumber(inp.value);
    inp.value = formatCommaNumber(cur + delta);
  }
  updateBudgetModalTotalSum();
};

function fillPrevMonthBudgets() {
  const prevExps = getMonthExpenses(getPrevMonth(state.selectedMonth));
  const prevMap = {};
  prevExps.forEach((e) => {
    prevMap[e.category1] = (prevMap[e.category1] || 0) + Number(e.amount || 0);
  });
  document.querySelectorAll('#budgetCategoryInputsList .budget-cat-input').forEach((inp) => {
    const c1 = inp.dataset.cat1;
    const amt = Math.round(prevMap[c1] || 0);
    inp.value = amt > 0 ? formatCommaNumber(amt) : '';
  });
  updateBudgetModalTotalSum();
  showToast('전월 카테고리 지출액으로 채웠습니다.');
}

function clearAllBudgets() {
  document.querySelectorAll('#budgetCategoryInputsList .budget-cat-input').forEach((inp) => {
    inp.value = '';
  });
  updateBudgetModalTotalSum();
}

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
                ? `<span class="installment-badge-inline">할부 ${instMonths}개월 (${instCurrent}/${instMonths}회차)</span>`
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
            <span>·</span>
            <span>${escapeHtml(formatShortDatetime(e.datetime))}</span>
            ${
              isInstallment
                ? `<span>·</span><span class="feed-inst-total">총 ${formatKRW(instTotal)}</span>`
                : ''
            }
            ${e.memo ? `<span>·</span><span class="feed-memo">${escapeHtml(e.memo)}</span>` : ''}
          </div>
        </div>
      </div>

      <div class="feed-right">
        <span class="row-edit-cue">수정</span>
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
  const searchInp = document.getElementById('searchExpenseInput');
  if (c1) c1.value = 'ALL';
  if (c2) c2.value = 'ALL';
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
        <button type="button" class="filter-reset-btn" onclick="resetExpenseFilters()">필터 초기화 ✕</button>
      `;
    } else {
      noticeBar.classList.add('hidden');
      noticeBar.innerHTML = '';
    }
  }

  let list = getMonthExpenses(ym);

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
  if (keyword) {
    list = list.filter((e) => {
      const accName = e.linkedAssetId ? assetMap.get(e.linkedAssetId) || '' : '';
      const ownerLabel = e._ownerLabel || e.paidBy || '';
      return (
        (e.title || '').toLowerCase().includes(keyword) ||
        (e.place || '').toLowerCase().includes(keyword) ||
        (e.memo || '').toLowerCase().includes(keyword) ||
        (e.category1 || '').toLowerCase().includes(keyword) ||
        (e.category2 || '').toLowerCase().includes(keyword) ||
        ownerLabel.toLowerCase().includes(keyword) ||
        accName.toLowerCase().includes(keyword)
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

  const monthSet = new Set(months);
  const matchingExps = state.expenses.filter((e) => monthSet.has((e.datetime || '').slice(0, 7)));
  const activeMonthsSet = new Set(matchingExps.map((e) => (e.datetime || '').slice(0, 7)));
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
    container.innerHTML = `<div style="text-align:center; padding:48px 20px; color:#94a3b8;">비교할 지출 데이터가 없습니다.</div>`;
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

function formatMomDiffMeta(currAmt, prevAmt) {
  if (prevAmt === 0 && currAmt === 0) {
    return { text: '0%', ratioText: '전월 0원', cls: 'same' };
  }
  if (prevAmt === 0) {
    return { text: 'NEW', ratioText: '전월 0원', cls: 'new' };
  }
  const diff = currAmt - prevAmt;
  const diffPct = Math.round((diff / prevAmt) * 1000) / 10;
  const usageRatio = Math.round((currAmt / prevAmt) * 1000) / 10;
  if (diff > 0) {
    return {
      text: `▲${Math.abs(diffPct)}%`,
      ratioText: `전월 ${usageRatio}% (${formatKRW(prevAmt)})`,
      cls: 'up'
    };
  }
  if (diff < 0) {
    return {
      text: `▼${Math.abs(diffPct)}%`,
      ratioText: `전월 ${usageRatio}% (${formatKRW(prevAmt)})`,
      cls: 'down'
    };
  }
  return {
    text: '동일',
    ratioText: `전월 100% (${formatKRW(prevAmt)})`,
    cls: 'same'
  };
}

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

  const sorted = Array.from(catSet)
    .map((cat1) => {
      const currAmt = Math.round(map[cat1]?.amount || 0);
      const currCount = map[cat1]?.count || 0;
      const prevAmt = Math.round(prevMap[cat1]?.amount || 0);
      const budgetAmt = Math.round(Number((state.budgets && state.budgets[cat1]) || 0));
      const budgetPct = budgetAmt > 0 ? Math.round((currAmt / budgetAmt) * 100) : null;
      return {
        cat1,
        amount: currAmt,
        prevAmount: prevAmt,
        budgetAmt,
        budgetPct,
        count: currCount,
        pct: total > 0 ? Math.round((currAmt / total) * 1000) / 10 : 0
      };
    })
    .filter((i) => i.amount > 0 || i.budgetAmt > 0 || i.prevAmount > 0)
    .sort((a, b) => b.amount - a.amount || b.budgetAmt - a.budgetAmt || b.prevAmount - a.prevAmount);

  const donutItems = sorted.filter((i) => i.amount > 0);

  const activeFilterC1 = document.getElementById('filterCategory1')?.value || 'ALL';
  const centerLabelEl = document.getElementById('cat1DonutCenterLabel');
  const centerValueEl = document.getElementById('cat1DonutCenterValue');
  const centerCountEl = document.getElementById('cat1DonutCenterCount');

  if (activeFilterC1 !== 'ALL' && (map[activeFilterC1] || state.categories[activeFilterC1])) {
    const selInfo = map[activeFilterC1] || { amount: 0, count: 0 };
    const selPct = total > 0 ? Math.round((selInfo.amount / total) * 1000) / 10 : 0;
    if (centerLabelEl) centerLabelEl.textContent = `${activeFilterC1} (${selPct}%)`;
    if (centerValueEl) centerValueEl.textContent = formatKRW(selInfo.amount);
    if (centerCountEl) centerCountEl.textContent = `${selInfo.count}건`;
  } else {
    if (centerLabelEl) {
      centerLabelEl.textContent = isConsumeOnly ? '순수 소비' : '전체 지출';
    }
    if (centerValueEl) centerValueEl.textContent = formatKRW(total);
    if (centerCountEl) centerCountEl.textContent = `총 ${exps.length}건`;
  }

  const listEl = document.getElementById('cat1BreakdownList');
  if (sorted.length === 0) {
    listEl.innerHTML = `<div style="color:#94a3b8; font-size:13px; padding:16px;">지출 내역 및 설정된 목표가 없습니다</div>`;
  } else {
    listEl.innerHTML = sorted
      .map((item) => {
        const isActive = activeFilterC1 === item.cat1;
        const theme = getCategoryTheme(item.cat1);

        // 1) 전월 대비 증감 텍스트 (한 줄 콤팩트)
        let momPillHtml = '';
        if (item.prevAmount === 0 && item.amount === 0) {
          momPillHtml = `<span class="cat-glance-mom same">전월 0원</span>`;
        } else if (item.prevAmount === 0) {
          momPillHtml = `<span class="cat-glance-mom same">전월 0원 (신규)</span>`;
        } else {
          const diff = item.amount - item.prevAmount;
          const diffPct = Math.round((diff / item.prevAmount) * 100);
          if (diff > 0) {
            momPillHtml = `<span class="cat-glance-mom up">전월비 ▲${Math.abs(diffPct)}% (+${formatKRW(Math.abs(diff))})</span>`;
          } else if (diff < 0) {
            momPillHtml = `<span class="cat-glance-mom down">전월비 ▼${Math.abs(diffPct)}% (-${formatKRW(Math.abs(diff))})</span>`;
          } else {
            momPillHtml = `<span class="cat-glance-mom same">전월 동일</span>`;
          }
        }

        // 2) 목표 대비 진행률 바 차트 (목표 설정된 카테고리에만 바 표시)
        const budgetStatusCls =
          item.budgetPct !== null
            ? item.budgetPct > 100
              ? 'over'
              : item.budgetPct >= 80
              ? 'warn'
              : 'ok'
            : '';

        const targetRowHtml =
          item.budgetAmt > 0 && item.budgetPct !== null
            ? `
              <div class="cat-target-progress-row">
                <div class="breakdown-mini-bar" title="목표 ${formatKRW(item.budgetAmt)} 대비 ${item.budgetPct}% 사용">
                  <div class="breakdown-mini-fill ${budgetStatusCls}" style="width:${Math.min(100, Math.max(0, item.budgetPct))}%;"></div>
                </div>
                <div class="cat-target-meta-line">
                  <span>목표 ${formatKRW(item.budgetAmt)} 중 <strong class="target-pct-txt ${budgetStatusCls}">${item.budgetPct}%</strong></span>
                  <span class="target-remain-txt ${budgetStatusCls}">
                    ${item.amount <= item.budgetAmt ? `잔여 ${formatKRW(item.budgetAmt - item.amount)}` : `초과 +${formatKRW(item.amount - item.budgetAmt)}`}
                  </span>
                </div>
              </div>
            `
            : '';

        return `
          <div
            class="breakdown-item clickable ${isActive ? 'active' : ''}"
            onclick="toggleDonutCategoryFilter('${escapeJsArg(item.cat1)}')"
            title="클릭하여 '${escapeHtml(item.cat1)}' 내역 필터링"
          >
            <div class="breakdown-item-main">
              <div class="breakdown-left">
                ${renderCatAvatarHtml(item.cat1, 'sm')}
                <div class="breakdown-cat-texts">
                  <div class="breakdown-cat-title-line">
                    <strong>${escapeHtml(item.cat1)}</strong>
                    <span class="breakdown-pct" style="color:${theme.color};">${item.pct}%</span>
                  </div>
                </div>
              </div>
              <div class="breakdown-right-stack">
                <span class="breakdown-curr-amt">${formatKRW(item.amount)}</span>
                ${momPillHtml}
              </div>
            </div>
            ${targetRowHtml}
          </div>
        `;
      })
      .join('');
  }

  const canvasEl = document.getElementById('cat1PieChart');
  if (!canvasEl) return;
  const ctx = canvasEl.getContext('2d');
  if (cat1PieChartInstance) cat1PieChartInstance.destroy();

  cat1PieChartInstance = new Chart(ctx, {
    type: 'doughnut',
    data: {
      labels: donutItems.length ? donutItems.map((i) => i.cat1) : ['없음'],
      datasets: [
        {
          data: donutItems.length ? donutItems.map((i) => i.amount) : [1],
          backgroundColor: donutItems.length
            ? donutItems.map((i) => {
                const col = getCategoryTheme(i.cat1).color;
                if (activeFilterC1 !== 'ALL' && activeFilterC1 !== i.cat1) {
                  return col + '40';
                }
                return col;
              })
            : ['#e2e8f0'],
          borderWidth: 2.5,
          borderColor: '#ffffff',
          hoverOffset: 6
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      cutout: '66%',
      onClick: (_evt, elements) => {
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
      },
      plugins: {
        legend: { display: false },
        tooltip: {
          callbacks: {
            label: (context) => {
              if (!donutItems.length) return '지출 없음';
              const item = donutItems[context.dataIndex];
              const targetTxt = item.budgetPct !== null ? ` · 목표 ${item.budgetPct}%` : '';
              return ` ${item.cat1}: ${formatKRW(item.amount)} (비중 ${item.pct}%${targetTxt})`;
            }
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
        .sort((a, b) => b.amount - a.amount)
    }))
    .sort((a, b) => b.total - a.total);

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
          return `
            <div class="subcat-mini-row">
              <div class="breakdown-left">
                <span class="color-dot" style="background:${color}"></span>
                <strong>${escapeHtml(sub.cat2)}</strong>
              </div>
              <div class="breakdown-right">
                <span style="font-weight:700;">${formatKRW(sub.amount)}</span>
                <span class="breakdown-pct">${sub.pctInGroup}%</span>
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
            borderColor: '#ffffff'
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
    boardEl.innerHTML = `<div style="text-align:center; padding:32px; color:#94a3b8;">비교할 지출 데이터가 없습니다.</div>`;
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

// 4. Assets Accumulation Tab (Account-by-Account Accumulation & Share %)
function renderAssetsTab() {
  const allSavingExpenses = state.expenses
    .filter((e) => e.category1 === '저축')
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
      initialAmount: 0,
      savingSum: unlinkedSavingSum,
      amount: unlinkedSavingSum,
      monthSavingSum: 0,
      pct,
      color: '#94a3b8'
    });
  }

  // Render Top Hero Multi-Account Share Bar & Legend
  const shareBarEl = document.getElementById('heroAccountShareBar');
  const shareLegendEl = document.getElementById('heroAccountShareLegend');

  const nonZeroEntries = [...shareEntries].filter((e) => e.amount > 0).sort((a, b) => b.amount - a.amount);

  if (nonZeroEntries.length === 0) {
    shareBarEl.innerHTML = `<div class="hero-share-seg" style="width:100%; background:#e2e8f0;"></div>`;
    shareLegendEl.innerHTML = `<span style="color:#94a3b8;">저축 내역 없음</span>`;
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
          <span style="color:#4f46e5; font-weight:700;">${item.pct}%</span>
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

      return `
        <div class="account-card-rich ${isSelected ? 'selected' : ''}" style="${isUnlinked ? 'border-style:dashed;' : ''}" onclick="selectAccountFilter('${escapeJsArg(item.id)}')">
          <div class="account-card-head">
            <div class="account-head-left">
              <div class="cat-svg-avatar sm" style="background:${item.color}18; color:${item.color};">
                ${ACTION_SVGS.bank}
              </div>
              <div>
                <div style="display:flex; align-items:center; gap:6px;">
                  <span class="asset-item-name">${escapeHtml(item.name)}</span>
                  <span class="kpi-badge">${escapeHtml(item.type)}</span>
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
            <span style="font-size:12.5px; font-weight:600; color:#475569;">현재 계좌 총액</span>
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
                  <strong>달성 ${item.goalPct}% ${item.amount >= item.targetAmount ? '🎉' : `(잔여 ${formatKRW(Math.max(0, item.targetAmount - item.amount))})`}</strong>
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
    cardsHtml = `<div style="padding:24px; text-align:center; color:#94a3b8; grid-column: 1 / -1;">저축 계좌를 추가해보세요</div>`;
  }
  cardsContainer.innerHTML = cardsHtml;

  renderAccountFilteredSavingsTable(savingExpenses, accMap, unlinkedSavingSum, totalSavingAsset);
  renderAccountSharePieChart(shareEntries, totalSavingAsset);
  renderAssetGrowthChart(allSavingExpenses, totalInitialAsset);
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

  state.assets.forEach((a) => {
    const info = accMap[a.id];
    const pct = totalSavingAsset > 0 ? Math.round((info.totalAmount / totalSavingAsset) * 1000) / 10 : 0;
    const active = state.selectedAccountFilter === a.id;
    pillsHtml += `
      <button type="button" class="acc-pill-btn ${active ? 'active' : ''}" onclick="selectAccountFilter('${escapeJsArg(a.id)}')">
        ${escapeHtml(a.name)} (${pct}%)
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
    bannerEl.innerHTML = `
      <div><strong>전체 저축 자산</strong></div>
      <div style="font-weight:800; color:#059669;">${formatKRW(totalSavingAsset)} (100%)</div>
    `;
  } else if (state.selectedAccountFilter === 'UNLINKED') {
    filteredRecords = savingExpenses.filter((e) => !e.linkedAssetId || !accMap[e.linkedAssetId]);
    const pct = totalSavingAsset > 0 ? Math.round((unlinkedSavingSum / totalSavingAsset) * 1000) / 10 : 0;
    bannerEl.innerHTML = `
      <div><strong>미지정 저축</strong></div>
      <div style="font-weight:800; color:#059669;">${formatKRW(unlinkedSavingSum)} (${pct}%)</div>
    `;
  } else {
    const info = accMap[state.selectedAccountFilter];
    const pct = totalSavingAsset > 0 ? Math.round((info.totalAmount / totalSavingAsset) * 1000) / 10 : 0;
    filteredRecords = savingExpenses.filter((e) => e.linkedAssetId === state.selectedAccountFilter);
    bannerEl.innerHTML = `
      <div>
        <strong>${escapeHtml(info.asset.name)}</strong>
        <span style="color:#64748b; margin-left:6px;">시작 전 ${formatKRW(info.initialAmount)} + 저축 ${formatKRW(info.savingSum)}</span>
      </div>
      <div style="font-weight:800; color:#4f46e5;">${formatKRW(info.totalAmount)} (${pct}%)</div>
    `;
  }

  const savingTbody = document.getElementById('savingRecordsTableBody');
  if (filteredRecords.length === 0) {
    savingTbody.innerHTML = `<tr><td colspan="4" class="text-center" style="padding:24px; color:#94a3b8;">내역 없음</td></tr>`;
  } else {
    savingTbody.innerHTML = filteredRecords
      .map((e) => {
        const linkedName =
          e.linkedAssetId && assetNameMap.has(e.linkedAssetId)
            ? assetNameMap.get(e.linkedAssetId)
            : '미지정';
        const ownerKeyArg = escapeJsArg(e._ownerKey || state.currentUser);
        return `
          <tr class="clickable-row" style="cursor:pointer;" onclick="startEditExpense('${escapeJsArg(e.id)}', '${ownerKeyArg}')" title="클릭하여 저축 내역 수정">
            <td style="font-size:12px; color:#64748b; white-space:nowrap;">${escapeHtml(formatShortDatetime(e.datetime))}</td>
            <td>
              <div style="font-weight:700;">${escapeHtml(e.title)}</div>
              <div style="font-size:11.5px; color:#94a3b8;">${escapeHtml(e.category2)}</div>
            </td>
            <td><span class="account-badge-inline">${ACTION_SVGS.bank}<span>${escapeHtml(linkedName)}</span></span></td>
            <td class="text-right" style="font-weight:800; color:#059669;">+${formatKRW(e.amount)}</td>
          </tr>
        `;
      })
      .join('');
  }
}

function renderAccountSharePieChart(shareEntries, totalSavingAsset) {
  const sorted = [...shareEntries].sort((a, b) => b.amount - a.amount);
  const listEl = document.getElementById('accountShareBreakdownList');

  if (sorted.length === 0 || totalSavingAsset === 0) {
    listEl.innerHTML = `<div style="color:#94a3b8; font-size:13px; padding:16px;">내역 없음</div>`;
  } else {
    listEl.innerHTML = sorted
      .map(
        (item) => `
        <div class="breakdown-item" style="cursor:pointer;" onclick="selectAccountFilter('${escapeJsArg(item.id)}')">
          <div class="breakdown-left">
            <span class="color-dot" style="background:${item.color}"></span>
            <strong>${escapeHtml(item.name)}</strong>
          </div>
          <div class="breakdown-right">
            <span style="font-weight:700;">${formatKRW(item.amount)}</span>
            <span class="breakdown-pct">${item.pct}%</span>
          </div>
        </div>
      `
      )
      .join('');
  }

  const ctx = document.getElementById('accountSharePieChart').getContext('2d');
  if (accountSharePieChartInstance) accountSharePieChartInstance.destroy();

  const hasData = sorted.some((s) => s.amount > 0);

  accountSharePieChartInstance = new Chart(ctx, {
    type: 'doughnut',
    data: {
      labels: hasData ? sorted.map((i) => i.name) : ['없음'],
      datasets: [
        {
          data: hasData ? sorted.map((i) => i.amount) : [1],
          backgroundColor: hasData ? sorted.map((i) => i.color) : ['#e2e8f0'],
          borderWidth: 2,
          borderColor: '#ffffff'
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      cutout: '62%',
      plugins: {
        legend: { display: false },
        tooltip: {
          callbacks: {
            label: (context) => {
              if (!hasData) return '내역 없음';
              const item = sorted[context.dataIndex];
              return ` ${item.name}: ${formatKRW(item.amount)} (${item.pct}%)`;
            }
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

  const ctx = document.getElementById('assetGrowthChart').getContext('2d');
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
          borderColor: '#4f46e5',
          backgroundColor: 'rgba(79, 70, 229, 0.1)',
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
      scales: {
        y: {
          beginAtZero: true,
          ticks: {
            callback: (val) => (val >= 10000 ? Math.round(val / 10000).toLocaleString() + '만' : val)
          }
        }
      },
      plugins: {
        tooltip: {
          callbacks: {
            label: (c) => ` ${c.dataset.label}: ${formatKRW(c.raw)}`
          }
        }
      }
    }
  });
}

// 5. Category Manager Modal (분류 & 상세분류 편집 + 아이콘/색상 커스텀)
function renderCategoryManager() {
  const grid = document.getElementById('categoryManagerGrid');
  if (!grid) return;

  renderNewGroupPreviewButton();

  const entries = Object.entries(state.categories);
  if (entries.length === 0) {
    grid.innerHTML = `<div style="padding:24px; color:#94a3b8;">분류 없음</div>`;
    return;
  }

  grid.innerHTML = entries
    .map(([cat1, subList], idx) => {
      const isSaving = cat1 === '저축';
      const safeId = `sub-input-${idx}`;
      return `
        <div class="cat-group-card ${isSaving ? 'saving-group' : ''}">
          <div class="cat-group-header">
            <div class="cat-group-title" style="cursor:pointer;" title="클릭하여 아이콘·색상·이름 수정" onclick="renameCategoryGroup('${escapeJsArg(cat1)}')">
              ${renderCatAvatarHtml(cat1, 'sm')}
              <span>${escapeHtml(cat1)}</span>
            </div>
            <div class="row-actions">
              <button type="button" class="action-icon-btn" title="아이콘·색상·이름 수정" onclick="renameCategoryGroup('${escapeJsArg(cat1)}')">${ACTION_SVGS.edit}</button>
              <button type="button" class="action-icon-btn del" title="삭제" onclick="deleteCategoryGroup('${escapeJsArg(cat1)}')">${ACTION_SVGS.del}</button>
            </div>
          </div>

          <div class="subcat-list">
            ${
              subList.length === 0
                ? `<div style="font-size:12px; color:#94a3b8; padding:4px 0;">상세분류 없음</div>`
                : subList
                    .map((sub, subIdx) => {
                      const isEditing =
                        state.editingSubCat &&
                        state.editingSubCat.category1 === cat1 &&
                        state.editingSubCat.oldSubName === sub;
                      const editInputId = `sub-edit-input-${idx}-${subIdx}`;
                      if (isEditing) {
                        return `
                          <div class="subcat-item editing">
                            <input
                              type="text"
                              id="${editInputId}"
                              class="subcat-edit-input"
                              value="${escapeHtml(state.editingSubCat.draftValue ?? sub)}"
                              oninput="updateSubCategoryDraft(this.value)"
                              onkeydown="if(event.key==='Enter'){event.preventDefault(); saveSubCategoryEdit('${escapeJsArg(cat1)}', '${escapeJsArg(sub)}', '${editInputId}');} else if(event.key==='Escape'){event.preventDefault(); event.stopPropagation(); cancelSubCategoryEdit();}"
                            />
                            <div class="row-actions">
                              <button type="button" class="action-icon-btn" style="color:#4f46e5;" title="저장 (Enter)" onclick="saveSubCategoryEdit('${escapeJsArg(cat1)}', '${escapeJsArg(sub)}', '${editInputId}')">${ACTION_SVGS.check}</button>
                              <button type="button" class="action-icon-btn del" title="취소 (ESC)" onclick="cancelSubCategoryEdit()">✕</button>
                            </div>
                          </div>
                        `;
                      }
                      return `
                        <div class="subcat-item">
                          <span ondblclick="renameSubCategory('${escapeJsArg(cat1)}', '${escapeJsArg(sub)}')" title="더블클릭 또는 수정 아이콘으로 이름 변경">${escapeHtml(sub)}</span>
                          <div class="row-actions">
                            <button type="button" class="action-icon-btn" title="수정" onclick="renameSubCategory('${escapeJsArg(cat1)}', '${escapeJsArg(sub)}')">${ACTION_SVGS.edit}</button>
                            <button type="button" class="action-icon-btn del" title="삭제" onclick="deleteSubCategory('${escapeJsArg(cat1)}', '${escapeJsArg(sub)}')">${ACTION_SVGS.del}</button>
                          </div>
                        </div>
                      `;
                    })
                    .join('')
            }
          </div>

          <div class="subcat-add-row">
            <input type="text" id="${safeId}" placeholder="상세분류 추가..." onkeydown="if(event.key==='Enter'){event.preventDefault(); addSubCategory('${escapeJsArg(cat1)}', '${safeId}');}" />
            <button type="button" class="btn btn-outline btn-sm" onclick="addSubCategory('${escapeJsArg(cat1)}', '${safeId}')">＋</button>
          </div>
        </div>
      `;
    })
    .join('');
}

// Open Category Edit Modal (mode: 'edit' for existing category, 'new-style' for new category banner)
window.renameCategoryGroup = function (cat1) {
  const theme = getCategoryTheme(cat1);
  document.getElementById('catEditMode').value = 'edit';
  document.getElementById('catEditOldName').value = cat1;
  document.getElementById('catEditModalTitle').textContent = '분류 수정 (아이콘 · 색상 · 이름)';
  document.getElementById('catEditNameGroup').classList.remove('hidden');
  document.getElementById('catEditNameInput').required = true;
  document.getElementById('catEditNameInput').value = cat1;

  state.editingIconKey = theme.iconKey;
  state.editingColor = theme.color;
  document.getElementById('catEditCustomColorInput').value = theme.color;

  renderCategoryEditPickerUI();
  document.getElementById('categoryEditModal').classList.remove('hidden');
};

function openNewCategoryStyleModal() {
  const draftName = document.getElementById('newGroupNameInput').value.trim() || '새 분류';
  document.getElementById('catEditMode').value = 'new-style';
  document.getElementById('catEditOldName').value = '';
  document.getElementById('catEditModalTitle').textContent = '새 분류 아이콘 · 색상 선택';
  document.getElementById('catEditNameGroup').classList.add('hidden');
  document.getElementById('catEditNameInput').required = false;
  document.getElementById('catEditNameInput').value = draftName;

  state.editingIconKey = state.newGroupIconKey || 'pet';
  state.editingColor = state.newGroupColor || '#7c3aed';
  document.getElementById('catEditCustomColorInput').value = state.editingColor;

  renderCategoryEditPickerUI();
  document.getElementById('categoryEditModal').classList.remove('hidden');
}

function closeCategoryEditModal() {
  document.getElementById('categoryEditModal').classList.add('hidden');
}

function renderCategoryEditPickerUI() {
  const nameVal = document.getElementById('catEditNameInput').value.trim() || '분류 이름';
  const color = state.editingColor || '#4f46e5';
  const softBg = hexToSoftBg(color);
  const iconSvg = FINLOG_ICON_MAP[state.editingIconKey] || FINLOG_ICON_MAP.tag;

  // Update Live Preview
  const liveAvatar = document.getElementById('catEditLiveAvatar');
  liveAvatar.style.background = softBg;
  liveAvatar.style.color = color;
  liveAvatar.innerHTML = iconSvg;

  document.getElementById('catEditLiveName').textContent = nameVal;

  const liveChip = document.getElementById('catEditLiveChip');
  liveChip.style.background = softBg;
  liveChip.style.color = color;
  liveChip.innerHTML = `<span style="width:15px;height:15px;display:inline-flex;">${iconSvg}</span><span>${escapeHtml(nameVal)}</span>`;

  // Render Color Swatches
  const colorGrid = document.getElementById('catEditColorGrid');
  colorGrid.innerHTML = FINLOG_COLOR_SWATCHES.map((swatch) => {
    const isActive = swatch.toLowerCase() === color.toLowerCase();
    return `
      <button
        type="button"
        class="color-swatch-btn ${isActive ? 'active' : ''}"
        style="background:${swatch};"
        onclick="selectCatEditColor('${swatch}')"
        title="${swatch}"
      >
        ${isActive ? ACTION_SVGS.check : ''}
      </button>
    `;
  }).join('');

  // Render Household Ledger Icons (icon-only, no text labels)
  const iconGrid = document.getElementById('catEditIconGrid');
  iconGrid.innerHTML = FINLOG_ICON_LIBRARY.map((item) => {
    const isActive = item.key === state.editingIconKey;
    return `
      <button
        type="button"
        class="icon-picker-cell ${isActive ? 'active' : ''}"
        style="${isActive ? `border-color:${color}; background:${softBg}; color:${color};` : ''}"
        onclick="selectCatEditIcon('${item.key}')"
      >
        ${item.svg}
      </button>
    `;
  }).join('');
}

window.selectCatEditColor = function (hexColor) {
  state.editingColor = hexColor;
  document.getElementById('catEditCustomColorInput').value = hexColor;
  renderCategoryEditPickerUI();
};

window.selectCatEditIcon = function (iconKey) {
  state.editingIconKey = iconKey;
  renderCategoryEditPickerUI();
};

function countExpensesUsingCategory(category1, category2 = null) {
  let count = 0;
  const profiles = state.allProfiles || {};
  const keys = Object.keys(profiles);
  if (keys.length > 0) {
    keys.forEach((uKey) => {
      const exps = profiles[uKey]?.expenses || [];
      exps.forEach((e) => {
        if (uKey === 'shared' && e.sharedOriginId) return;
        if (e.category1 === category1 && (category2 === null || e.category2 === category2)) {
          count += 1;
        }
      });
    });
    return count;
  }
  return (state.expenses || []).filter(
    (e) => e.category1 === category1 && (category2 === null || e.category2 === category2)
  ).length;
}

window.deleteCategoryGroup = async function (category1) {
  const affectedCount = countExpensesUsingCategory(category1);
  const confirmMsg =
    affectedCount > 0
      ? `'${category1}' 분류를 삭제하시겠습니까?\n\n이 분류로 기록된 기존 내역 ${affectedCount}건은 유실되지 않도록 '기타' 분류로 안전하게 자동 이동됩니다.`
      : `'${category1}' 분류를 삭제하시겠습니까?`;
  const confirmed = await showConfirmModal({
    title: '분류 삭제',
    message: confirmMsg,
    confirmText: '삭제'
  });
  if (!confirmed) {
    return;
  }
  try {
    const res = await apiCall('/api/categories/group', {
      method: 'DELETE',
      body: JSON.stringify({ category1 })
    });
    if (state.editingSubCat && state.editingSubCat.category1 === category1) {
      state.editingSubCat = null;
    }
    applyServerState(res.state);
    renderCategoryManager();
    if (res.migratedCount > 0) {
      showToast(`'${category1}' 삭제 완료 (기존 내역 ${res.migratedCount}건 → '${res.fallbackCategory || '기타'}' 이동)`);
    } else {
      showToast(`'${category1}' 분류가 삭제되었습니다.`);
    }
  } catch (err) {
    showToast(err.message);
  }
};

window.addSubCategory = async function (category1, inputId) {
  const input = document.getElementById(inputId);
  if (!input) return;
  const category2 = input.value.trim();
  if (!category2) {
    showToast('상세분류 이름을 입력해주세요.');
    return;
  }
  try {
    const res = await apiCall('/api/categories', {
      method: 'POST',
      body: JSON.stringify({ category1, category2 })
    });
    input.value = '';
    applyServerState(res.state);
    renderCategoryManager();
    showToast(`[${category1} · ${category2}] 추가 완료`);
  } catch (err) {
    showToast(err.message);
  }
};

window.renameSubCategory = function (category1, oldSubName) {
  state.editingSubCat = {
    category1,
    oldSubName,
    draftValue: oldSubName
  };
  renderCategoryManager();
  setTimeout(() => {
    const input = document.querySelector('.subcat-edit-input');
    if (input) {
      input.focus();
      input.select();
    }
  }, 20);
};

window.updateSubCategoryDraft = function (val) {
  if (state.editingSubCat) {
    state.editingSubCat.draftValue = val;
  }
};

window.cancelSubCategoryEdit = function () {
  if (!state.editingSubCat) return;
  state.editingSubCat = null;
  renderCategoryManager();
};

window.saveSubCategoryEdit = async function (category1, oldSubName, inputId) {
  const input = document.getElementById(inputId);
  const newSubName = (input ? input.value : state.editingSubCat?.draftValue || '').trim();
  if (!newSubName || newSubName === oldSubName) {
    state.editingSubCat = null;
    renderCategoryManager();
    return;
  }
  try {
    const res = await apiCall('/api/categories/sub', {
      method: 'PUT',
      body: JSON.stringify({ category1, oldSubName, newSubName })
    });
    state.editingSubCat = null;
    applyServerState(res.state);
    renderCategoryManager();
    showToast(`'${newSubName}'(으)로 변경되었습니다.`);
  } catch (err) {
    showToast(err.message);
  }
};

window.deleteSubCategory = async function (category1, category2) {
  const affectedCount = countExpensesUsingCategory(category1, category2);
  const confirmMsg =
    affectedCount > 0
      ? `[${category1}] '${category2}' 상세분류를 삭제하시겠습니까?\n\n해당 상세분류를 사용 중인 내역 ${affectedCount}건은 동일 분류 내 기본 상세분류로 안전하게 이동됩니다.`
      : `'${category2}' 상세분류를 삭제하시겠습니까?`;
  const confirmed = await showConfirmModal({
    title: '상세분류 삭제',
    message: confirmMsg,
    confirmText: '삭제'
  });
  if (!confirmed) return;
  try {
    const res = await apiCall('/api/categories/sub', {
      method: 'DELETE',
      body: JSON.stringify({ category1, category2 })
    });
    if (
      state.editingSubCat &&
      state.editingSubCat.category1 === category1 &&
      state.editingSubCat.oldSubName === category2
    ) {
      state.editingSubCat = null;
    }
    applyServerState(res.state);
    renderCategoryManager();
    if (res.migratedCount > 0) {
      showToast(`'${category2}' 삭제 완료 (기존 내역 ${res.migratedCount}건 → '${res.fallbackSub || '기타'}' 이동)`);
    } else {
      showToast(`'${category2}' 삭제 완료`);
    }
  } catch (err) {
    showToast(err.message);
  }
};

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

  return matched.slice(0, 7);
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
  resetExpenseForm();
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

  const instMonths = Number(exp.installmentMonths || 1);
  const instCurr = Number(exp.installmentCurrent || 1);
  const formEl = document.getElementById('expenseForm');
  if (formEl) {
    formEl.dataset.ownerKey = exp._ownerKey || ownerKey || state.currentUser;
    formEl.dataset.editingInstallment = instMonths > 1 ? 'true' : 'false';
  }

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
  toggleSavingLinkBanner();
  if (exp.category1 !== '저축') {
    if (instCheck) instCheck.checked = isInst;
    if (instSel) instSel.value = String(isInst ? instMonths : 2);
  }
  populateLinkedAssetSelect(exp.linkedAssetId || '');
  document.getElementById('expLinkedAsset').value = exp.linkedAssetId || '';
  document.getElementById('expAmount').value = formatCommaNumber(displayAmount);
  setCustomDatetimeValue(baseDt);
  document.getElementById('expPlace').value = exp.place || '';
  document.getElementById('expMemo').value = exp.memo || '';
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
  hideExpTitleSuggestions();
  document.getElementById('expenseModal').classList.remove('hidden');
};

function resetExpenseForm() {
  const formEl = document.getElementById('expenseForm');
  if (formEl) {
    formEl.dataset.ownerKey = state.currentUser;
    formEl.dataset.editingInstallment = 'false';
  }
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
  document.getElementById('expenseSubmitBtn').textContent = '저장';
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
    const nextState =
      targetUser !== state.currentUser
        ? await apiCall(`/api/state?user=${state.currentUser}`)
        : res.state;
    const expModal = document.getElementById('expenseModal');
    if (expModal && !expModal.classList.contains('hidden')) {
      closeExpenseModal();
    }
    applyServerState(nextState);

    const backupPayload = {
      title: exp.title,
      category1: exp.category1,
      category2: exp.category2,
      amount: backupAmount,
      datetime: backupBaseDt,
      linkedAssetId: exp.linkedAssetId || '',
      place: exp.place || '',
      memo: exp.memo || '',
      installmentMonths: instMonths
    };
    const toastMsg =
      instMonths > 1
        ? `'${exp.title}' 할부 내역(${instMonths}개월)이 모두 삭제되었습니다.`
        : `'${exp.title}' 내역이 삭제되었습니다.`;
    showToast(toastMsg, {
      duration: 4500,
      actionText: '되돌리기 ↩',
      onAction: async () => {
        try {
          const restoreRes = await apiCall('/api/expenses', {
            method: 'POST',
            headers: { 'X-Finlog-User': targetUser },
            body: JSON.stringify(backupPayload)
          });
          const restoredState =
            targetUser !== state.currentUser
              ? await apiCall(`/api/state?user=${state.currentUser}`)
              : restoreRes.state;
          applyServerState(restoredState);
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
  const payload = {
    title,
    category1,
    category2: document.getElementById('expCategory2').value,
    amount,
    datetime: nowDt,
    linkedAssetId: category1 === '저축' ? linkedAssetId : '',
    place: document.getElementById('expPlace').value,
    memo: document.getElementById('expMemo').value,
    installmentMonths: instMonths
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
      const nextState =
        targetUser !== state.currentUser
          ? await apiCall(`/api/state?user=${state.currentUser}`)
          : res.state;
      resetExpenseForm();
      closeExpenseModal();
      applyServerState(nextState);
      showToast(
        instMonths > 1
          ? `'${title}' 내역이 오늘부터 ${instMonths}개월 할부로 복제되었습니다.`
          : `'${title}' 내역이 오늘 날짜로 복제되었습니다.`,
        createdId
          ? {
              duration: 4500,
              actionText: '되돌리기 ↩',
              onAction: async () => {
                try {
                  const undoRes = await apiCall(`/api/expenses/${createdId}`, {
                    method: 'DELETE',
                    headers: { 'X-Finlog-User': targetUser }
                  });
                  const undoState =
                    targetUser !== state.currentUser
                      ? await apiCall(`/api/state?user=${state.currentUser}`)
                      : undoRes.state;
                  applyServerState(undoState);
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

window.startEditAsset = function (id, ownerKey = state.currentUser) {
  const asset = state.assets.find((a) => a.id === id);
  if (!asset) return;

  const formEl = document.getElementById('assetForm');
  formEl.classList.remove('hidden');
  formEl.dataset.ownerKey = asset._ownerKey || ownerKey || state.currentUser;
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

  document.getElementById('assetFormTitle').textContent = '계좌 수정';
  document.getElementById('assetSubmitBtn').textContent = '저장';
  document.getElementById('assetName').focus();
};

function resetAssetForm() {
  const formEl = document.getElementById('assetForm');
  if (formEl) {
    formEl.dataset.ownerKey = state.currentUser;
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
  const asset = state.assets.find((a) => a.id === id);
  const confirmed = await showConfirmModal({
    title: '저축 계좌 삭제',
    message: `'${asset?.rawName || asset?.name || '이 계좌'}'를 삭제하시겠습니까?\n계좌에 연동된 저축 지출 내역은 삭제되지 않고 유지됩니다.`,
    confirmText: '계좌 삭제'
  });
  if (!confirmed) return;
  const targetUser = ownerKey || state.currentUser;
  try {
    const res = await apiCall(`/api/assets/${id}`, {
      method: 'DELETE',
      headers: { 'X-Finlog-User': targetUser }
    });
    const nextState =
      targetUser !== state.currentUser
        ? await apiCall(`/api/state?user=${state.currentUser}`)
        : res.state;
    applyServerState(nextState);
    showToast('계좌가 삭제되었습니다.');
  } catch (err) {
    showToast(err.message);
  }
};

function switchTab(tabId) {
  document.querySelectorAll('.tab-btn').forEach((b) => {
    b.classList.toggle('active', b.dataset.tab === tabId);
  });
  document.querySelectorAll('.tab-panel').forEach((p) => {
    p.classList.toggle('active', p.id === tabId);
  });
  renderAll();
  if (tabId === 'tab-analytics') {
    requestAnimationFrame(drawStackedBridgeRibbons);
  }
}

// Event Bindings
function bindEvents() {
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
      openUserSelectionScreen();
    });
  }
  document.getElementById('switchUserFromSettingsBtn').addEventListener('click', openUserSelectionScreen);

  // Side Dev Feature Request Board Events
  document.getElementById('devReqSideTrigger').addEventListener('click', () => {
    toggleDevReqDrawer();
  });
  document.getElementById('closeDevReqDrawerBtn').addEventListener('click', () => {
    toggleDevReqDrawer(false);
  });
  const devBackdrop = document.getElementById('devReqBackdrop');
  if (devBackdrop) {
    devBackdrop.addEventListener('click', () => {
      toggleDevReqDrawer(false);
    });
  }
  document.getElementById('openDevReqFromSettingsBtn').addEventListener('click', () => {
    document.getElementById('dataModal').classList.add('hidden');
    toggleDevReqDrawer(true);
  });

  document.getElementById('devReqWriteAuthor').addEventListener('change', (e) => {
    state.devReqAuthor = e.target.value;
  });

  document.getElementById('devReqWriteTag').addEventListener('change', (e) => {
    state.devReqTag = e.target.value;
  });

  document.querySelectorAll('#devFilterAuthorTrack .dev-seg-tab').forEach((btn) => {
    btn.addEventListener('click', () => {
      const val = btn.dataset.filterAuthor;
      state.devReqFilterAuthor = val;
      if (val !== 'ALL') {
        state.devReqAuthor = val;
        const sel = document.getElementById('devReqWriteAuthor');
        if (sel) {
          sel.value = val;
          renderCustomSelectVisual('devReqWriteAuthor');
        }
      }
      renderDevRequests();
    });
  });

  document.querySelectorAll('#devFilterTagTrack .dev-seg-tab').forEach((btn) => {
    btn.addEventListener('click', () => {
      const val = btn.dataset.filterTag;
      state.devReqFilterTag = val;
      if (val !== 'ALL') {
        state.devReqTag = val;
        const sel = document.getElementById('devReqWriteTag');
        if (sel) {
          sel.value = val;
          renderCustomSelectVisual('devReqWriteTag');
        }
      }
      renderDevRequests();
    });
  });

  document.getElementById('devResetFiltersBtn').addEventListener('click', () => {
    state.devReqFilterAuthor = 'ALL';
    state.devReqFilterTag = 'ALL';
    state.devReqFilter = 'all';
    renderDevRequests();
  });

  document.querySelectorAll('.dev-filter-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.devReqFilter = btn.dataset.filter;
      renderDevRequests();
    });
  });

  document.getElementById('devReqForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const input = document.getElementById('devReqContentInput');
    const content = (input.value || '').trim();
    if (!content) return;
    await withButtonLoading(document.getElementById('devReqSubmitBtn'), async () => {
      try {
        const res = await apiCall('/api/dev-requests', {
          method: 'POST',
          body: JSON.stringify({
            author: state.devReqAuthor || USER_LABELS[state.currentUser] || '공통',
            tag: state.devReqTag || '기능추가',
            content
          })
        });
        input.value = '';
        applyServerState(res.state);
        showToast('개발 요구사항이 등록되었습니다.');
      } catch (err) {
        showToast(err.message);
      }
    });
  });

  document.getElementById('devReqContentInput').addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      document.getElementById('devReqForm').requestSubmit();
    }
  });

  // Tabs
  document.querySelectorAll('.tab-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      switchTab(btn.dataset.tab);
    });
  });

  // Custom Month Selector Events
  document.getElementById('prevMonthBtn').addEventListener('click', () => {
    state.selectedMonth = shiftMonth(state.selectedMonth, -1);
    renderAll();
  });
  document.getElementById('nextMonthBtn').addEventListener('click', () => {
    const maxNavYm = getMaxNavigableYearMonth();
    const nextYm = shiftMonth(state.selectedMonth, 1);
    if (nextYm > maxNavYm) return;
    state.selectedMonth = nextYm;
    renderAll();
  });
  document.getElementById('currentMonthBtn').addEventListener('click', () => {
    state.selectedMonth = getCurrentYearMonth();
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

  // '+' Box & Hero Button to Open Expense Popup Modal
  document.getElementById('openAddExpenseBoxBtn').addEventListener('click', openNewExpenseModal);
  const heroAddBtn = document.getElementById('heroAddExpenseBtn');
  if (heroAddBtn) {
    heroAddBtn.addEventListener('click', openNewExpenseModal);
  }
  const fabAddBtn = document.getElementById('fabAddExpenseBtn');
  if (fabAddBtn) {
    fabAddBtn.addEventListener('click', openNewExpenseModal);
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
    budgetModal.addEventListener('click', (e) => {
      if (e.target.id === 'budgetModal') closeBudgetModal();
    });
  }
  const fillPrevBudgetsBtn = document.getElementById('fillPrevMonthBudgetsBtn');
  if (fillPrevBudgetsBtn) {
    fillPrevBudgetsBtn.addEventListener('click', fillPrevMonthBudgets);
  }
  const clearAllBudgetsBtn = document.getElementById('clearAllBudgetsBtn');
  if (clearAllBudgetsBtn) {
    clearAllBudgetsBtn.addEventListener('click', clearAllBudgets);
  }
  const budgetFormEl = document.getElementById('budgetForm');
  if (budgetFormEl) {
    budgetFormEl.addEventListener('submit', async (e) => {
      e.preventDefault();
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
            body: JSON.stringify({ budgets: nextBudgets })
          });
          closeBudgetModal();
          applyServerState(res.state);
          showToast('월별 목표 지출이 저장되었습니다.');
        } catch (err) {
          showToast(err.message);
        }
      });
    });
  }

  document.getElementById('expenseModal').addEventListener('click', (e) => {
    if (e.target.id === 'expenseModal') closeExpenseModal();
  });

  document.getElementById('goManageCategoryBtn').addEventListener('click', () => {
    closeExpenseModal();
    document.getElementById('categoryManageModal').classList.remove('hidden');
  });

  // 분류 & 상세분류 change in Expense Modal
  document.getElementById('expCategory1').addEventListener('change', () => {
    updateExpCategory2Options();
    toggleSavingLinkBanner();
  });
  document.getElementById('expCategory2').addEventListener('change', (e) => {
    if (document.getElementById('expCategory1').value === '저축') {
      autoMatchAccountBySubcategory(e.target.value);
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
  document.getElementById('saveQuickAssetBtn').addEventListener('click', async () => {
    const name = document.getElementById('quickAssetName').value.trim();
    const memo = document.getElementById('quickAssetMemo').value.trim();
    const type = document.getElementById('expCategory2').value || '예금/비상금';
    if (!name) {
      showToast('계좌명을 입력해주세요.');
      return;
    }
    await withButtonLoading(document.getElementById('saveQuickAssetBtn'), async () => {
      try {
        const res = await apiCall('/api/assets', {
          method: 'POST',
          body: JSON.stringify({ name, type, initialAmount: 0, memo })
        });
        state.assets = res.state.assets;
        populateLinkedAssetSelect(res.asset.id);
        document.getElementById('expLinkedAsset').value = res.asset.id;
        document.getElementById('quickAssetName').value = '';
        document.getElementById('quickAssetMemo').value = '';
        document.getElementById('quickNewAssetBox').classList.add('hidden');
        renderAssetsTab();
        renderTopKpis(state.selectedMonth, getPrevMonth(state.selectedMonth));
        showToast(`'${name}' 계좌 생성 완료`);
      } catch (err) {
        showToast(err.message);
      }
    });
  });

  // Comma formatting on amount inputs
  bindCommaAmountInput(document.getElementById('expAmount'));
  bindCommaAmountInput(document.getElementById('assetInitialAmount'));
  bindCommaAmountInput(document.getElementById('assetTargetAmount'));

  const expAmountInp = document.getElementById('expAmount');
  if (expAmountInp) {
    expAmountInp.addEventListener('input', updateInstallmentPreview);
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
      if (id) {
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

  // Quick amount buttons
  document.querySelectorAll('[data-add-amount]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const input = document.getElementById('expAmount');
      const cur = parseCommaNumber(input.value);
      input.value = formatCommaNumber(cur + Number(btn.dataset.addAmount));
      updateInstallmentPreview();
    });
  });
  document.querySelector('[data-reset-amount]').addEventListener('click', () => {
    document.getElementById('expAmount').value = '';
    updateInstallmentPreview();
  });

  // Expense Form Submit
  document.getElementById('expenseForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const formEl = document.getElementById('expenseForm');
    const id = document.getElementById('expenseId').value;
    const isEditingInstallment = Boolean(id && formEl?.dataset?.editingInstallment === 'true');
    const category1 = document.getElementById('expCategory1').value;
    const linkedAssetId = document.getElementById('expLinkedAsset').value;
    const targetUser = (id && formEl?.dataset?.ownerKey) || state.currentUser;
    const instMonths = getSelectedInstallmentMonths();

    const payload = {
      title: document.getElementById('expTitle').value,
      category1,
      category2: document.getElementById('expCategory2').value,
      amount: parseCommaNumber(document.getElementById('expAmount').value),
      datetime: document.getElementById('expDatetime').value,
      linkedAssetId: category1 === '저축' ? linkedAssetId : '',
      place: document.getElementById('expPlace').value,
      memo: document.getElementById('expMemo').value,
      installmentMonths: instMonths
    };

    await withButtonLoading(document.getElementById('expenseSubmitBtn'), async () => {
      try {
        let res;
        if (id) {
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
          showToast(instMonths > 1 ? `${instMonths}개월 할부로 나누어 기록되었습니다.` : '기록 완료');
        }
        const currYm = getCurrentYearMonth();
        if (!isEditingInstallment && payload.datetime && payload.datetime.length >= 7) {
          const dtYm = payload.datetime.slice(0, 7);
          state.selectedMonth = dtYm <= currYm ? dtYm : currYm;
        }
        const nextState =
          targetUser !== state.currentUser
            ? await apiCall(`/api/state?user=${state.currentUser}`)
            : res.state;
        resetExpenseForm();
        closeExpenseModal();
        applyServerState(nextState);
      } catch (err) {
        showToast(err.message);
      }
    });
  });

  // Expense list sort & date-grouping buttons
  document.querySelectorAll('#expenseSortBar .exp-sort-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.expenseSortMode = btn.dataset.expSort || 'date-group';
      renderExpenseList(state.selectedMonth);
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
  document.getElementById('searchExpenseInput').addEventListener('input', () => {
    renderExpenseList(state.selectedMonth);
  });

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

  // Main Donut Hero View Switcher (분류별 도넛 vs 상세분류 도넛)
  const expDonutMainBtn = document.getElementById('expDonutMainModeBtn');
  if (expDonutMainBtn) {
    expDonutMainBtn.addEventListener('click', () => {
      window.switchExpenseDonutMode('main');
    });
  }
  const expDonutSubBtn = document.getElementById('expDonutSubModeBtn');
  if (expDonutSubBtn) {
    expDonutSubBtn.addEventListener('click', () => {
      window.switchExpenseDonutMode('sub');
    });
  }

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

  window.addEventListener('resize', () => {
    drawStackedBridgeRibbons();
  });

  // Toggle Account Form
  document.getElementById('toggleAssetFormBtn').addEventListener('click', () => {
    const form = document.getElementById('assetForm');
    if (form.classList.contains('hidden')) {
      resetAssetForm();
      form.classList.remove('hidden');
      document.getElementById('assetName').focus();
    } else {
      resetAssetForm();
    }
  });

  // Account Form Submit
  document.getElementById('assetForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const formEl = document.getElementById('assetForm');
    const id = document.getElementById('assetId').value;
    const targetUser = (id && formEl?.dataset?.ownerKey) || state.currentUser;
    const payload = {
      name: document.getElementById('assetName').value,
      type: document.getElementById('assetType').value,
      initialAmount: parseCommaNumber(document.getElementById('assetInitialAmount').value),
      targetAmount: parseCommaNumber(document.getElementById('assetTargetAmount')?.value || ''),
      memo: document.getElementById('assetMemo').value
    };

    await withButtonLoading(document.getElementById('assetSubmitBtn'), async () => {
      try {
        let res;
        if (id) {
          res = await apiCall(`/api/assets/${id}`, {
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
        const nextState =
          targetUser !== state.currentUser
            ? await apiCall(`/api/state?user=${state.currentUser}`)
            : res.state;
        resetAssetForm();
        applyServerState(nextState);
      } catch (err) {
        showToast(err.message);
      }
    });
  });

  document.getElementById('assetCancelEditBtn').addEventListener('click', resetAssetForm);

  // Add new 분류 form + Style Picker
  document.getElementById('newGroupStyleBtn').addEventListener('click', openNewCategoryStyleModal);

  document.getElementById('addGroupForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const category1 = document.getElementById('newGroupNameInput').value.trim();
    const category2 = document.getElementById('newGroupFirstSubInput').value.trim();
    if (!category1 || !category2) return;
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
  categoryEditModal.addEventListener('click', (e) => {
    if (e.target.id === 'categoryEditModal') closeCategoryEditModal();
  });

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
  document.getElementById('closeCategoryManagerBtn').addEventListener('click', () => {
    categoryManageModal.classList.add('hidden');
  });
  categoryManageModal.addEventListener('click', (e) => {
    if (e.target.id === 'categoryManageModal') {
      categoryManageModal.classList.add('hidden');
    }
  });

  document.getElementById('openDataModalBtn').addEventListener('click', () => {
    renderMonthlyDeleteList();
    dataModal.classList.remove('hidden');
  });
  document.getElementById('closeDataModalBtn').addEventListener('click', () => {
    dataModal.classList.add('hidden');
  });
  dataModal.addEventListener('click', (e) => {
    if (e.target.id === 'dataModal') {
      dataModal.classList.add('hidden');
    }
  });

  // CSV Download
  document.getElementById('exportCsvBtn').addEventListener('click', () => {
    const assetNameMap = new Map(state.assets.map((a) => [a.id, a.name]));
    const rows = [
      [
        '지출시간',
        '지출명',
        '사용장소',
        '분류',
        '상세분류',
        '저축입금계좌',
        '금액(원)',
        '할부여부',
        '할부회차',
        '할부원금(원)',
        '메모'
      ]
    ];
    const sorted = [...state.expenses].sort((a, b) => (b.datetime || '').localeCompare(a.datetime || ''));
    sorted.forEach((e) => {
      const accName = e.category1 === '저축' && e.linkedAssetId ? assetNameMap.get(e.linkedAssetId) || '' : '';
      const instMonths = Number(e.installmentMonths || 1);
      const instCurrent = Number(e.installmentCurrent || 1);
      const isInst = instMonths > 1;
      const instTotal = isInst ? Number(e.installmentTotalAmount || e.amount * instMonths) : Number(e.amount || 0);
      rows.push([
        e.datetime || '',
        `"${String(e.title || '').replace(/"/g, '""')}"`,
        `"${String(e.place || '').replace(/"/g, '""')}"`,
        e.category1 || '',
        e.category2 || '',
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
    a.download = `finlog_expenses_${state.currentUser}_${todayStr}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast(`전체 지출 내역 CSV 다운로드 완료 (${sorted.length}건)`);
  });

  // JSON Export
  document.getElementById('exportJsonBtn').addEventListener('click', () => {
    const backup = {
      categories: state.categories,
      categoryMeta: state.categoryMeta,
      budgets: state.budgets,
      assets: state.assets,
      expenses: state.expenses,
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
    const confirmed = await showConfirmModal({
      title: '샘플 데이터 복원',
      message: '현재 프로필의 데이터를 샘플 데이터로 복원하시겠습니까?',
      confirmText: '샘플 복원',
      confirmClass: 'btn-primary'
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
    const confirmed = await showConfirmModal({
      title: '모든 데이터 초기화',
      message: '현재 프로필의 모든 지출 및 계좌 데이터를 비우시겠습니까?\n삭제된 데이터는 복구할 수 없습니다.',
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
    confirmModalEl.addEventListener('click', (e) => {
      if (e.target.id === 'finlogConfirmModal') closeConfirmModal(false);
    });
  }

  // Global ESC key support to close popovers, dropdowns, inline edits, modals, and drawers in priority order
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;

    // 0. Custom Confirm Modal
    if (confirmModalEl && !confirmModalEl.classList.contains('hidden')) {
      closeConfirmModal(false);
      return;
    }

    // 1. Custom Select dropdowns
    const hasOpenSelect = CUSTOM_SELECT_IDS.some((id) => {
      const menuEl = document.getElementById(`finlogMenu-${id}`);
      return menuEl && !menuEl.classList.contains('hidden');
    });
    if (hasOpenSelect) {
      closeAllCustomSelects();
      return;
    }

    // 1-b. Expense Title Autocomplete menu inside Expense Modal
    const suggestMenuEl = document.getElementById('expTitleSuggestMenu');
    if (suggestMenuEl && !suggestMenuEl.classList.contains('hidden')) {
      hideExpTitleSuggestions();
      return;
    }

    // 2. Datetime popover inside Expense Modal
    const dtPop = document.getElementById('dtPickerPopover');
    if (dtPop && !dtPop.classList.contains('hidden')) {
      closeDtPopover();
      return;
    }

    // 2-b. Header User Switcher popover
    const userPop = document.getElementById('headerUserPopover');
    if (userPop && !userPop.classList.contains('hidden')) {
      closeHeaderUserPopover();
      return;
    }

    // 3. Header Month Picker popover
    const monthPop = document.getElementById('monthPickerPopover');
    if (monthPop && !monthPop.classList.contains('hidden')) {
      closeMonthPopover();
      return;
    }

    // 4. Inline Subcategory Edit inside Category Manager
    if (state.editingSubCat) {
      window.cancelSubCategoryEdit();
      return;
    }

    // 5. Category Style / Rename sub-modal
    if (categoryEditModal && !categoryEditModal.classList.contains('hidden')) {
      closeCategoryEditModal();
      return;
    }

    // 6. Category Manager modal
    if (categoryManageModal && !categoryManageModal.classList.contains('hidden')) {
      categoryManageModal.classList.add('hidden');
      return;
    }

    // 6-b. Budget Target modal
    const budgetModalEl = document.getElementById('budgetModal');
    if (budgetModalEl && !budgetModalEl.classList.contains('hidden')) {
      closeBudgetModal();
      return;
    }

    // 7. Expense Record / Edit modal
    const expModal = document.getElementById('expenseModal');
    if (expModal && !expModal.classList.contains('hidden')) {
      closeExpenseModal();
      return;
    }

    // 8. Unified Settings & Data modal
    if (dataModal && !dataModal.classList.contains('hidden')) {
      dataModal.classList.add('hidden');
      return;
    }

    // 9. Side Dev Request Drawer
    const devDrawer = document.getElementById('devReqDrawer');
    if (devDrawer && !devDrawer.classList.contains('hidden')) {
      toggleDevReqDrawer(false);
    }
  });
}

document.addEventListener('DOMContentLoaded', initApp);
