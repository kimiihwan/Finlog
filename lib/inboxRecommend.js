const { getValidLedgerIds } = require('./db');
const { EXPENSE_PAYMENT_METHODS, resolveEntryType } = require('./constants');

const CATEGORY_RULES = [
  {
    cat1Candidates: ['카페/간식', '간식'],
    cat1Keywords: /카페|간식|커피|음료|디저트|베이커리|스타벅스|투썸|이디야|메가커피|컴포즈|빽다방/i,
    subRules: [
      { re: /디저트|베이커리|빵|케이크|파리바게뜨|뚜레쥬르/i, cat2Candidates: ['디저트/베이커리', '빵'] },
      { re: /아이스크림|베스킨|배스킨/i, cat2Candidates: ['아이스크림', '디저트/베이커리'] },
      { re: /간식|편의점|과자|gs25|cu|세븐일레븐/i, cat2Candidates: ['간식/편의점', '과자'] },
      { re: /커피|음료|카페|스타벅스|투썸|이디야|메가커피/i, cat2Candidates: ['커피/음료', '음료'] }
    ],
    defaultCat2Candidates: ['커피/음료', '음료']
  },
  {
    cat1Candidates: ['식비'],
    cat1Keywords: /식비|식사|외식|음식|술|유흥|맛집|식당|배달/i,
    subRules: [
      { re: /배달|배민|요기요|쿠팡이츠/i, cat2Candidates: ['배달음식', '저녁', '야식'] },
      { re: /식재료|마트|장보기|반찬|정육|수산|이마트|홈플러스|롯데마트|트레이더스/i, cat2Candidates: ['식재료/마트', '식재료'] },
      { re: /회식|모임|술|호프|주점|유흥|음주/i, cat2Candidates: ['회식/모임', '음주'] },
      { re: /아침|모닝/i, cat2Candidates: ['아침', '외식/식사'] },
      { re: /브런치/i, cat2Candidates: ['브런치', '외식/식사'] },
      { re: /점심/i, cat2Candidates: ['점심', '외식/식사'] },
      { re: /저녁/i, cat2Candidates: ['저녁', '외식/식사'] },
      { re: /야식/i, cat2Candidates: ['야식', '배달음식'] }
    ],
    defaultCat2Candidates: ['외식/식사', '점심', '저녁']
  },
  {
    cat1Candidates: ['교통/차량', '교통'],
    cat1Keywords: /교통|차량|자동차|대중교통|택시|주유|지하철|버스|티머니/i,
    subRules: [
      { re: /지하철|코레일/i, cat2Candidates: ['지하철', '대중교통'] },
      { re: /버스/i, cat2Candidates: ['버스', '대중교통'] },
      { re: /택시|카카오t|우버/i, cat2Candidates: ['택시'] },
      { re: /주차|주유|세차|정비|톨게이트|하이패스|차량|자동차/i, cat2Candidates: ['주유/주차', '주차', '렌트카'] },
      { re: /기차|ktx|srt|시외버스|고속버스/i, cat2Candidates: ['기차/시외버스', '버스'] },
      { re: /따릉이|자전거|바이크|킥보드/i, cat2Candidates: ['공유자전거', '자전거/바이크', '대중교통'] }
    ],
    defaultCat2Candidates: ['대중교통', '지하철', '버스']
  },
  {
    cat1Candidates: ['주거/통신', '라이프'],
    cat1Keywords: /주거|통신|공과금|관리비|월세|구독|라이프|미용실|세탁/i,
    subRules: [
      { re: /공과금|전기|가스|수도/i, cat2Candidates: ['공과금(전기/가스/수도)', '공과금'] },
      { re: /통신|휴대폰|핸드폰|인터넷|skt|kt|lg|알뜰폰/i, cat2Candidates: ['통신비', '통신'] },
      { re: /구독|ott|넷플릭스|유튜브|멜론|스포티파이|멤버십/i, cat2Candidates: ['구독서비스', '구독'] },
      { re: /미용실|헤어컷|이발/i, cat2Candidates: ['미용실'] },
      { re: /세탁|클린업|크린토피아/i, cat2Candidates: ['세탁'] }
    ],
    defaultCat2Candidates: ['월세/관리비', '구독', '통신']
  },
  {
    cat1Candidates: ['생활/쇼핑', '생필품', '쇼핑'],
    cat1Keywords: /생활|쇼핑|패션|뷰티|미용|의류|가전|가구|온라인|생필품|올리브영|쿠팡|다이소/i,
    subRules: [
      { re: /화장품|뷰티|올리브영/i, cat2Candidates: ['화장품/뷰티', '화장품'] },
      { re: /의류|잡화|패션|옷|신발|가방|무신사|유니클로|자라/i, cat2Candidates: ['의류/잡화', '패션'] },
      { re: /가전|가구|인테리어|전자제품/i, cat2Candidates: ['가전/가구', '전자제품', '인테리어', '가전'] },
      { re: /온라인|쿠팡|네이버|11번가|지마켓|알리/i, cat2Candidates: ['온라인쇼핑', '생필품'] }
    ],
    defaultCat2Candidates: ['생필품', '패션']
  },
  {
    cat1Candidates: ['문화/여가', '취미'],
    cat1Keywords: /문화|여가|취미|여행|숙박|운동|도서|교육|자기계발|레저|헬스|영화/i,
    subRules: [
      { re: /헬스|운동|필라테스|수영|피트니스/i, cat2Candidates: ['운동/취미', '헬스장'] },
      { re: /도서|책|서점|교보|예스24|교육|강의|학원/i, cat2Candidates: ['도서/교육', '도서'] },
      { re: /여행|숙박|항공|호텔|펜션|리조트/i, cat2Candidates: ['여행/숙박', '여행'] },
      { re: /pc방|게임|당구|노래방/i, cat2Candidates: ['운동/취미', 'PC방', '노래방', '당구장'] }
    ],
    defaultCat2Candidates: ['영화/공연/전시', '도서', '헬스장']
  },
  {
    cat1Candidates: ['의료/건강', '건강'],
    cat1Keywords: /의료|건강|병원|약국|치과|안과|검진/i,
    subRules: [
      { re: /약국|약/i, cat2Candidates: ['약국'] },
      { re: /검진/i, cat2Candidates: ['건강검진', '병원/진료'] },
      { re: /영양제|건강식품|비타민|홍삼/i, cat2Candidates: ['영양제/건강식품', '약국'] }
    ],
    defaultCat2Candidates: ['병원/진료', '병원']
  },
  {
    cat1Candidates: ['저축'],
    cat1Keywords: /저축|적금|예금|청약|투자|연금|주식|etf|펀드|irp|isa/i,
    subRules: [
      { re: /자유적금/i, cat2Candidates: ['자유적금', '적금'] },
      { re: /청약/i, cat2Candidates: ['주택청약', '청약'] },
      { re: /예금|비상금/i, cat2Candidates: ['예금/비상금', '적금'] },
      { re: /연금|irp/i, cat2Candidates: ['연금저축', '적금'] },
      { re: /주식|etf|투자|펀드|증권|isa/i, cat2Candidates: ['주식/ETF', '적금'] }
    ],
    defaultCat2Candidates: ['정기적금', '적금']
  },
  {
    cat1Candidates: ['기타', '선물', '금융', '회비'],
    cat1Keywords: /경조사|선물|모임|회비|기타|금융|보험|이자|세금/i,
    subRules: [
      { re: /경조사|축의금|부의금|선물|생일/i, cat2Candidates: ['경조사/선물', '경조사', '생일선물'] },
      { re: /회비|모임|데이트/i, cat2Candidates: ['모임회비', '데이트'] },
      { re: /보험|이자|세금/i, cat2Candidates: ['보험', '이자', '세금', '기타지출'] }
    ],
    defaultCat2Candidates: ['기타지출', '용돈']
  }
];

const INCOME_CATEGORY_RULES = [
  { re: /급여|월급|상여|성과급|연봉|주급|보너스/i, category: '급여' },
  { re: /부수입|용돈벌이|알바|프리랜서|강의료|외주|부업/i, category: '부수입' },
  { re: /이자|배당|금융|수익|매도|투자수익|캐시백|포인트/i, category: '금융수입' },
  { re: /환급|지원금|보조금|연말정산|정산|환불/i, category: '환급/지원' },
  { re: /용돈|선물|경조사|축의금|생일/i, category: '용돈/선물' }
];

function mapIncomeCategoryFromRow(row) {
  const combined = `${row?.rawCategory1 || ''} ${row?.rawCategory2 || ''} ${row?.rawTitle || ''} ${row?.rawMemo || ''}`;
  const matched = INCOME_CATEGORY_RULES.find((rule) => rule.re.test(combined));
  return matched ? matched.category : '기타수입';
}

function normalizeKey(str) {
  return String(str || '').replace(/\s+/g, '').toLowerCase();
}

function getFallbackCategoryPair(categories) {
  const cats = categories && typeof categories === 'object' ? categories : {};
  if (Array.isArray(cats['기타']) && cats['기타'].length > 0) {
    const preferred = cats['기타'].includes('기타지출') ? '기타지출' : cats['기타'][0];
    return { category1: '기타', category2: preferred };
  }
  const firstValid = Object.keys(cats).find(
    (k) => Array.isArray(cats[k]) && cats[k].length > 0
  );
  if (firstValid) {
    return { category1: firstValid, category2: cats[firstValid][0] };
  }
  return { category1: '기타', category2: '기타지출' };
}

function pickFirstExistingCategory1(categories, candidates) {
  for (const c1 of candidates || []) {
    if (Array.isArray(categories[c1]) && categories[c1].length > 0) {
      return c1;
    }
  }
  return '';
}

function pickSubCategory(subList, subRules, defaultCandidates, combinedAll) {
  if (!Array.isArray(subList) || subList.length === 0) return '';

  // 1. Direct keyword overlap with actual existing sub-categories in mainDb
  const lowerCombined = String(combinedAll || '').toLowerCase();
  for (const sub of subList) {
    const cleanSub = String(sub || '').trim().toLowerCase();
    if (cleanSub && lowerCombined.includes(cleanSub)) {
      return sub;
    }
  }

  // 2. Match subRules against existing sub-categories
  for (const rule of subRules || []) {
    if (rule.re.test(combinedAll)) {
      const hit = (rule.cat2Candidates || []).find((c2) => subList.includes(c2));
      if (hit) return hit;
    }
  }

  // 3. Default candidates
  const defHit = (defaultCandidates || []).find((c2) => subList.includes(c2));
  if (defHit) return defHit;

  return subList[0];
}

function mapCategoryFromRule(row, mainDb) {
  const categories = mainDb?.categories || {};
  const rawC1 = String(row.rawCategory1 || '').trim();
  const rawC2 = String(row.rawCategory2 || '').trim();
  const combinedCat = `${rawC1} ${rawC2}`;
  const combinedAll = `${rawC1} ${rawC2} ${row.rawTitle || ''} ${row.rawMemo || ''}`;

  // 1. Savings transfer priority
  if (
    row.rawType === '이체' &&
    row.status === 'pending' &&
    Array.isArray(categories['저축']) &&
    categories['저축'].length > 0
  ) {
    const savingsRule = CATEGORY_RULES.find((r) => r.cat1Candidates.includes('저축'));
    const cat2 = pickSubCategory(
      categories['저축'],
      savingsRule.subRules,
      savingsRule.defaultCat2Candidates,
      combinedAll
    );
    return { category1: '저축', category2: cat2, matched: true };
  }

  // 2. Direct match against existing mainDb.categories keys
  if (rawC1 && Array.isArray(categories[rawC1]) && categories[rawC1].length > 0) {
    const matchedRule = CATEGORY_RULES.find((r) => r.cat1Candidates.includes(rawC1));
    const exactSub = rawC2 && categories[rawC1].includes(rawC2)
      ? rawC2
      : pickSubCategory(
          categories[rawC1],
          matchedRule?.subRules,
          matchedRule?.defaultCat2Candidates,
          combinedAll
        );
    return { category1: rawC1, category2: exactSub, matched: true };
  }

  // 3. Rule-based mapping using rawCategory1 / rawCategory2 first, then title fallback
  let matchedRule = CATEGORY_RULES.find((r) => r.cat1Keywords.test(combinedCat));
  if (!matchedRule) {
    matchedRule = CATEGORY_RULES.find((r) => r.cat1Keywords.test(combinedAll));
  }

  if (matchedRule) {
    const targetCat1 = pickFirstExistingCategory1(categories, matchedRule.cat1Candidates);
    if (targetCat1) {
      const targetCat2 = pickSubCategory(
        categories[targetCat1],
        matchedRule.subRules,
        matchedRule.defaultCat2Candidates,
        combinedAll
      );
      return {
        category1: targetCat1,
        category2: targetCat2,
        matched: true
      };
    }
  }

  const fallback = getFallbackCategoryPair(categories);
  return { category1: fallback.category1, category2: fallback.category2, matched: false };
}

function buildHistoryIndex(mainDb, validLedgerIds) {
  const index = new Map();
  const categories = mainDb?.categories || {};

  validLedgerIds.forEach((ledgerId) => {
    const profile = mainDb?.profiles?.[ledgerId];
    const expenses = Array.isArray(profile?.expenses) ? profile.expenses : [];
    const assets = Array.isArray(profile?.assets) ? profile.assets : [];
    const assetIds = new Set(assets.map((a) => a.id));

    expenses.forEach((exp) => {
      const normTitle = normalizeKey(exp.title);
      if (!normTitle) return;

      const entryType = resolveEntryType(exp);
      const c1 = String(exp.category1 || '').trim();
      const c2 = String(exp.category2 || '').trim();
      const isGeneralTransfer = entryType === 'transfer' && c1 === '이체' && Boolean(c2);
      if (!isGeneralTransfer && (!Array.isArray(categories[c1]) || !categories[c1].includes(c2))) {
        return;
      }

      const linkedAssetId =
        entryType === 'transfer' && c1 === '저축' && exp.linkedAssetId && assetIds.has(exp.linkedAssetId)
          ? exp.linkedAssetId
          : '';

      if (!index.has(normTitle)) {
        index.set(normTitle, new Map());
      }
      const buckets = index.get(normTitle);
      const tupleKey = `${ledgerId}|${entryType}|${c1}|${c2}|${linkedAssetId}`;
      const prev = buckets.get(tupleKey);
      const dt = String(exp.datetime || '');

      if (prev) {
        prev.count += 1;
        if (dt > prev.latestDatetime) prev.latestDatetime = dt;
      } else {
        buckets.set(tupleKey, {
          targetLedgerId: ledgerId,
          entryType,
          category1: c1,
          category2: c2,
          linkedAssetId,
          count: 1,
          latestDatetime: dt
        });
      }
    });
  });

  return index;
}

function recommendPaymentForRow(rawPaymentMethod, mainDb, inboxDb) {
  const pm = String(rawPaymentMethod || '').trim();
  const cards = Array.isArray(mainDb?.cards) ? mainDb.cards : [];
  const cardById = new Map(cards.map((c) => [c.id, c]));
  const paymentMethodCardMap =
    inboxDb && typeof inboxDb.paymentMethodCardMap === 'object'
      ? inboxDb.paymentMethodCardMap
      : {};

  // 1. Learned mapping from previous confirmations (normalize legacy 'pay'/'other' safely)
  if (pm && paymentMethodCardMap[pm] && typeof paymentMethodCardMap[pm] === 'object') {
    const learned = paymentMethodCardMap[pm];
    const learnedPm = typeof learned.paymentMethod === 'string' ? learned.paymentMethod.trim() : '';
    const learnedCardId = typeof learned.cardId === 'string' ? learned.cardId.trim() : '';
    if (learnedPm === 'card') {
      const card = learnedCardId ? cardById.get(learnedCardId) : null;
      return {
        expensePaymentMethod: 'card',
        cardId: card ? card.id : '',
        cardName: card ? card.name : ''
      };
    }
    if (learnedPm === 'pay') {
      const card = learnedCardId ? cardById.get(learnedCardId) : null;
      if (card) {
        return {
          expensePaymentMethod: 'card',
          cardId: card.id,
          cardName: card.name
        };
      }
      return {
        expensePaymentMethod: '',
        cardId: '',
        cardName: ''
      };
    }
    if (EXPENSE_PAYMENT_METHODS.includes(learnedPm)) {
      return {
        expensePaymentMethod: learnedPm,
        cardId: '',
        cardName: ''
      };
    }
    return {
      expensePaymentMethod: '',
      cardId: '',
      cardName: ''
    };
  }

  if (!pm) {
    return { expensePaymentMethod: '', cardId: '', cardName: '' };
  }

  const normPm = normalizeKey(pm);

  // 2. Conservative exact cash match
  if (normPm === '현금') {
    return { expensePaymentMethod: 'cash', cardId: '', cardName: '' };
  }

  // 3. Conservative exact normalized card name match
  const exactCard = cards.find((c) => normalizeKey(c.name) === normPm);
  if (exactCard) {
    return {
      expensePaymentMethod: 'card',
      cardId: exactCard.id,
      cardName: exactCard.name
    };
  }

  // 4. Unique last4 digit-boundary match
  const last4Matches = cards.filter((c) => {
    const last4 = String(c.last4 || '').trim();
    if (!/^\d{4}$/.test(last4)) return false;
    return new RegExp(`(?<!\\d)${last4}(?!\\d)`).test(pm);
  });
  if (last4Matches.length === 1) {
    return {
      expensePaymentMethod: 'card',
      cardId: last4Matches[0].id,
      cardName: last4Matches[0].name
    };
  }

  return { expensePaymentMethod: '', cardId: '', cardName: '' };
}

function finalizeRecommendedPayment(category1, rawPaymentRec, entryType = 'expense') {
  if (entryType === 'transfer' || String(category1 || '').trim() === '저축') {
    return {
      expensePaymentMethod: 'transfer',
      cardId: '',
      cardName: ''
    };
  }
  return rawPaymentRec || { expensePaymentMethod: '', cardId: '', cardName: '' };
}

function createRecommender(
  mainDb,
  inboxDb,
  defaultLedgerId = 'heehwan',
  { forceLedgerId = '' } = {}
) {
  const validLedgerIds = getValidLedgerIds(mainDb);
  const safeDefaultLedgerId = validLedgerIds.includes(defaultLedgerId)
    ? defaultLedgerId
    : validLedgerIds[0] || 'heehwan';
  const cleanForceLedgerId = String(forceLedgerId || '').trim().toLowerCase();
  const effectiveLedgerId =
    cleanForceLedgerId && validLedgerIds.includes(cleanForceLedgerId) ? cleanForceLedgerId : '';
  const historyIndex = buildHistoryIndex(mainDb, validLedgerIds);
  const paymentMethodMap =
    inboxDb && typeof inboxDb.paymentMethodLedgerMap === 'object'
      ? inboxDb.paymentMethodLedgerMap
      : {};

  return function recommend(row) {
    if (String(row?.rawType || '').trim() === '수입') {
      return {
        targetLedgerId: effectiveLedgerId || safeDefaultLedgerId,
        entryType: 'income',
        incomeCategory: mapIncomeCategoryFromRow(row),
        category1: '기타',
        category2: '기타지출',
        linkedAssetId: '',
        expensePaymentMethod: '',
        cardId: '',
        cardName: '',
        recommendSource: 'category_map'
      };
    }

    const normTitle = normalizeKey(row.rawTitle || row.title);
    const rawPaymentRec = recommendPaymentForRow(row.paymentMethod, mainDb, inboxDb);

    // 1. History-based recommendation (most frequent matching title across all ledgers)
    if (normTitle && historyIndex.has(normTitle)) {
      const candidates = Array.from(historyIndex.get(normTitle).values());
      if (candidates.length > 0) {
        candidates.sort((a, b) => {
          if (b.count !== a.count) return b.count - a.count;
          return b.latestDatetime.localeCompare(a.latestDatetime);
        });
        const best = candidates[0];
        const recEntryType = best.entryType || resolveEntryType({ category1: best.category1 });
        const recLedgerId = effectiveLedgerId || best.targetLedgerId;
        const recLinkedAssetId =
          effectiveLedgerId && effectiveLedgerId !== best.targetLedgerId
            ? ''
            : best.linkedAssetId;
        return {
          targetLedgerId: recLedgerId,
          entryType: recEntryType,
          incomeCategory: '',
          category1: best.category1,
          category2: best.category2,
          linkedAssetId: recLinkedAssetId,
          ...finalizeRecommendedPayment(best.category1, rawPaymentRec, recEntryType),
          recommendSource: 'history'
        };
      }
    }

    const mappedCategory = mapCategoryFromRule(row, mainDb);
    const recEntryType =
      String(row.rawType || '').trim() === '이체' || mappedCategory.category1 === '저축'
        ? 'transfer'
        : 'expense';
    const paymentRec = finalizeRecommendedPayment(
      mappedCategory.category1,
      rawPaymentRec,
      recEntryType
    );

    // 2. Payment-method learned ledger recommendation
    const pm = String(row.paymentMethod || '').trim();
    const learnedLedger = pm ? paymentMethodMap[pm] : '';
    if (learnedLedger && validLedgerIds.includes(learnedLedger)) {
      return {
        targetLedgerId: effectiveLedgerId || learnedLedger,
        entryType: recEntryType,
        incomeCategory: '',
        category1: mappedCategory.category1,
        category2: mappedCategory.category2,
        linkedAssetId: '',
        ...paymentRec,
        recommendSource: 'payment_method'
      };
    }

    // 3. Banksalad category mapping / fallback
    return {
      targetLedgerId: effectiveLedgerId || safeDefaultLedgerId,
      entryType: recEntryType,
      incomeCategory: '',
      category1: mappedCategory.category1,
      category2: mappedCategory.category2,
      linkedAssetId: '',
      ...paymentRec,
      recommendSource: mappedCategory.matched ? 'category_map' : 'fallback'
    };
  };
}

function recommendForInboxRow(
  row,
  mainDb,
  inboxDb,
  defaultLedgerId = 'heehwan',
  options = {}
) {
  const recommender = createRecommender(mainDb, inboxDb, defaultLedgerId, options);
  return recommender(row);
}

module.exports = {
  createRecommender,
  recommendForInboxRow,
  mapIncomeCategoryFromRow
};
