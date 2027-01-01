const express = require('express');
const path = require('path');
const { DB_PATH, ensureDb } = require('./lib/db');
const { gzipMiddleware } = require('./lib/http');

const app = express();
const PORT = Number(process.env.PORT) || 3000;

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

app.use(gzipMiddleware);
app.use(express.json({ limit: '20mb' }));
app.use(
  express.static(path.join(__dirname, 'public'), {
    etag: true,
    setHeaders(res) {
      res.setHeader('Cache-Control', 'no-cache');
    }
  })
);

app.use('/api/ledgers', require('./routes/ledgers'));
app.use('/api/expenses', require('./routes/expenses'));
app.use('/api/incomes', require('./routes/incomes'));
app.use('/api/transfers', require('./routes/transfers'));
app.use('/api/cards', require('./routes/cards'));
app.use('/api/assets', require('./routes/assets'));
app.use('/api/categories', require('./routes/categories'));
app.use('/api/budgets', require('./routes/budgets'));
app.use('/api/inbox', require('./routes/inbox'));
app.use('/api', require('./routes/admin'));

app.listen(PORT, '0.0.0.0', () => {
  ensureDb();
  console.log(`Finlog server running at http://localhost:${PORT} (DB: ${DB_PATH})`);
});
