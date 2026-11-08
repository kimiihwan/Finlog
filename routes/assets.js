const express = require('express');
const { HttpError, withDb } = require('../lib/http');

const router = express.Router();

// Add Manual Asset (scoped to active user)
router.post(
  '/',
  withDb(
    ({ req, profile }) => {
      const { name, type, initialAmount, targetAmount, memo } = req.body;
      if (!name) {
        throw new HttpError(400, '계좌명을 입력해주세요.');
      }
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
      return { asset: newAsset };
    },
    { status: 201 }
  )
);

// Update Manual Asset (scoped to active user)
router.put(
  '/:id',
  withDb(({ req, profile }) => {
    const { id } = req.params;
    const { name, type, initialAmount, targetAmount, memo } = req.body;
    const idx = profile.assets.findIndex((a) => a.id === id);
    if (idx === -1) {
      throw new HttpError(404, '자산 항목을 찾을 수 없습니다.');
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
    return { asset: profile.assets[idx] };
  })
);

// Delete Manual Asset (scoped to active user)
router.delete(
  '/:id',
  withDb(({ req, profile }) => {
    const { id } = req.params;
    profile.assets = profile.assets.filter((a) => a.id !== id);
    profile.expenses = profile.expenses.map((e) => (e.linkedAssetId === id ? { ...e, linkedAssetId: '' } : e));
  })
);

module.exports = router;
