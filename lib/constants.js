const VALID_USERS = ['woodam', 'heehwan', 'shared'];
const ALL_LEDGERS_KEY = '__all__';

const USER_LABEL_MAP = {
  woodam: '우담',
  heehwan: '희환',
  shared: '공통'
};

const DEFAULT_LEDGER_IDS = ['heehwan', 'woodam', 'shared'];

const DEFAULT_LEDGERS = [
  {
    id: 'heehwan',
    name: '희환',
    description: '희환의 개인 가계부',
    type: 'user',
    iconKey: 'user',
    color: '#4f46e5',
    isDefault: true
  },
  {
    id: 'woodam',
    name: '우담',
    description: '우담의 개인 가계부',
    type: 'user',
    iconKey: 'user',
    color: '#e11d48',
    isDefault: true
  },
  {
    id: 'shared',
    name: '공통',
    description: '데이트 · 함께 쓴 지출 가계부',
    type: 'shared',
    iconKey: 'users',
    color: '#059669',
    isDefault: true
  }
];

const CUSTOM_LEDGER_TYPES = ['purpose', 'event', 'travel', 'project'];
const ALL_LEDGER_TYPES = ['user', 'shared', 'purpose', 'event', 'travel', 'project'];

const LEDGER_TYPE_DEFAULTS = {
  user: { iconKey: 'user', color: '#4f46e5' },
  shared: { iconKey: 'users', color: '#059669' },
  purpose: { iconKey: 'sparkles', color: '#7c3aed' },
  event: { iconKey: 'ring', color: '#db2777' },
  travel: { iconKey: 'plane', color: '#0284c7' },
  project: { iconKey: 'home', color: '#059669' }
};

const VALID_ICON_KEYS = [
  'utensils',
  'coffee',
  'icecream',
  'cart',
  'bag',
  'car',
  'bus',
  'home',
  'wifi',
  'gamepad',
  'ticket',
  'dumbbell',
  'plane',
  'book',
  'heart',
  'pill',
  'coin',
  'shield',
  'piggy',
  'chart',
  'gift',
  'pet',
  'baby',
  'sparkles',
  'scissors',
  'laptop',
  'beer',
  'dues',
  'necessities',
  'card',
  'transfer',
  'tag',
  'user',
  'users',
  'ring',
  'calendarStar',
  'suitcase'
];

const MAX_CUSTOM_LEDGERS = 30;
const MAX_CARDS = 50;

const ENTRY_TYPES = ['expense', 'transfer'];

const TRANSFER_CATEGORIES = ['계좌이체', '모임/정산', '카드대금', '용돈이체', '기타이체'];

const EXPENSE_PAYMENT_METHODS = ['card', 'cash'];
const LEGACY_EXPENSE_PAYMENT_METHODS = ['pay', 'other'];
const PAYMENT_METHODS = ['card', 'cash', 'transfer', 'pay', 'other'];

const PAYMENT_METHOD_LABELS = {
  '': '미지정',
  card: '카드',
  cash: '현금',
  transfer: '계좌이체',
  pay: '간편결제',
  other: '기타'
};

function resolveEntryType(exp) {
  if (exp && exp.entryType === 'transfer') return 'transfer';
  if (exp && exp.entryType === 'expense') return 'expense';
  return String(exp?.category1 || '').trim() === '저축' ? 'transfer' : 'expense';
}

const CARD_TYPES = ['credit', 'check'];

const CARD_TYPE_LABELS = {
  credit: '신용카드',
  check: '체크카드'
};

const INCOME_CATEGORIES = [
  '급여',
  '부수입',
  '금융수입',
  '환급/지원',
  '용돈/선물',
  '기타수입'
];

const DEFAULT_INCOME_CATEGORY_META = {
  '급여': { iconKey: 'coin', color: '#0d9488' },
  '부수입': { iconKey: 'sparkles', color: '#0891b2' },
  '금융수입': { iconKey: 'chart', color: '#059669' },
  '환급/지원': { iconKey: 'shield', color: '#2563eb' },
  '용돈/선물': { iconKey: 'gift', color: '#db2777' },
  '기타수입': { iconKey: 'tag', color: '#64748b' }
};

const DEFAULT_CATEGORIES = {
  '식비': ['외식/식사', '배달음식', '식재료/마트', '회식/모임'],
  '카페/간식': ['커피/음료', '디저트/베이커리', '간식/편의점'],
  '교통/차량': ['대중교통', '택시', '주유/주차', '기차/시외버스'],
  '주거/통신': ['월세/관리비', '공과금(전기/가스/수도)', '통신비', '구독서비스'],
  '생활/쇼핑': ['생필품', '의류/잡화', '화장품/뷰티', '가전/가구', '온라인쇼핑'],
  '문화/여가': ['영화/공연/전시', '운동/취미', '여행/숙박', '도서/교육'],
  '의료/건강': ['병원/진료', '약국', '영양제/건강식품'],
  '저축': ['정기적금', '자유적금', '예금/비상금', '주택청약', '주식/ETF', '연금저축'],
  '기타': ['경조사/선물', '모임회비', '기타지출']
};

const DEFAULT_CATEGORY_META = {
  '식비': { iconKey: 'utensils', color: '#ea580c' },
  '카페/간식': { iconKey: 'coffee', color: '#d97706' },
  '간식': { iconKey: 'icecream', color: '#d97706' },
  '교통/차량': { iconKey: 'car', color: '#2563eb' },
  '교통': { iconKey: 'car', color: '#2563eb' },
  '주거/통신': { iconKey: 'home', color: '#4f46e5' },
  '라이프': { iconKey: 'home', color: '#0284c7' },
  '생필품': { iconKey: 'necessities', color: '#0d9488' },
  '생활/쇼핑': { iconKey: 'bag', color: '#db2777' },
  '쇼핑': { iconKey: 'bag', color: '#db2777' },
  '문화/여가': { iconKey: 'ticket', color: '#7c3aed' },
  '취미': { iconKey: 'gamepad', color: '#7c3aed' },
  '의료/건강': { iconKey: 'heart', color: '#ef4444' },
  '건강': { iconKey: 'heart', color: '#ef4444' },
  '선물': { iconKey: 'gift', color: '#e11d48' },
  '회비': { iconKey: 'dues', color: '#0891b2' },
  '금융': { iconKey: 'shield', color: '#4f46e5' },
  '저축': { iconKey: 'coin', color: '#059669' },
  '이체': { iconKey: 'transfer', color: '#0284c7' },
  '기타': { iconKey: 'tag', color: '#64748b' }
};

module.exports = {
  VALID_USERS,
  ALL_LEDGERS_KEY,
  USER_LABEL_MAP,
  DEFAULT_LEDGER_IDS,
  DEFAULT_LEDGERS,
  CUSTOM_LEDGER_TYPES,
  ALL_LEDGER_TYPES,
  LEDGER_TYPE_DEFAULTS,
  VALID_ICON_KEYS,
  MAX_CUSTOM_LEDGERS,
  MAX_CARDS,
  ENTRY_TYPES,
  TRANSFER_CATEGORIES,
  EXPENSE_PAYMENT_METHODS,
  LEGACY_EXPENSE_PAYMENT_METHODS,
  PAYMENT_METHODS,
  PAYMENT_METHOD_LABELS,
  resolveEntryType,
  CARD_TYPES,
  CARD_TYPE_LABELS,
  INCOME_CATEGORIES,
  DEFAULT_INCOME_CATEGORY_META,
  DEFAULT_CATEGORIES,
  DEFAULT_CATEGORY_META
};
