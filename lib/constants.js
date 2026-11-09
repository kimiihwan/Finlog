const VALID_USERS = ['woodam', 'heehwan', 'shared'];

const USER_LABEL_MAP = {
  woodam: '우담',
  heehwan: '희환',
  shared: '공동'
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
  '기타': { iconKey: 'tag', color: '#64748b' }
};

module.exports = {
  VALID_USERS,
  USER_LABEL_MAP,
  DEFAULT_CATEGORIES,
  DEFAULT_CATEGORY_META
};
