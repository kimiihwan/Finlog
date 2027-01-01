const CHART_COLORS = [
  '#4f46e5', // Indigo
  '#059669', // Emerald
  '#ea580c', // Warm Orange
  '#7c3aed', // Violet
  '#0284c7', // Sky Blue
  '#db2777', // Pink
  '#d97706', // Amber Gold
  '#0d9488', // Teal
  '#e11d48', // Rose
  '#2563eb', // Royal Blue
  '#0891b2', // Cyan
  '#64748b'  // Slate
];

const WEEKDAYS_KO = ['일', '월', '화', '수', '목', '금', '토'];

// Bespoke Finlog SVG Icons per Category & Action
const ACTION_SVGS = {
  edit: `<svg class="svg-icon xs" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>`,
  del: `<svg class="svg-icon xs" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>`,
  bank: `<svg class="svg-icon xs" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M5 6l7-3 7 3H5Z" fill="currentColor" fill-opacity="0.16"/><path d="M3 21h18M3 10h18M5 6l7-3 7 3M4 10v11M20 10v11M8 14v3M12 14v3M16 14v3"/></svg>`,
  pin: `<svg class="svg-icon xs" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" fill="currentColor" fill-opacity="0.12"/><circle cx="12" cy="10" r="3"/></svg>`,
  share: `<svg class="svg-icon xs" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>`,
  allGrid: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7" rx="1.8" fill="currentColor" fill-opacity="0.16"/><rect x="14" y="3" width="7" height="7" rx="1.8"/><rect x="3" y="14" width="7" height="7" rx="1.8"/><rect x="14" y="14" width="7" height="7" rx="1.8" fill="currentColor" fill-opacity="0.16"/></svg>`,
  check: `<svg class="svg-icon xs" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>`,
  close: `<svg class="svg-icon xs" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M18 6 6 18M6 6l12 12"/></svg>`,
  plus: `<svg class="svg-icon xs" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>`,
  card: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="5" width="20" height="14" rx="2.5" fill="currentColor" fill-opacity="0.14"/><line x1="2" y1="10" x2="22" y2="10"/><line x1="6" y1="15" x2="10" y2="15"/></svg>`,
  banksalad: `<svg class="svg-icon sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="3" fill="currentColor" fill-opacity="0.14"/><path d="M3 9.5h18M9 9.5V20M15 9.5V20M3 14.75h18"/><path d="m18.5 3.5.7 1.4 1.5.2-1.1 1 .3 1.5-1.4-.7-1.4.7.3-1.5-1.1-1 1.5-.2Z" fill="currentColor" fill-opacity="0.24"/></svg>`,
  fileSheet: `<svg class="svg-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z" fill="currentColor" fill-opacity="0.14"/><polyline points="14 2 14 8 20 8"/><path d="M8 13h8M8 17h8M12 11v8"/></svg>`,
  lock: `<svg class="svg-icon xs" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="11" width="16" height="10" rx="2.5" fill="currentColor" fill-opacity="0.15"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>`,
  sparkle: `<svg class="svg-icon xs" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="m12 3-1.9 5.8a2 2 0 0 1-1.3 1.3L3 12l5.8 1.9a2 2 0 0 1 1.3 1.3L12 21l1.9-5.8a2 2 0 0 1 1.3-1.3L21 12l-5.8-1.9a2 2 0 0 1-1.3-1.3Z" fill="currentColor" fill-opacity="0.18"/></svg>`,
  warning: `<svg class="svg-icon xs" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m10.29 3.86-8.48 14.7A1.8 1.8 0 0 0 3.36 21h17.28a1.8 1.8 0 0 0 1.55-2.44L13.71 3.86a1.8 1.8 0 0 0-3.42 0Z" fill="currentColor" fill-opacity="0.16"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>`,
  refund: `<svg class="svg-icon xs" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 5.5 5.5v0a5.5 5.5 0 0 1-5.5 5.5H11"/></svg>`,
  currency: `<svg class="svg-icon xs" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9" fill="currentColor" fill-opacity="0.14"/><path d="M14.8 9A2 2 0 0 0 13 8h-2a2 2 0 0 0 0 4h2a2 2 0 0 1 0 4h-2a2 2 0 0 1-1.8-1"/><path d="M12 6v2m0 8v2"/></svg>`,
  chevronDown: `<svg class="svg-icon xs" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg>`,
  chevronRight: `<svg class="svg-icon xs" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m9 18 6-6-6-6"/></svg>`,
  chevronLeft: `<svg class="svg-icon xs" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m15 18-6-6 6-6"/></svg>`,
  externalLink: `<svg class="svg-icon xs" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 17 17 7"/><path d="M8 7h9v9"/></svg>`,
  checkCircle: `<svg class="svg-icon xs" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9" fill="currentColor" fill-opacity="0.16"/><polyline points="9 12 11.5 14.5 15.5 9.5"/></svg>`,
  folderEmpty: `<svg class="svg-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z" fill="currentColor" fill-opacity="0.14"/><path d="M9 13h6"/></svg>`,
  moon: `<svg class="svg-icon xs" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" fill="currentColor" fill-opacity="0.16"/></svg>`,
  sun: `<svg class="svg-icon xs" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="5" fill="currentColor" fill-opacity="0.18"/><path d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42"/></svg>`,
  trophy: `<svg class="svg-icon xs" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6M18 9h1.5a2.5 2.5 0 0 0 0-5H18M4 22h16M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20 7 22M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20 17 22M18 2H6v7a6 6 0 0 0 12 0V2Z" fill="currentColor" fill-opacity="0.16"/></svg>`,
  cash: `<svg class="svg-icon xs" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="6" width="20" height="12" rx="2.5" fill="currentColor" fill-opacity="0.14"/><circle cx="12" cy="12" r="2.5"/><path d="M6 12h.01M18 12h.01"/></svg>`,
  transfer: `<svg class="svg-icon xs" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M17 3l4 4-4 4"/><path d="M3 7h18"/><path d="M7 21l-4-4 4-4"/><path d="M21 17H3"/></svg>`,
  pay: `<svg class="svg-icon xs" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><rect x="6" y="2" width="12" height="20" rx="2.5" fill="currentColor" fill-opacity="0.14"/><path d="M12 18h.01"/><path d="M9.5 8.5l2.5 2.5 3-3.5"/></svg>`,
  income: `<svg class="svg-icon xs" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20V4"/><path d="m6 10 6-6 6 6"/></svg>`,
  cardSm: `<svg class="svg-icon xs" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="5" width="20" height="14" rx="2.5" fill="currentColor" fill-opacity="0.14"/><line x1="2" y1="10" x2="22" y2="10"/><line x1="6" y1="15" x2="10" y2="15"/></svg>`,
  layers: `<svg class="svg-icon xs" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 2 7 12 12 22 7 12 2" fill="currentColor" fill-opacity="0.18"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/></svg>`
};

// Curated Duotone-Accented Household Ledger SVG Icons
const FINLOG_ICON_LIBRARY = [
  {
    key: 'utensils',
    label: '식사/외식',
    svg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15V2a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3Z" fill="currentColor" fill-opacity="0.16"/><path d="M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2"/><path d="M7 2v20"/><path d="M21 15V2v0a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3Zm0 0v7"/></svg>`
  },
  {
    key: 'coffee',
    label: '카페/음료',
    svg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M3 8h14v9a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4Z" fill="currentColor" fill-opacity="0.15"/><path d="M17 8h1a4 4 0 1 1 0 8h-1"/><path d="M3 8h14v9a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4Z"/><line x1="6" y1="2" x2="6" y2="4"/><line x1="10" y1="2" x2="10" y2="4"/><line x1="14" y1="2" x2="14" y2="4"/></svg>`
  },
  {
    key: 'icecream',
    label: '간식/디저트',
    svg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M12 17 7 10a5 5 0 0 1 10 0Z" fill="currentColor" fill-opacity="0.16"/><path d="m7 11 5 11 5-11"/><path d="M17 11a5 5 0 0 0-10 0"/><path d="M6 11a2 2 0 0 0 12 0"/></svg>`
  },
  {
    key: 'cart',
    label: '장보기/마트',
    svg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M5.12 7h15.97l-1.65 7.43a2 2 0 0 1-1.95 1.57H7.71a2 2 0 0 1-2-1.58Z" fill="currentColor" fill-opacity="0.15"/><circle cx="8" cy="21" r="1.5"/><circle cx="19" cy="21" r="1.5"/><path d="M2.05 2.05h2l2.66 12.42a2 2 0 0 0 2 1.58h9.78a2 2 0 0 0 1.95-1.57l1.65-7.43H5.12"/></svg>`
  },
  {
    key: 'bag',
    label: '쇼핑/패션',
    svg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6Z" fill="currentColor" fill-opacity="0.15"/><path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z"/><path d="M3 6h18"/><path d="M16 10a4 4 0 0 1-8 0"/></svg>`
  },
  {
    key: 'car',
    label: '교통/차량',
    svg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9L18 10l-2-4H8L6 10l-2.5 1.1C2.7 11.3 2 12.1 2 13v3c0 .6.4 1 1 1h2" fill="currentColor" fill-opacity="0.15"/><circle cx="7" cy="17" r="2"/><path d="M9 17h6"/><circle cx="17" cy="17" r="2"/></svg>`
  },
  {
    key: 'bus',
    label: '대중교통',
    svg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="3" width="16" height="15" rx="3" fill="currentColor" fill-opacity="0.14"/><path d="M4 11h16"/><path d="M8 15h.01"/><path d="M16 15h.01"/><path d="M6 18v3"/><path d="M18 18v3"/></svg>`
  },
  {
    key: 'home',
    label: '라이프/주거',
    svg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" fill="currentColor" fill-opacity="0.14"/><polyline points="9 22 9 12 15 12 15 22"/></svg>`
  },
  {
    key: 'wifi',
    label: '통신/구독',
    svg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h.01"/><path d="M2 8.82a15 15 0 0 1 20 0"/><path d="M5 12.859a10 10 0 0 1 14 0"/><path d="M8.5 16.429a5 5 0 0 1 7 0"/></svg>`
  },
  {
    key: 'gamepad',
    label: '취미/여가',
    svg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="6" width="20" height="12" rx="6" fill="currentColor" fill-opacity="0.15"/><path d="M6 12h4"/><path d="M8 10v4"/><line x1="15" y1="13" x2="15.01" y2="13"/><line x1="18" y1="11" x2="18.01" y2="11"/></svg>`
  },
  {
    key: 'ticket',
    label: '문화/공연',
    svg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M2 9a3 3 0 0 1 0 6v2a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-2a3 3 0 0 1 0-6V7a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2Z" fill="currentColor" fill-opacity="0.14"/><path d="M13 5v2"/><path d="M13 17v2"/><path d="M13 11v2"/></svg>`
  },
  {
    key: 'dumbbell',
    label: '운동/헬스',
    svg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M6.5 6.5 17.5 17.5"/><path d="M3 10l7-7"/><path d="M14 21l7-7"/><path d="m2 6 4-4"/><path d="m18 22 4-4"/></svg>`
  },
  {
    key: 'plane',
    label: '여행/휴가',
    svg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M17.8 19.2 16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.1-1.1.5l-.3.5c-.2.5-.1 1 .3 1.3L9 12l-2 3H4l-1 1 3 2 2 3 1-1v-3l3-2 3.5 5.3c.3.4.8.5 1.3.3l.5-.2c.4-.3.6-.7.5-1.2z" fill="currentColor" fill-opacity="0.14"/></svg>`
  },
  {
    key: 'book',
    label: '교육/도서',
    svg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20" fill="currentColor" fill-opacity="0.14"/></svg>`
  },
  {
    key: 'heart',
    label: '의료/건강',
    svg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z" fill="currentColor" fill-opacity="0.15"/><path d="M12 8v6"/><path d="M9 11h6"/></svg>`
  },
  {
    key: 'pill',
    label: '약국/영양제',
    svg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="m10.5 20.5 10-10a4.95 4.95 0 1 0-7-7l-10 10a4.95 4.95 0 1 0 7 7Z" fill="currentColor" fill-opacity="0.14"/><path d="m8.5 8.5 7 7"/></svg>`
  },
  {
    key: 'coin',
    label: '저축/적금',
    svg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9" fill="currentColor" fill-opacity="0.16"/><path d="M14.8 9A2 2 0 0 0 13 8h-2a2 2 0 0 0 0 4h2a2 2 0 0 1 0 4h-2a2 2 0 0 1-1.8-1"/><path d="M12 6v2m0 8v2"/></svg>`
  },
  {
    key: 'shield',
    label: '금융/보험/세금',
    svg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z" fill="currentColor" fill-opacity="0.15"/><path d="m9 12 2 2 4-4"/></svg>`
  },
  {
    key: 'piggy',
    label: '금고/비상금',
    svg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="3" fill="currentColor" fill-opacity="0.14"/><circle cx="12" cy="12" r="3.5"/><path d="M12 8.5V7M12 17v-1.5M8.5 12H7M17 12h-1.5"/></svg>`
  },
  {
    key: 'chart',
    label: '투자/주식',
    svg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><polyline points="22 7 13.5 15.5 8.5 10.5 2 17"/><polyline points="16 7 22 7 22 13"/></svg>`
  },
  {
    key: 'gift',
    label: '선물/경조사',
    svg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M19 12v7a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-7h14Z" fill="currentColor" fill-opacity="0.15"/><rect x="3" y="8" width="18" height="4" rx="1"/><path d="M12 8v13"/><path d="M19 12v7a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-7"/><path d="M7.5 8a2.5 2.5 0 0 1 0-5A4.8 8 0 0 1 12 8a4.8 8 0 0 1 4.5-5 2.5 2.5 0 0 1 0 5"/></svg>`
  },
  {
    key: 'pet',
    label: '반려동물',
    svg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="4" r="2"/><circle cx="18" cy="8" r="2"/><circle cx="20" cy="16" r="2"/><path d="M9 10a5 5 0 0 1 5 5v3.5a3.5 3.5 0 0 1-6.84 1.045Q6.52 17.48 4.46 16.84A3.5 3.5 0 0 1 5.5 10Z" fill="currentColor" fill-opacity="0.15"/></svg>`
  },
  {
    key: 'baby',
    label: '육아/가족',
    svg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9" fill="currentColor" fill-opacity="0.14"/><path d="M9 10h.01"/><path d="M15 10h.01"/><path d="M9.5 15a3.5 3.5 0 0 0 5 0"/><path d="M12 3a2 2 0 0 0 0 4"/></svg>`
  },
  {
    key: 'sparkles',
    label: '뷰티/미용',
    svg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="m12 3-1.9 5.8a2 2 0 0 1-1.3 1.3L3 12l5.8 1.9a2 2 0 0 1 1.3 1.3L12 21l1.9-5.8a2 2 0 0 1 1.3-1.3L21 12l-5.8-1.9a2 2 0 0 1-1.3-1.3Z" fill="currentColor" fill-opacity="0.16"/><path d="M5 3v4"/><path d="M3 5h4"/></svg>`
  },
  {
    key: 'scissors',
    label: '헤어/관리',
    svg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><circle cx="6" cy="6" r="3" fill="currentColor" fill-opacity="0.15"/><circle cx="6" cy="18" r="3" fill="currentColor" fill-opacity="0.15"/><line x1="20" y1="4" x2="8.12" y2="15.88"/><line x1="14.47" y1="14.48" x2="20" y2="20"/><line x1="8.12" y1="8.12" x2="12" y2="12"/></svg>`
  },
  {
    key: 'laptop',
    label: 'IT/전자기기',
    svg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="12" rx="2" fill="currentColor" fill-opacity="0.14"/><line x1="2" y1="20" x2="22" y2="20"/></svg>`
  },
  {
    key: 'beer',
    label: '모임/유흥',
    svg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M5 7h12v11a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3V7Z" fill="currentColor" fill-opacity="0.15"/><path d="M17 11h1a3 3 0 0 1 0 6h-1"/><path d="M9 12v6"/><path d="M13 12v6"/><path d="M5 7h12v11a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3V7Z"/></svg>`
  },
  {
    key: 'dues',
    label: '회비/모임',
    svg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="7" r="4" fill="currentColor" fill-opacity="0.16"/><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>`
  },
  {
    key: 'necessities',
    label: '생필품',
    svg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><rect x="6" y="9" width="12" height="13" rx="2.5" fill="currentColor" fill-opacity="0.15"/><path d="M9 9V6a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v3"/><path d="M12 5V2"/><path d="M9 2h6l2 2"/><path d="M9.5 14.5h5"/><path d="M9.5 18h3"/></svg>`
  },
  {
    key: 'card',
    label: '카드/결제',
    svg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="5" width="20" height="14" rx="2.5" fill="currentColor" fill-opacity="0.14"/><line x1="2" y1="10" x2="22" y2="10"/><line x1="6" y1="15" x2="10" y2="15"/></svg>`
  },
  {
    key: 'tag',
    label: '기타/일반',
    svg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2H2v10l9.29 9.29c.94.94 2.48.94 3.42 0l6.58-6.58c.94-.94.94-2.48 0-3.42L12 2Z" fill="currentColor" fill-opacity="0.14"/><path d="M7 7h.01"/></svg>`
  },
  {
    key: 'user',
    label: '개인/프로필',
    svg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="4" fill="currentColor" fill-opacity="0.16"/><path d="M5 20a7 7 0 0 1 14 0" fill="currentColor" fill-opacity="0.12"/></svg>`
  },
  {
    key: 'users',
    label: '함께/공동',
    svg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="7.5" r="3.5" fill="currentColor" fill-opacity="0.16"/><path d="M2 20v-1.5a4.5 4.5 0 0 1 4.5-4.5h5a4.5 4.5 0 0 1 4.5 4.5V20" fill="currentColor" fill-opacity="0.12"/><path d="M16.5 4.2a3.2 3.2 0 0 1 0 6.2"/><path d="M22 20v-1.5a4 4 0 0 0-3-3.87"/></svg>`
  },
  {
    key: 'ring',
    label: '결혼/기념',
    svg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="14" r="6.5" fill="currentColor" fill-opacity="0.14"/><path d="m9.5 7.5 2.5-3.5 2.5 3.5-2.5 1.8Z" fill="currentColor" fill-opacity="0.22"/></svg>`
  },
  {
    key: 'calendarStar',
    label: '일정/이벤트',
    svg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="17" rx="3" fill="currentColor" fill-opacity="0.12"/><path d="M16 2v4M8 2v4M3 10h18"/><path d="m12 12.6.9 1.8 2 .3-1.45 1.4.35 2-1.8-.95-1.8.95.35-2L9.1 14.7l2-.3Z" fill="currentColor" fill-opacity="0.22"/></svg>`
  },
  {
    key: 'suitcase',
    label: '짐/출장/여행',
    svg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="7" width="16" height="13" rx="2.5" fill="currentColor" fill-opacity="0.15"/><path d="M9 7V5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2"/><path d="M10 7v13M14 7v13"/></svg>`
  }
];

const FINLOG_ICON_MAP = {
  ...Object.fromEntries(FINLOG_ICON_LIBRARY.map((i) => [i.key, i.svg])),
  transfer: ACTION_SVGS.transfer
};

// 14 Harmonious Finlog Color Swatches
const FINLOG_COLOR_SWATCHES = [
  '#ea580c', // Warm Orange (식비)
  '#d97706', // Amber Gold (간식/카페)
  '#65a30d', // Lime Green
  '#059669', // Emerald (저축)
  '#0d9488', // Teal (생필품)
  '#0891b2', // Cyan (회비)
  '#0284c7', // Sky Blue (라이프)
  '#2563eb', // Royal Blue (교통)
  '#4f46e5', // Indigo (금융/주거)
  '#7c3aed', // Violet (취미/문화)
  '#db2777', // Pink (쇼핑)
  '#e11d48', // Rose (선물)
  '#ef4444', // Coral Red (건강)
  '#475569'  // Slate (기타)
];

function hexToSoftBg(hex) {
  const clean = String(hex || '').replace('#', '');
  if (clean.length === 6) {
    const r = parseInt(clean.slice(0, 2), 16);
    const g = parseInt(clean.slice(2, 4), 16);
    const b = parseInt(clean.slice(4, 6), 16);
    if (!Number.isNaN(r) && !Number.isNaN(g) && !Number.isNaN(b)) {
      return `rgba(${r}, ${g}, ${b}, 0.14)`;
    }
  }
  return '#f1f5f9';
}

function getDefaultMetaForName(cat1 = '') {
  if (cat1.includes('식비')) return { iconKey: 'utensils', color: '#ea580c' };
  if (cat1 === '간식') return { iconKey: 'icecream', color: '#d97706' };
  if (cat1.includes('카페') || cat1.includes('간식')) return { iconKey: 'coffee', color: '#d97706' };
  if (cat1.includes('교통') || cat1.includes('차량')) return { iconKey: 'car', color: '#2563eb' };
  if (cat1.includes('라이프')) return { iconKey: 'home', color: '#0284c7' };
  if (cat1.includes('주거') || cat1.includes('통신')) return { iconKey: 'home', color: '#4f46e5' };
  if (cat1.includes('생필품')) return { iconKey: 'necessities', color: '#0d9488' };
  if (cat1.includes('생활') || cat1.includes('쇼핑')) return { iconKey: 'bag', color: '#db2777' };
  if (cat1.includes('취미')) return { iconKey: 'gamepad', color: '#7c3aed' };
  if (cat1.includes('문화') || cat1.includes('여가')) return { iconKey: 'ticket', color: '#7c3aed' };
  if (cat1.includes('의료') || cat1.includes('건강')) return { iconKey: 'heart', color: '#ef4444' };
  if (cat1.includes('선물') || cat1.includes('경조사')) return { iconKey: 'gift', color: '#e11d48' };
  if (cat1.includes('금융') || cat1.includes('보험')) return { iconKey: 'shield', color: '#4f46e5' };
  if (cat1.includes('회비') || cat1.includes('모임')) return { iconKey: 'dues', color: '#0891b2' };
  if (cat1 === '이체') return { iconKey: 'transfer', color: '#0284c7' };
  if (cat1 === '저축') return { iconKey: 'coin', color: '#059669' };
  return { iconKey: 'tag', color: '#64748b' };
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
  return `<div class="cat-svg-avatar ${sizeClass}" style="background:${theme.softBg}; color:${theme.color}; --cat-color:${theme.color};">${theme.svg}</div>`;
}

const ALL_LEDGERS_KEY = '__all__';

function isAllLedgersMode(key = typeof state !== 'undefined' ? state.currentUser : '') {
  return key === ALL_LEDGERS_KEY;
}

const USER_LABELS = {
  woodam: '우담',
  heehwan: '희환',
  shared: '공통'
};

const USER_ACCENT_HEX = {
  woodam: '#e11d48',
  heehwan: '#4f46e5',
  shared: '#059669'
};

const LEDGER_TYPE_META = {
  user: { label: '사용자', iconKey: 'user', color: '#4f46e5' },
  shared: { label: '함께', iconKey: 'users', color: '#059669' },
  purpose: { label: '목적별', iconKey: 'sparkles', color: '#7c3aed' },
  event: { label: '기념·행사', iconKey: 'ring', color: '#db2777' },
  travel: { label: '여행', iconKey: 'plane', color: '#0284c7' },
  project: { label: '프로젝트', iconKey: 'home', color: '#059669' }
};

const CUSTOM_LEDGER_TYPES = ['purpose', 'event', 'travel', 'project'];

const LEDGER_QUICK_TEMPLATES = [
  {
    name: '결혼 준비',
    type: 'event',
    iconKey: 'ring',
    color: '#db2777',
    description: '예식·스드메·신혼집 준비 비용'
  },
  {
    name: '1000일 기념 여행',
    type: 'travel',
    iconKey: 'plane',
    color: '#0284c7',
    description: '기념일 여행 경비 모음'
  },
  {
    name: '집들이·이사',
    type: 'project',
    iconKey: 'home',
    color: '#059669',
    description: '이사·인테리어·살림살이'
  }
];

const DEFAULT_LEDGERS_FALLBACK = [
  {
    id: 'heehwan',
    name: '희환',
    type: 'user',
    iconKey: 'user',
    color: '#4f46e5',
    description: '희환의 개인 가계부',
    isDefault: true
  },
  {
    id: 'woodam',
    name: '우담',
    type: 'user',
    iconKey: 'user',
    color: '#e11d48',
    description: '우담의 개인 가계부',
    isDefault: true
  },
  {
    id: 'shared',
    name: '공통',
    type: 'shared',
    iconKey: 'users',
    color: '#059669',
    description: '데이트 · 함께 쓴 지출 가계부',
    isDefault: true
  }
];

function getLedgersList() {
  if (typeof state !== 'undefined' && Array.isArray(state.ledgers) && state.ledgers.length > 0) {
    return state.ledgers;
  }
  return DEFAULT_LEDGERS_FALLBACK;
}

function getLedgerById(id) {
  const list = getLedgersList();
  return list.find((l) => l.id === id) || list.find((l) => l.id === 'heehwan') || list[0] || DEFAULT_LEDGERS_FALLBACK[0];
}

function getLedgerLabel(id) {
  if (id === ALL_LEDGERS_KEY) return '전체 합산';
  const list = getLedgersList();
  const exact = list.find((l) => l.id === id);
  if (exact && exact.name) return exact.name;
  return USER_LABELS[id] || '희환';
}

function getLedgerIconSvg(iconKey) {
  return FINLOG_ICON_MAP[iconKey] || FINLOG_ICON_MAP.sparkles || FINLOG_ICON_MAP.tag;
}

function parseHexToRgb(hex) {
  let clean = String(hex || '').trim().replace('#', '');
  if (clean.length === 3) {
    clean = clean.split('').map((c) => c + c).join('');
  }
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) {
    return { r: 79, g: 70, b: 229 };
  }
  return {
    r: parseInt(clean.slice(0, 2), 16),
    g: parseInt(clean.slice(2, 4), 16),
    b: parseInt(clean.slice(4, 6), 16)
  };
}

function rgbToHsl(r, g, b) {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  let h = 0;
  let s = 0;
  const l = (max + min) / 2;

  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case rn:
        h = (gn - bn) / d + (gn < bn ? 6 : 0);
        break;
      case gn:
        h = (bn - rn) / d + 2;
        break;
      default:
        h = (rn - gn) / d + 4;
        break;
    }
    h *= 60;
  }
  return { h, s: s * 100, l: l * 100 };
}

function hslToRgb(h, s, l) {
  const hn = ((h % 360) + 360) % 360;
  const sn = Math.max(0, Math.min(100, s)) / 100;
  const ln = Math.max(0, Math.min(100, l)) / 100;
  const c = (1 - Math.abs(2 * ln - 1)) * sn;
  const x = c * (1 - Math.abs(((hn / 60) % 2) - 1));
  const m = ln - c / 2;
  let r1 = 0;
  let g1 = 0;
  let b1 = 0;
  if (hn < 60) [r1, g1, b1] = [c, x, 0];
  else if (hn < 120) [r1, g1, b1] = [x, c, 0];
  else if (hn < 180) [r1, g1, b1] = [0, c, x];
  else if (hn < 240) [r1, g1, b1] = [0, x, c];
  else if (hn < 300) [r1, g1, b1] = [x, 0, c];
  else [r1, g1, b1] = [c, 0, x];
  return {
    r: Math.round((r1 + m) * 255),
    g: Math.round((g1 + m) * 255),
    b: Math.round((b1 + m) * 255)
  };
}

function rgbToHex({ r, g, b }) {
  const toHex = (v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

function computeLedgerPalette(hex, isDark = false) {
  const baseRgb = parseHexToRgb(hex);
  const hsl = rgbToHsl(baseRgb.r, baseRgb.g, baseRgb.b);
  const sat = hsl.s < 12 ? hsl.s : Math.max(48, Math.min(92, hsl.s));

  if (isDark) {
    const accL = Math.max(58, Math.min(68, hsl.l + 12));
    const hovL = Math.min(78, accL + 8);
    const txtL = Math.max(76, Math.min(86, accL + 16));
    const accRgb = hslToRgb(hsl.h, sat, accL);
    const hovRgb = hslToRgb(hsl.h, sat, hovL);
    const txtRgb = hslToRgb(hsl.h, Math.min(94, sat + 4), txtL);
    const amb2Rgb = hslToRgb(hsl.h + 28, Math.max(40, sat - 8), accL);
    return {
      accent: rgbToHex(accRgb),
      hover: rgbToHex(hovRgb),
      text: rgbToHex(txtRgb),
      soft: `rgba(${accRgb.r}, ${accRgb.g}, ${accRgb.b}, 0.18)`,
      border: `rgba(${accRgb.r}, ${accRgb.g}, ${accRgb.b}, 0.42)`,
      glow: `rgba(${accRgb.r}, ${accRgb.g}, ${accRgb.b}, 0.30)`,
      ambient1: `rgba(${accRgb.r}, ${accRgb.g}, ${accRgb.b}, 0.09)`,
      ambient2: `rgba(${amb2Rgb.r}, ${amb2Rgb.g}, ${amb2Rgb.b}, 0.06)`
    };
  }

  // Light mode: preserve vibrant mid-tone swatches, clamp overly bright yellows/pastels for contrast
  const accL = hsl.l > 58 ? 46 : Math.max(30, hsl.l);
  const hovL = Math.max(22, accL - 8);
  const txtL = Math.min(42, accL);
  const accRgb = hslToRgb(hsl.h, hsl.l > 58 ? sat : hsl.s, accL);
  const hovRgb = hslToRgb(hsl.h, hsl.l > 58 ? sat : hsl.s, hovL);
  const txtRgb = hslToRgb(hsl.h, hsl.l > 58 ? sat : hsl.s, txtL);
  const amb2Rgb = hslToRgb(hsl.h + 26, sat, 52);

  return {
    accent: rgbToHex(accRgb),
    hover: rgbToHex(hovRgb),
    text: rgbToHex(txtRgb),
    soft: `rgba(${accRgb.r}, ${accRgb.g}, ${accRgb.b}, 0.11)`,
    border: `rgba(${accRgb.r}, ${accRgb.g}, ${accRgb.b}, 0.30)`,
    glow: `rgba(${accRgb.r}, ${accRgb.g}, ${accRgb.b}, 0.24)`,
    ambient1: `rgba(${accRgb.r}, ${accRgb.g}, ${accRgb.b}, 0.065)`,
    ambient2: `rgba(${amb2Rgb.r}, ${amb2Rgb.g}, ${amb2Rgb.b}, 0.045)`
  };
}

function getCurrentUserAccentHex() {
  const u = (typeof state !== 'undefined' && state.currentUser) || 'heehwan';
  if (isAllLedgersMode(u)) return '#4f46e5';
  const ledger = getLedgerById(u);
  if (ledger && ledger.color) return ledger.color;
  return USER_ACCENT_HEX[u] || '#4f46e5';
}

function isDarkModeActive() {
  return document.body?.dataset?.colorMode === 'dark';
}

// Payment Methods, Cards & Income Constants (SSOT synced with backend)
const PAYMENT_METHOD_META = {
  '': { key: '', label: '미지정', shortLabel: '미지정', svgKey: 'cardSm' },
  card: { key: 'card', label: '카드', shortLabel: '카드', svgKey: 'cardSm' },
  cash: { key: 'cash', label: '현금', shortLabel: '현금', svgKey: 'cash' },
  transfer: { key: 'transfer', label: '계좌이체', shortLabel: '이체', svgKey: 'transfer' },
  pay: { key: 'pay', label: '간편결제', shortLabel: '간편', svgKey: 'pay' },
  other: { key: 'other', label: '기타', shortLabel: '기타', svgKey: 'cardSm' }
};

const CARD_TYPE_META = {
  credit: { key: 'credit', label: '신용카드', shortLabel: '신용' },
  check: { key: 'check', label: '체크카드', shortLabel: '체크' }
};

const CARD_ISSUER_PRESETS = [
  { name: '신한', issuer: '신한카드', color: '#2563eb' },
  { name: '삼성', issuer: '삼성카드', color: '#1d4ed8' },
  { name: '현대', issuer: '현대카드', color: '#475569' },
  { name: 'KB국민', issuer: 'KB국민카드', color: '#d97706' },
  { name: '롯데', issuer: '롯데카드', color: '#e11d48' },
  { name: '하나', issuer: '하나카드', color: '#0d9488' },
  { name: '우리', issuer: '우리카드', color: '#0284c7' },
  { name: 'NH농협', issuer: 'NH농협카드', color: '#059669' },
  { name: '카카오뱅크', issuer: '카카오뱅크', color: '#ca8a04' },
  { name: '토스뱅크', issuer: '토스뱅크', color: '#3b82f6' }
];

const CARD_COLOR_SWATCHES = [
  '#2563eb', // Blue
  '#4f46e5', // Indigo
  '#0d9488', // Teal
  '#059669', // Emerald
  '#e11d48', // Rose
  '#d97706', // Amber
  '#7c3aed', // Violet
  '#475569'  // Slate
];

const INCOME_CATEGORIES = [
  '급여',
  '부수입',
  '금융수입',
  '환급/지원',
  '용돈/선물',
  '기타수입'
];

const TRANSFER_CATEGORIES_FALLBACK = [
  '계좌이체',
  '모임/정산',
  '카드대금',
  '용돈이체',
  '기타이체'
];

