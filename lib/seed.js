const { DEFAULT_CATEGORIES, DEFAULT_CATEGORY_META, DEFAULT_LEDGERS } = require('./constants');

function getSampleProfileData() {
  return {
    assets: [
      {
        id: 'asset-1',
        name: '주거래 입출금/비상금 통장',
        type: '예금/비상금',
        monthlyTarget: 0,
        targetAmount: 10000000,
        firstDepositDate: '2026-09-01',
        maturityDate: '',
        isInvestment: false,
        monthlyReturns: {},
        memo: '생활 예비비 및 비상금 계좌',
        createdAt: '2026-09-01T09:00'
      },
      {
        id: 'asset-2',
        name: '청년 도약 정기적금',
        type: '정기적금',
        monthlyTarget: 700000,
        targetAmount: 50000000,
        firstDepositDate: '2026-09-05',
        maturityDate: '2028-09-05',
        isInvestment: false,
        monthlyReturns: {},
        memo: '만기 2028년 / 월 70만원 납입 중',
        createdAt: '2026-09-01T09:00'
      },
      {
        id: 'asset-3',
        name: '주택청약종합저축',
        type: '주택청약',
        monthlyTarget: 100000,
        targetAmount: 10000000,
        firstDepositDate: '2026-09-05',
        maturityDate: '',
        isInvestment: false,
        monthlyReturns: {},
        memo: '월 10만원 자동이체',
        createdAt: '2026-09-01T09:00'
      },
      {
        id: 'asset-4',
        name: '해외주식/ETF 계좌',
        type: '주식/ETF',
        monthlyTarget: 500000,
        targetAmount: 30000000,
        firstDepositDate: '2026-09-10',
        maturityDate: '',
        isInvestment: true,
        monthlyReturns: {},
        memo: 'S&P500 및 나스닥 적립식 모아가는 계좌',
        createdAt: '2026-09-01T09:00'
      }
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
    ],
    incomes: []
  };
}

function getSeedData() {
  const now = new Date().toISOString();
  return {
    uiThemeVersion: 2,
    categories: structuredClone(DEFAULT_CATEGORIES),
    categoryMeta: structuredClone(DEFAULT_CATEGORY_META),
    ledgers: DEFAULT_LEDGERS.map((ledger) => ({ ...ledger, createdAt: now })),
    cards: [],
    profiles: {
      woodam: { assets: [], expenses: [], incomes: [], budgets: {} },
      heehwan: { ...getSampleProfileData(), budgets: {} },
      shared: { assets: [], expenses: [], incomes: [], budgets: {} }
    }
  };
}

module.exports = {
  getSampleProfileData,
  getSeedData
};
