const express = require('express');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const INITIAL_DB_PATH = path.join(__dirname, 'data', 'db.json');
const DATA_DIR = process.env.DATA_DIR ? path.resolve(process.env.DATA_DIR) : path.join(__dirname, 'data');
const DB_PATH = path.join(DATA_DIR, 'db.json');

const VALID_USERS = ['woodam', 'heehwan', 'shared'];

// Restrict production access strictly to https://ourfinlog.web.app
app.use((req, res, next) => {
  if (process.env.NODE_ENV === 'production') {
    const forwardedHost = String(req.headers['x-forwarded-host'] || '').toLowerCase();
    const host = String(req.headers.host || '').toLowerCase();
    const isAllowed =
      forwardedHost.includes('ourfinlog.web.app') ||
      host.includes('ourfinlog.web.app') ||
      host.startsWith('localhost') ||
      host.startsWith('127.0.0.1');
    if (!isAllowed) {
      return res
        .status(403)
        .set('Content-Type', 'text/plain; charset=utf-8')
        .send('허용되지 않은 접속 주소입니다. https://ourfinlog.web.app 주소로만 접속 가능합니다.');
    }
  }
  next();
});

app.use(express.json({ limit: '5mb' }));
app.use(express.static(path.join(__dirname, 'public')));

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
  '교통/차량': { iconKey: 'car', color: '#0284c7' },
  '주거/통신': { iconKey: 'home', color: '#4f46e5' },
  '생활/쇼핑': { iconKey: 'bag', color: '#db2777' },
  '문화/여가': { iconKey: 'ticket', color: '#7c3aed' },
  '의료/건강': { iconKey: 'heart', color: '#e11d48' },
  '저축': { iconKey: 'coin', color: '#059669' },
  '기타': { iconKey: 'tag', color: '#0d9488' }
};

function getSampleProfileData() {
  return {
    assets: [
      { id: 'asset-1', name: '주거래 입출금/비상금 통장', type: '예금/비상금', initialAmount: 0, memo: '생활 예비비 및 비상금 계좌', createdAt: '2026-09-01T09:00' },
      { id: 'asset-2', name: '청년 도약 정기적금', type: '정기적금', initialAmount: 0, memo: '만기 2028년 / 월 70만원 납입 중', createdAt: '2026-09-01T09:00' },
      { id: 'asset-3', name: '주택청약종합저축', type: '주택청약', initialAmount: 0, memo: '월 10만원 자동이체', createdAt: '2026-09-01T09:00' },
      { id: 'asset-4', name: '해외주식/ETF 계좌', type: '주식/ETF', initialAmount: 0, memo: 'S&P500 및 나스닥 적립식 모아가는 계좌', createdAt: '2026-09-01T09:00' }
    ],
    expenses: [
      { id: 'exp-sep-1', title: '9월 청년 도약 정기적금 납입', category1: '저축', category2: '정기적금', amount: 700000, datetime: '2026-09-05T10:00', linkedAssetId: 'asset-2', memo: '9월분 정기적금 자동이체' },
      { id: 'exp-sep-2', title: '9월 주택청약 납입', category1: '저축', category2: '주택청약', amount: 100000, datetime: '2026-09-05T10:05', linkedAssetId: 'asset-3', memo: '청약 정기 납입' },
      { id: 'exp-sep-3', title: 'S&P500 ETF 정기 매수', category1: '저축', category2: '주식/ETF', amount: 400000, datetime: '2026-09-10T14:20', linkedAssetId: 'asset-4', memo: '9월 적립식 투자' },
      { id: 'exp-sep-4', title: '9월 관리비 및 공과금', category1: '주거/통신', category2: '월세/관리비', amount: 215000, datetime: '2026-09-07T11:30', linkedAssetId: '', memo: '여름철 에어컨 전기세 포함' },
      { id: 'exp-sep-5', title: '대형마트 주간 장보기', category1: '식비', category2: '식재료/마트', amount: 142000, datetime: '2026-09-08T19:40', linkedAssetId: '', memo: '' },
      { id: 'exp-oct-1', title: '10월 청년 도약 정기적금 납입', category1: '저축', category2: '정기적금', amount: 700000, datetime: '2026-10-05T10:00', linkedAssetId: 'asset-2', memo: '10월분 정기적금 자동이체' },
      { id: 'exp-oct-2', title: '10월 주택청약 납입', category1: '저축', category2: '주택청약', amount: 100000, datetime: '2026-10-05T10:05', linkedAssetId: 'asset-3', memo: '청약 정기 납입' },
      { id: 'exp-oct-3', title: '미국 ETF 적립식 매수', category1: '저축', category2: '주식/ETF', amount: 500000, datetime: '2026-10-10T14:00', linkedAssetId: 'asset-4', memo: '이번 달은 투자금 10만원 증액' },
      { id: 'exp-oct-4', title: '10월 아파트 관리비 및 공과금', category1: '주거/통신', category2: '월세/관리비', amount: 175000, datetime: '2026-10-07T10:30', linkedAssetId: '', memo: '' },
      { id: 'exp-oct-5', title: '마트 신선식품 장보기', category1: '식비', category2: '식재료/마트', amount: 168000, datetime: '2026-10-04T18:20', linkedAssetId: '', memo: '' }
    ]
  };
}

function getSeedData() {
  return {
    categories: structuredClone(DEFAULT_CATEGORIES),
    categoryMeta: structuredClone(DEFAULT_CATEGORY_META),
    devRequests: [],
    profiles: {
      woodam: { assets: [], expenses: [] },
      heehwan: getSampleProfileData(),
      shared: { assets: [], expenses: [] }
    }
  };
}

function ensureDb() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(DB_PATH)) {
    if (DB_PATH !== INITIAL_DB_PATH && fs.existsSync(INITIAL_DB_PATH)) {
      fs.copyFileSync(INITIAL_DB_PATH, DB_PATH);
    } else {
      fs.writeFileSync(DB_PATH, JSON.stringify(getSeedData(), null, 2), 'utf8');
    }
  }
}

function readDb() {
  ensureDb();
  const data = JSON.parse(fs.readFileSync(DB_PATH, 'utf8'));
  let migrated = false;

  if (!data.categories) {
    data.categories = structuredClone(DEFAULT_CATEGORIES);
    migrated = true;
  }
  if (Array.isArray(data.categories['교통']) && !data.categories['교통'].includes('자전거/바이크')) {
    data.categories['교통'].push('자전거/바이크');
    migrated = true;
  }
  if (!data.categoryMeta) {
    data.categoryMeta = {};
    migrated = true;
  }
  Object.keys(data.categories).forEach((catName) => {
    if (!data.categoryMeta[catName]) {
      data.categoryMeta[catName] = DEFAULT_CATEGORY_META[catName]
        ? { ...DEFAULT_CATEGORY_META[catName] }
        : { iconKey: 'tag', color: '#0d9488' };
      migrated = true;
    }
  });

  if (!Array.isArray(data.devRequests)) {
    data.devRequests = [];
    migrated = true;
  }

  // Migrate legacy single-profile db.json into multi-user profiles (woodam, heehwan, shared)
  if (!data.profiles || typeof data.profiles !== 'object') {
    const legacyAssets = Array.isArray(data.assets) ? data.assets : [];
    const legacyExpenses = Array.isArray(data.expenses) ? data.expenses : [];
    data.profiles = {
      woodam: { assets: [], expenses: [] },
      heehwan: { assets: legacyAssets, expenses: legacyExpenses },
      shared: { assets: [], expenses: [] }
    };
    delete data.assets;
    delete data.expenses;
    migrated = true;
  }

  VALID_USERS.forEach((u) => {
    if (!data.profiles[u] || typeof data.profiles[u] !== 'object') {
      data.profiles[u] = { assets: [], expenses: [], budgets: {} };
      migrated = true;
    }
    if (!Array.isArray(data.profiles[u].assets)) {
      data.profiles[u].assets = [];
      migrated = true;
    }
    if (!Array.isArray(data.profiles[u].expenses)) {
      data.profiles[u].expenses = [];
      migrated = true;
    }
    if (!data.profiles[u].budgets || typeof data.profiles[u].budgets !== 'object') {
      data.profiles[u].budgets = {};
      migrated = true;
    }
    // Clean up any legacy auto-synced mirror entries or alsoShared flags
    const beforeLen = data.profiles[u].expenses.length;
    if (u === 'shared') {
      data.profiles[u].expenses = data.profiles[u].expenses.filter((e) => !e.sharedOriginId);
      if (data.profiles[u].expenses.length !== beforeLen) {
        migrated = true;
      }
    } else {
      data.profiles[u].expenses.forEach((e) => {
        if (e.alsoShared !== undefined) {
          delete e.alsoShared;
          migrated = true;
        }
      });
    }
  });

  if (migrated) {
    writeDb(data);
  }
  return data;
}

function writeDb(data) {
  ensureDb();
  fs.writeFileSync(DB_PATH, JSON.stringify(data, null, 2), 'utf8');
}

function getUserKey(req) {
  const raw =
    req.headers['x-finlog-user'] ||
    req.query?.user ||
    req.body?.user ||
    'heehwan';
  const clean = String(raw).trim().toLowerCase();
  return VALID_USERS.includes(clean) ? clean : 'heehwan';
}

const USER_LABEL_MAP = {
  woodam: '우담',
  heehwan: '희환',
  shared: '공동'
};

function buildClientState(db, userKey) {
  const u = VALID_USERS.includes(userKey) ? userKey : 'heehwan';
  const profile = db.profiles[u] || { assets: [], expenses: [], budgets: {} };
  return {
    user: u,
    categories: db.categories,
    categoryMeta: db.categoryMeta,
    assets: profile.assets,
    expenses: profile.expenses,
    budgets: profile.budgets || {},
    devRequests: db.devRequests || [],
    allProfiles: {
      woodam: {
        assets: db.profiles.woodam?.assets || [],
        expenses: db.profiles.woodam?.expenses || [],
        budgets: db.profiles.woodam?.budgets || {}
      },
      heehwan: {
        assets: db.profiles.heehwan?.assets || [],
        expenses: db.profiles.heehwan?.expenses || [],
        budgets: db.profiles.heehwan?.budgets || {}
      },
      shared: {
        assets: db.profiles.shared?.assets || [],
        expenses: db.profiles.shared?.expenses || [],
        budgets: db.profiles.shared?.budgets || {}
      }
    },
    profileCounts: {
      woodam: {
        expenses: (db.profiles.woodam?.expenses || []).length,
        assets: (db.profiles.woodam?.assets || []).length
      },
      heehwan: {
        expenses: (db.profiles.heehwan?.expenses || []).length,
        assets: (db.profiles.heehwan?.assets || []).length
      },
      shared: {
        expenses: (db.profiles.shared?.expenses || []).length,
        assets: (db.profiles.shared?.assets || []).length
      }
    }
  };
}

function ensureCategoryPair(db, c1, c2) {
  if (!db.categories[c1]) db.categories[c1] = [];
  if (c2 && !db.categories[c1].includes(c2)) db.categories[c1].push(c2);
  if (!db.categoryMeta) db.categoryMeta = {};
  if (!db.categoryMeta[c1]) {
    db.categoryMeta[c1] = DEFAULT_CATEGORY_META[c1]
      ? { ...DEFAULT_CATEGORY_META[c1] }
      : { iconKey: 'tag', color: '#0d9488' };
  }
}

// Get state for active user
app.get('/api/state', (req, res) => {
  try {
    const db = readDb();
    const userKey = getUserKey(req);
    res.json(buildClientState(db, userKey));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

function addMonthsToIsoDatetime(isoStr, monthOffset) {
  if (!monthOffset) return String(isoStr || '');
  const [datePart, timePart = '12:00'] = String(isoStr || '').split('T');
  const [y, m, d] = (datePart || '').split('-').map(Number);
  if (!y || !m || !d) return String(isoStr || '');
  const totalMonths = y * 12 + (m - 1) + monthOffset;
  const targetY = Math.floor(totalMonths / 12);
  const targetM = (totalMonths % 12) + 1;
  const maxDayInTargetMonth = new Date(targetY, targetM, 0).getDate();
  const targetD = Math.min(d, maxDayInTargetMonth);
  const nextDatePart = `${targetY}-${String(targetM).padStart(2, '0')}-${String(targetD).padStart(2, '0')}`;
  return `${nextDatePart}T${timePart}`;
}

function createInstallmentExpenseItems({
  baseId,
  groupId,
  title,
  category1,
  category2,
  totalAmount,
  baseDatetime,
  linkedAssetId,
  place,
  memo,
  months
}) {
  const cleanTitle = String(title).trim();
  const cleanC1 = String(category1).trim();
  const cleanC2 = String(category2).trim();
  const cleanPlace = place ? String(place).trim() : '';
  const cleanMemo = memo ? String(memo).trim() : '';
  const cleanTotal = Math.max(0, Math.round(Number(totalAmount) || 0));

  if (months <= 1 || cleanC1 === '저축') {
    return [
      {
        id: baseId || 'exp-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6),
        title: cleanTitle,
        category1: cleanC1,
        category2: cleanC2,
        amount: cleanTotal,
        datetime: String(baseDatetime),
        linkedAssetId: cleanC1 === '저축' ? (linkedAssetId || '') : '',
        place: cleanPlace,
        memo: cleanMemo
      }
    ];
  }

  const instGroupId = groupId || 'inst-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6);
  const baseAmt = Math.floor(cleanTotal / months);
  const remainder = cleanTotal - baseAmt * months;
  const items = [];

  for (let i = 0; i < months; i++) {
    const itemAmt = i === 0 ? baseAmt + remainder : baseAmt;
    items.push({
      id:
        i === 0 && baseId
          ? baseId
          : 'exp-' + Date.now() + '-' + i + '-' + Math.random().toString(36).slice(2, 6),
      title: cleanTitle,
      category1: cleanC1,
      category2: cleanC2,
      amount: itemAmt,
      datetime: addMonthsToIsoDatetime(baseDatetime, i),
      linkedAssetId: '',
      place: cleanPlace,
      memo: cleanMemo,
      installmentMonths: months,
      installmentCurrent: i + 1,
      installmentTotalAmount: cleanTotal,
      installmentGroupId: instGroupId
    });
  }
  return items;
}

// Add Expense (scoped to active user)
app.post('/api/expenses', (req, res) => {
  try {
    const userKey = getUserKey(req);
    const { title, category1, category2, amount, datetime, linkedAssetId, place, memo, installmentMonths } = req.body;
    if (!title || !category1 || !category2 || amount === undefined || !datetime) {
      return res.status(400).json({ error: '필수 항목(지출명, 분류, 상세분류, 금액, 지출시간)을 입력해주세요.' });
    }
    const db = readDb();
    const profile = db.profiles[userKey];
    const months = category1 === '저축' ? 1 : Math.max(1, Math.min(60, Math.round(Number(installmentMonths) || 1)));
    const newItems = createInstallmentExpenseItems({
      title,
      category1,
      category2,
      totalAmount: amount,
      baseDatetime: datetime,
      linkedAssetId,
      place,
      memo,
      months
    });
    ensureCategoryPair(db, String(category1).trim(), String(category2).trim());
    profile.expenses.push(...newItems);
    writeDb(db);
    res.status(201).json({ expense: newItems[0], expenses: newItems, state: buildClientState(db, userKey) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Update Expense (scoped to active user)
app.put('/api/expenses/:id', (req, res) => {
  try {
    const userKey = getUserKey(req);
    const { id } = req.params;
    const { title, category1, category2, amount, datetime, linkedAssetId, place, memo, installmentMonths } = req.body;
    const db = readDb();
    const profile = db.profiles[userKey];
    const idx = profile.expenses.findIndex((e) => e.id === id);
    if (idx === -1) {
      return res.status(404).json({ error: '지출 내역을 찾을 수 없습니다.' });
    }
    const prevExp = profile.expenses[idx];
    const months =
      category1 === '저축'
        ? 1
        : Math.max(
            1,
            Math.min(
              60,
              Math.round(
                Number(installmentMonths !== undefined ? installmentMonths : prevExp.installmentMonths || 1) || 1
              )
            )
          );

    if (prevExp.installmentGroupId || months > 1) {
      const oldGroupId = prevExp.installmentGroupId;
      const firstGroupItem = oldGroupId
        ? profile.expenses.find(
            (e) => e.installmentGroupId === oldGroupId && Number(e.installmentCurrent || 1) === 1
          )
        : null;
      const preservedBaseId = firstGroupItem ? firstGroupItem.id : prevExp.id;
      if (oldGroupId) {
        profile.expenses = profile.expenses.filter((e) => e.installmentGroupId !== oldGroupId);
      } else {
        profile.expenses.splice(idx, 1);
      }
      const updatedItems = createInstallmentExpenseItems({
        baseId: preservedBaseId,
        groupId: months > 1 ? oldGroupId : undefined,
        title,
        category1,
        category2,
        totalAmount: amount,
        baseDatetime: datetime,
        linkedAssetId,
        place: place !== undefined ? place : prevExp.place || '',
        memo,
        months
      });
      profile.expenses.push(...updatedItems);
      ensureCategoryPair(db, String(category1).trim(), String(category2).trim());
      writeDb(db);
      return res.json({ expense: updatedItems[0], expenses: updatedItems, state: buildClientState(db, userKey) });
    }

    const updated = {
      ...prevExp,
      title: String(title).trim(),
      category1: String(category1).trim(),
      category2: String(category2).trim(),
      amount: Number(amount) || 0,
      datetime: String(datetime),
      linkedAssetId: category1 === '저축' ? (linkedAssetId || '') : '',
      place: place !== undefined ? String(place).trim() : (prevExp.place || ''),
      memo: memo ? String(memo).trim() : ''
    };
    delete updated.alsoShared;
    delete updated.paidBy;
    delete updated.sharedOriginId;
    delete updated.sharedOriginUser;
    delete updated.installmentMonths;
    delete updated.installmentCurrent;
    delete updated.installmentTotalAmount;
    delete updated.installmentGroupId;

    profile.expenses[idx] = updated;
    ensureCategoryPair(db, updated.category1, updated.category2);
    writeDb(db);
    res.json({ expense: updated, state: buildClientState(db, userKey) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Delete Expenses by Month (YYYY-MM, scoped to active user; also cleans linked installment groups)
app.delete('/api/expenses/month/:ym', (req, res) => {
  try {
    const userKey = getUserKey(req);
    const { ym } = req.params;
    if (!ym || !/^\d{4}-\d{2}$/.test(ym)) {
      return res.status(400).json({ error: '유효한 연월(YYYY-MM)을 지정해주세요.' });
    }
    const db = readDb();
    const profile = db.profiles[userKey];
    const beforeCount = profile.expenses.length;

    const affectedInstGroups = new Set();
    let monthDeletedCount = 0;
    profile.expenses.forEach((e) => {
      if ((e.datetime || '').slice(0, 7) === ym) {
        monthDeletedCount += 1;
        if (e.installmentGroupId) {
          affectedInstGroups.add(e.installmentGroupId);
        }
      }
    });

    profile.expenses = profile.expenses.filter((e) => {
      if ((e.datetime || '').slice(0, 7) === ym) return false;
      if (e.installmentGroupId && affectedInstGroups.has(e.installmentGroupId)) return false;
      return true;
    });

    const deletedCount = beforeCount - profile.expenses.length;
    const installmentExtraDeletedCount = Math.max(0, deletedCount - monthDeletedCount);
    writeDb(db);
    res.json({
      deletedCount,
      monthDeletedCount,
      installmentExtraDeletedCount,
      state: buildClientState(db, userKey)
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Delete Single Expense (scoped to active user; deletes installment group if part of installment)
app.delete('/api/expenses/:id', (req, res) => {
  try {
    const userKey = getUserKey(req);
    const { id } = req.params;
    const db = readDb();
    const profile = db.profiles[userKey];
    const target = profile.expenses.find((e) => e.id === id);
    if (target && target.installmentGroupId && req.query.single !== 'true') {
      profile.expenses = profile.expenses.filter((e) => e.installmentGroupId !== target.installmentGroupId);
    } else {
      profile.expenses = profile.expenses.filter((e) => e.id !== id);
    }
    writeDb(db);
    res.json({ state: buildClientState(db, userKey) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Add Manual Asset (scoped to active user)
app.post('/api/assets', (req, res) => {
  try {
    const userKey = getUserKey(req);
    const { name, type, initialAmount, targetAmount, memo } = req.body;
    if (!name) {
      return res.status(400).json({ error: '계좌명을 입력해주세요.' });
    }
    const db = readDb();
    const profile = db.profiles[userKey];
    const newAsset = {
      id: 'asset-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6),
      name: String(name).trim(),
      type: String(type || '예금/비상금').trim(),
      initialAmount: Number(initialAmount) || 0,
      targetAmount: Math.max(0, Number(targetAmount) || 0),
      memo: memo ? String(memo).trim() : '',
      createdAt: new Date().toISOString().slice(0, 16)
    };
    profile.assets.push(newAsset);
    writeDb(db);
    res.status(201).json({ asset: newAsset, state: buildClientState(db, userKey) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Update Manual Asset (scoped to active user)
app.put('/api/assets/:id', (req, res) => {
  try {
    const userKey = getUserKey(req);
    const { id } = req.params;
    const { name, type, initialAmount, targetAmount, memo } = req.body;
    const db = readDb();
    const profile = db.profiles[userKey];
    const idx = profile.assets.findIndex((a) => a.id === id);
    if (idx === -1) {
      return res.status(404).json({ error: '자산 항목을 찾을 수 없습니다.' });
    }
    profile.assets[idx] = {
      ...profile.assets[idx],
      name: String(name).trim(),
      type: String(type || '예금/비상금').trim(),
      initialAmount: Number(initialAmount) || 0,
      targetAmount:
        targetAmount !== undefined
          ? Math.max(0, Number(targetAmount) || 0)
          : Number(profile.assets[idx].targetAmount || 0),
      memo: memo ? String(memo).trim() : ''
    };
    writeDb(db);
    res.json({ asset: profile.assets[idx], state: buildClientState(db, userKey) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Delete Manual Asset (scoped to active user)
app.delete('/api/assets/:id', (req, res) => {
  try {
    const userKey = getUserKey(req);
    const { id } = req.params;
    const db = readDb();
    const profile = db.profiles[userKey];
    profile.assets = profile.assets.filter((a) => a.id !== id);
    profile.expenses = profile.expenses.map((e) => (e.linkedAssetId === id ? { ...e, linkedAssetId: '' } : e));
    writeDb(db);
    res.json({ state: buildClientState(db, userKey) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Shared Category Management Endpoints (shared across all users)
app.post('/api/categories', (req, res) => {
  try {
    const userKey = getUserKey(req);
    const { category1, category2, iconKey, color } = req.body;
    if (!category1) {
      return res.status(400).json({ error: '분류 이름을 입력해주세요.' });
    }
    const db = readDb();
    const c1 = String(category1).trim();
    const c2 = category2 ? String(category2).trim() : '기타';
    const isNewGroup = !db.categories[c1];
    ensureCategoryPair(db, c1, c2);
    if (!db.categoryMeta) db.categoryMeta = {};
    if (iconKey || color || isNewGroup) {
      const existingMeta = db.categoryMeta[c1] || DEFAULT_CATEGORY_META[c1] || { iconKey: 'tag', color: '#0d9488' };
      db.categoryMeta[c1] = {
        iconKey: iconKey ? String(iconKey).trim() : existingMeta.iconKey,
        color: color ? String(color).trim() : existingMeta.color
      };
    }
    writeDb(db);
    res.json({ state: buildClientState(db, userKey) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/categories/group', (req, res) => {
  try {
    const userKey = getUserKey(req);
    const { oldName, newName, iconKey, color } = req.body;
    if (!oldName || !newName) {
      return res.status(400).json({ error: '변경할 분류 이름을 입력해주세요.' });
    }
    const oldTrim = String(oldName).trim();
    const newTrim = String(newName).trim();
    const db = readDb();
    if (!db.categories[oldTrim]) {
      return res.status(404).json({ error: '기존 분류를 찾을 수 없습니다.' });
    }

    if (!db.categoryMeta) db.categoryMeta = {};
    const prevMeta = db.categoryMeta[oldTrim] || DEFAULT_CATEGORY_META[oldTrim] || { iconKey: 'tag', color: '#0d9488' };
    const updatedMeta = {
      iconKey: iconKey ? String(iconKey).trim() : prevMeta.iconKey,
      color: color ? String(color).trim() : prevMeta.color
    };

    if (oldTrim !== newTrim) {
      const updatedCategories = {};
      Object.keys(db.categories).forEach((key) => {
        if (key === oldTrim) {
          const merged = new Set([...(db.categories[newTrim] || []), ...db.categories[oldTrim]]);
          updatedCategories[newTrim] = Array.from(merged);
        } else if (key !== newTrim) {
          updatedCategories[key] = db.categories[key];
        }
      });
      db.categories = updatedCategories;
      delete db.categoryMeta[oldTrim];
      db.categoryMeta[newTrim] = updatedMeta;
      VALID_USERS.forEach((u) => {
        db.profiles[u].expenses = db.profiles[u].expenses.map((e) =>
          e.category1 === oldTrim ? { ...e, category1: newTrim } : e
        );
        if (db.profiles[u].budgets && db.profiles[u].budgets[oldTrim] !== undefined) {
          db.profiles[u].budgets[newTrim] =
            (Number(db.profiles[u].budgets[newTrim]) || 0) + (Number(db.profiles[u].budgets[oldTrim]) || 0);
          delete db.profiles[u].budgets[oldTrim];
        }
      });
    } else {
      db.categoryMeta[oldTrim] = updatedMeta;
    }

    writeDb(db);
    res.json({ state: buildClientState(db, userKey) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Update Monthly Category Target Budgets (scoped to active user)
app.put('/api/budgets', (req, res) => {
  try {
    const userKey = getUserKey(req);
    const { budgets } = req.body;
    if (!budgets || typeof budgets !== 'object') {
      return res.status(400).json({ error: '유효한 목표 지출 설정 데이터가 필요합니다.' });
    }
    const db = readDb();
    const profile = db.profiles[userKey];
    const cleanBudgets = {};
    Object.entries(budgets).forEach(([cat1, amt]) => {
      const n = Math.max(0, Math.round(Number(amt) || 0));
      if (n > 0) {
        cleanBudgets[String(cat1).trim()] = n;
      }
    });
    profile.budgets = cleanBudgets;
    writeDb(db);
    res.json({ budgets: profile.budgets, state: buildClientState(db, userKey) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/categories/group', (req, res) => {
  try {
    const userKey = getUserKey(req);
    const { category1 } = req.body;
    if (!category1) {
      return res.status(400).json({ error: '삭제할 분류를 지정해주세요.' });
    }
    const targetC1 = String(category1).trim();
    const db = readDb();

    // Count existing expenses using this category across all profiles
    let migratedCount = 0;
    VALID_USERS.forEach((u) => {
      (db.profiles[u]?.expenses || []).forEach((e) => {
        if (e.category1 === targetC1) migratedCount += 1;
      });
      if (db.profiles[u]?.budgets && db.profiles[u].budgets[targetC1] !== undefined) {
        delete db.profiles[u].budgets[targetC1];
      }
    });

    delete db.categories[targetC1];
    if (db.categoryMeta) delete db.categoryMeta[targetC1];

    let fallbackCategory = '기타';
    let fallbackSub = '기타지출';

    if (migratedCount > 0 || Object.keys(db.categories).length === 0) {
      if (targetC1 === '기타') {
        const remainingKeys = Object.keys(db.categories);
        if (remainingKeys.length > 0) {
          fallbackCategory = remainingKeys[0];
          fallbackSub = db.categories[fallbackCategory][0] || '기타';
        } else {
          fallbackCategory = '기타';
          fallbackSub = '기타지출';
        }
      }
      ensureCategoryPair(db, fallbackCategory, fallbackSub);

      if (migratedCount > 0) {
        VALID_USERS.forEach((u) => {
          db.profiles[u].expenses = (db.profiles[u].expenses || []).map((e) => {
            if (e.category1 === targetC1) {
              const subExists = (db.categories[fallbackCategory] || []).includes(e.category2);
              if (!subExists && e.category2) {
                ensureCategoryPair(db, fallbackCategory, e.category2);
              }
              return {
                ...e,
                category1: fallbackCategory,
                category2: e.category2 || fallbackSub
              };
            }
            return e;
          });
        });
      }
    }

    writeDb(db);
    res.json({ migratedCount, fallbackCategory, state: buildClientState(db, userKey) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/categories/sub', (req, res) => {
  try {
    const userKey = getUserKey(req);
    const { category1, oldSubName, newSubName } = req.body;
    if (!category1 || !oldSubName || !newSubName) {
      return res.status(400).json({ error: '변경할 상세분류 이름을 입력해주세요.' });
    }
    const c1 = String(category1).trim();
    const oldSub = String(oldSubName).trim();
    const newSub = String(newSubName).trim();
    const db = readDb();
    if (!db.categories[c1]) {
      return res.status(404).json({ error: '해당 분류를 찾을 수 없습니다.' });
    }
    db.categories[c1] = Array.from(new Set(db.categories[c1].map((item) => (item === oldSub ? newSub : item))));
    VALID_USERS.forEach((u) => {
      db.profiles[u].expenses = db.profiles[u].expenses.map((e) =>
        e.category1 === c1 && e.category2 === oldSub ? { ...e, category2: newSub } : e
      );
    });
    writeDb(db);
    res.json({ state: buildClientState(db, userKey) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/categories/sub', (req, res) => {
  try {
    const userKey = getUserKey(req);
    const { category1, category2 } = req.body;
    if (!category1 || !category2) {
      return res.status(400).json({ error: '삭제할 상세분류를 지정해주세요.' });
    }
    const c1 = String(category1).trim();
    const c2 = String(category2).trim();
    const db = readDb();
    if (db.categories[c1]) {
      db.categories[c1] = db.categories[c1].filter((sub) => sub !== c2);
      if (db.categories[c1].length === 0) {
        db.categories[c1] = [c2 === '기타' ? '일반' : '기타'];
      }
    }
    const fallbackSub = (db.categories[c1] && db.categories[c1][0]) || '기타';
    let migratedCount = 0;
    VALID_USERS.forEach((u) => {
      db.profiles[u].expenses = (db.profiles[u].expenses || []).map((e) => {
        if (e.category1 === c1 && e.category2 === c2) {
          migratedCount += 1;
          return { ...e, category2: fallbackSub };
        }
        return e;
      });
    });

    writeDb(db);
    res.json({ migratedCount, fallbackSub, state: buildClientState(db, userKey) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Shared Dev / Feature Request Board Endpoints (shared across all users)
app.post('/api/dev-requests', (req, res) => {
  try {
    const userKey = getUserKey(req);
    const { content, author, tag } = req.body;
    if (!content || !String(content).trim()) {
      return res.status(400).json({ error: '요구사항 내용을 입력해주세요.' });
    }
    const db = readDb();
    const item = {
      id: 'req-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6),
      author: String(author || '공동').trim(),
      tag: String(tag || '기능요청').trim(),
      content: String(content).trim(),
      status: 'open',
      createdAt: new Date().toISOString()
    };
    db.devRequests.unshift(item);
    writeDb(db);
    res.status(201).json({ devRequest: item, state: buildClientState(db, userKey) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/dev-requests/:id', (req, res) => {
  try {
    const userKey = getUserKey(req);
    const { id } = req.params;
    const { status, content, tag, author } = req.body;
    const db = readDb();
    const idx = db.devRequests.findIndex((r) => r.id === id);
    if (idx === -1) {
      return res.status(404).json({ error: '요구사항 항목을 찾을 수 없습니다.' });
    }
    if (status !== undefined) db.devRequests[idx].status = status === 'done' ? 'done' : 'open';
    if (content !== undefined && String(content).trim()) {
      db.devRequests[idx].content = String(content).trim();
    }
    if (tag !== undefined && String(tag).trim()) {
      db.devRequests[idx].tag = String(tag).trim();
    }
    if (author !== undefined && String(author).trim()) {
      db.devRequests[idx].author = String(author).trim();
    }
    writeDb(db);
    res.json({ devRequest: db.devRequests[idx], state: buildClientState(db, userKey) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/dev-requests/:id', (req, res) => {
  try {
    const userKey = getUserKey(req);
    const { id } = req.params;
    const db = readDb();
    db.devRequests = db.devRequests.filter((r) => r.id !== id);
    writeDb(db);
    res.json({ state: buildClientState(db, userKey) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Reset to Sample Data or Empty Data (scoped to active user)
app.post('/api/reset', (req, res) => {
  try {
    const userKey = getUserKey(req);
    const { mode } = req.body;
    const db = readDb();
    if (mode === 'empty') {
      db.profiles[userKey] = { assets: [], expenses: [], budgets: {} };
    } else {
      const sample = getSampleProfileData();
      sample.expenses.forEach((e) => ensureCategoryPair(db, e.category1, e.category2));
      db.profiles[userKey] = { ...sample, budgets: db.profiles[userKey]?.budgets || {} };
    }
    writeDb(db);
    res.json({ state: buildClientState(db, userKey) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Import JSON Backup (scoped to active user, merges categories & budgets if present)
app.post('/api/import', (req, res) => {
  try {
    const userKey = getUserKey(req);
    const { categories, categoryMeta, budgets, assets, expenses } = req.body;
    if (!Array.isArray(assets) || !Array.isArray(expenses)) {
      return res.status(400).json({ error: '유효하지 않은 백업 파일 형식입니다.' });
    }
    const db = readDb();
    if (categories && typeof categories === 'object') {
      Object.entries(categories).forEach(([c1, subs]) => {
        if (!db.categories[c1]) db.categories[c1] = [];
        if (Array.isArray(subs)) {
          subs.forEach((s) => ensureCategoryPair(db, c1, s));
        }
      });
    }
    if (categoryMeta && typeof categoryMeta === 'object') {
      db.categoryMeta = { ...db.categoryMeta, ...categoryMeta };
    }
    const cleanBudgets = {};
    if (budgets && typeof budgets === 'object') {
      Object.entries(budgets).forEach(([cat1, amt]) => {
        const n = Math.max(0, Math.round(Number(amt) || 0));
        if (n > 0) cleanBudgets[String(cat1).trim()] = n;
      });
    } else if (db.profiles[userKey]?.budgets) {
      Object.assign(cleanBudgets, db.profiles[userKey].budgets);
    }
    db.profiles[userKey] = { assets, expenses, budgets: cleanBudgets };
    writeDb(db);
    res.json({ state: buildClientState(db, userKey) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.listen(PORT, '0.0.0.0', () => {
  ensureDb();
  console.log(`Finlog server running at http://localhost:${PORT} (DB: ${DB_PATH})`);
});
