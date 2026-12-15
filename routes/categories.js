const express = require('express');
const { DEFAULT_CATEGORY_META } = require('../lib/constants');
const { ensureCategoryPair } = require('../lib/db');
const { HttpError, withDb } = require('../lib/http');

const router = express.Router();

// Add Category Group or Subcategory (shared across all users)
router.post(
  '/',
  withDb(({ req, db }) => {
    const { category1, category2, iconKey, color } = req.body;
    if (!category1) {
      throw new HttpError(400, '분류 이름을 입력해주세요.');
    }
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
  })
);

// Rename / Update Category Group (shared across all users)
router.put(
  '/group',
  withDb(({ req, db }) => {
    const { oldName, newName, iconKey, color } = req.body;
    if (!oldName || !newName) {
      throw new HttpError(400, '변경할 분류 이름을 입력해주세요.');
    }
    const oldTrim = String(oldName).trim();
    const newTrim = String(newName).trim();
    if (!db.categories[oldTrim]) {
      throw new HttpError(404, '기존 분류를 찾을 수 없습니다.');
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
      Object.keys(db.profiles || {}).forEach((u) => {
        if (!db.profiles[u]) return;
        db.profiles[u].expenses = (db.profiles[u].expenses || []).map((e) =>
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
  })
);

// Delete Category Group (migrates existing expenses across all users)
router.delete(
  '/group',
  withDb(({ req, db }) => {
    const { category1 } = req.body;
    if (!category1) {
      throw new HttpError(400, '삭제할 분류를 지정해주세요.');
    }
    const targetC1 = String(category1).trim();

    let migratedCount = 0;
    Object.keys(db.profiles || {}).forEach((u) => {
      if (!db.profiles[u]) return;
      (db.profiles[u].expenses || []).forEach((e) => {
        if (e.category1 === targetC1) migratedCount += 1;
      });
      if (db.profiles[u].budgets && db.profiles[u].budgets[targetC1] !== undefined) {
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
        }
      }
      ensureCategoryPair(db, fallbackCategory, fallbackSub);

      if (migratedCount > 0) {
        Object.keys(db.profiles || {}).forEach((u) => {
          if (!db.profiles[u]) return;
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

    return { migratedCount, fallbackCategory };
  })
);

// Rename Subcategory
router.put(
  '/sub',
  withDb(({ req, db }) => {
    const { category1, oldSubName, newSubName } = req.body;
    if (!category1 || !oldSubName || !newSubName) {
      throw new HttpError(400, '변경할 상세분류 이름을 입력해주세요.');
    }
    const c1 = String(category1).trim();
    const oldSub = String(oldSubName).trim();
    const newSub = String(newSubName).trim();
    if (!db.categories[c1]) {
      throw new HttpError(404, '해당 분류를 찾을 수 없습니다.');
    }
    db.categories[c1] = Array.from(new Set(db.categories[c1].map((item) => (item === oldSub ? newSub : item))));
    Object.keys(db.profiles || {}).forEach((u) => {
      if (!db.profiles[u]) return;
      db.profiles[u].expenses = (db.profiles[u].expenses || []).map((e) =>
        e.category1 === c1 && e.category2 === oldSub ? { ...e, category2: newSub } : e
      );
    });
  })
);

// Delete Subcategory
router.delete(
  '/sub',
  withDb(({ req, db }) => {
    const { category1, category2 } = req.body;
    if (!category1 || !category2) {
      throw new HttpError(400, '삭제할 상세분류를 지정해주세요.');
    }
    const c1 = String(category1).trim();
    const c2 = String(category2).trim();
    if (db.categories[c1]) {
      db.categories[c1] = db.categories[c1].filter((sub) => sub !== c2);
      if (db.categories[c1].length === 0) {
        db.categories[c1] = [c2 === '기타' ? '일반' : '기타'];
      }
    }
    const fallbackSub = (db.categories[c1] && db.categories[c1][0]) || '기타';
    let migratedCount = 0;
    Object.keys(db.profiles || {}).forEach((u) => {
      if (!db.profiles[u]) return;
      db.profiles[u].expenses = (db.profiles[u].expenses || []).map((e) => {
        if (e.category1 === c1 && e.category2 === c2) {
          migratedCount += 1;
          return { ...e, category2: fallbackSub };
        }
        return e;
      });
    });

    return { migratedCount, fallbackSub };
  })
);

module.exports = router;
