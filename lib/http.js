const zlib = require('zlib');
const { VALID_USERS, ALL_LEDGERS_KEY } = require('./constants');
const { readDb, writeDb, getValidLedgerIds, buildClientState } = require('./db');

const GZIP_MIN_BYTES = 1024;
const GZIP_MIME_RE = /^(application\/(json|javascript)|text\/|image\/svg\+xml)/i;

function gzipMiddleware(req, res, next) {
  const acceptEncoding = String(req.headers['accept-encoding'] || '');
  if (req.method === 'HEAD' || !/\bgzip\b/i.test(acceptEncoding)) {
    return next();
  }

  const origSend = res.send.bind(res);
  res.send = function (body) {
    if (res.headersSent || res.getHeader('Content-Encoding') || !body) {
      return origSend(body);
    }
    const contentType = String(res.getHeader('Content-Type') || '');
    if (contentType && !GZIP_MIME_RE.test(contentType)) {
      return origSend(body);
    }
    const buf = Buffer.isBuffer(body) ? body : Buffer.from(String(body), 'utf8');
    if (buf.byteLength < GZIP_MIN_BYTES) {
      return origSend(body);
    }
    const compressed = zlib.gzipSync(buf, { level: zlib.constants.Z_BEST_SPEED });
    res.setHeader('Content-Encoding', 'gzip');
    res.setHeader('Vary', 'Accept-Encoding');
    res.removeHeader('Content-Length');
    return origSend(compressed);
  };

  next();
}

class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

function resolveUser(raw, db = null, fallback = 'heehwan') {
  const clean = String(raw || '').trim().toLowerCase();
  if (!clean) return fallback;
  const validIds = db ? getValidLedgerIds(db) : VALID_USERS;
  const matched = validIds.find((id) => String(id).toLowerCase() === clean);
  return matched || fallback;
}

function getRawUserParam(req) {
  return String(req.headers['x-finlog-user'] || req.query?.user || req.body?.user || '')
    .trim()
    .toLowerCase();
}

function getUserKey(req, db = null) {
  return resolveUser(req.headers['x-finlog-user'] || req.query?.user || req.body?.user, db);
}

// Viewer key allows mutating another profile (e.g. 'shared') while returning
// client state scoped to the currently active viewer profile in a single round-trip.
function getViewerKey(req, userKey, db = null) {
  const rawViewer = String(req.headers['x-finlog-viewer'] || '').trim().toLowerCase();
  if (rawViewer === ALL_LEDGERS_KEY) return ALL_LEDGERS_KEY;
  return rawViewer ? resolveUser(rawViewer, db, userKey) : userKey;
}

function withDb(handler, { mutate = true, status = 200, allowAllLedgers = false } = {}) {
  return (req, res) => {
    try {
      if (mutate && !allowAllLedgers && getRawUserParam(req) === ALL_LEDGERS_KEY) {
        throw new HttpError(400, '전체 합산 모드에서는 대상 가계부를 선택해야 합니다.');
      }
      const db = readDb();
      const userKey = getUserKey(req, db);
      const viewerKey = getViewerKey(req, userKey, db);
      const profile = db.profiles[userKey];
      const extra = handler({ req, res, db, userKey, viewerKey, profile }) || {};
      if (res.headersSent) return;
      if (mutate) {
        writeDb(db);
      }
      const candidateViewer = extra.nextViewerKey || viewerKey;
      const finalViewerKey =
        candidateViewer === ALL_LEDGERS_KEY || db.profiles[candidateViewer]
          ? candidateViewer
          : 'heehwan';
      res.status(status).json({
        ...extra,
        state: buildClientState(db, finalViewerKey)
      });
    } catch (err) {
      const code = err instanceof HttpError ? err.status : 500;
      res.status(code).json({ error: err.message });
    }
  };
}

module.exports = {
  HttpError,
  gzipMiddleware,
  resolveUser,
  getRawUserParam,
  getUserKey,
  getViewerKey,
  withDb
};
