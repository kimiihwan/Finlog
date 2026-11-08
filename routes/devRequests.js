const express = require('express');
const { HttpError, withDb } = require('../lib/http');

const router = express.Router();

// Shared Dev / Feature Request Board Endpoints (shared across all users)
router.post(
  '/',
  withDb(
    ({ req, db }) => {
      const { content, author, tag } = req.body;
      if (!content || !String(content).trim()) {
        throw new HttpError(400, '요구사항 내용을 입력해주세요.');
      }
      const item = {
        id: 'req-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6),
        author: String(author || '공동').trim(),
        tag: String(tag || '기능요청').trim(),
        content: String(content).trim(),
        status: 'open',
        createdAt: new Date().toISOString()
      };
      db.devRequests.unshift(item);
      return { devRequest: item };
    },
    { status: 201 }
  )
);

router.put(
  '/:id',
  withDb(({ req, db }) => {
    const { id } = req.params;
    const { status, content, tag, author } = req.body;
    const idx = db.devRequests.findIndex((r) => r.id === id);
    if (idx === -1) {
      throw new HttpError(404, '요구사항 항목을 찾을 수 없습니다.');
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
    return { devRequest: db.devRequests[idx] };
  })
);

router.delete(
  '/:id',
  withDb(({ req, db }) => {
    const { id } = req.params;
    db.devRequests = db.devRequests.filter((r) => r.id !== id);
  })
);

module.exports = router;
