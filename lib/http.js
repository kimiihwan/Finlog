const zlib = require('zlib');
const { VALID_USERS } = require('./constants');
const { readDb, writeDb, buildClientState } = require('./db');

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

function resolveUser(raw, fallback = 'heehwan') {
  const clean = String(raw || '').trim().toLowerCase();
  return VALID_USERS.includes(clean) ? clean : fallback;
}

function getUserKey(req) {
  return resolveUser(req.headers['x-finlog-user'] || req.query?.user || req.body?.user);
}

// Viewer key allows mutating another profile (e.g. 'shared') while returning
// client state scoped to the currently active viewer profile in a single round-trip.
function getViewerKey(req, userKey) {
  const rawViewer = req.headers['x-finlog-viewer'];
  return rawViewer ? resolveUser(rawViewer, userKey) : userKey;
}

function withDb(handler, { mutate = true, status = 200 } = {}) {
  return (req, res) => {
    try {
      const userKey = getUserKey(req);
      const viewerKey = getViewerKey(req, userKey);
      const db = readDb();
      const profile = db.profiles[userKey];
      const extra = handler({ req, res, db, userKey, viewerKey, profile }) || {};
      if (res.headersSent) return;
      if (mutate) {
        writeDb(db);
      }
      res.status(status).json({
        ...extra,
        state: buildClientState(db, viewerKey)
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
  getUserKey,
  getViewerKey,
  withDb
};
