const http = require('node:http');
const fs = require('node:fs/promises');
const fsSync = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { DatabaseSync } = require('node:sqlite');

const root = __dirname;
const dataDir = path.join(root, 'data');
const legacyDataFile = path.join(dataDir, 'issues.json');
const databaseFile = path.join(dataDir, 'cityfix.sqlite');
const port = Number(process.env.PORT || 8787);
const host = process.env.HOST || '127.0.0.1';
const categories = new Set(['Roads', 'Street lights', 'Waste', 'Accessibility', 'Other']);
const clients = new Set();
const rate = new Map();

fsSync.mkdirSync(dataDir, { recursive: true });
const database = new DatabaseSync(databaseFile, { timeout: 5000 });
database.exec(`
  PRAGMA journal_mode = WAL;
  PRAGMA foreign_keys = ON;
  PRAGMA busy_timeout = 5000;
  CREATE TABLE IF NOT EXISTS issues (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    category TEXT NOT NULL,
    place TEXT NOT NULL,
    details TEXT NOT NULL DEFAULT '',
    lat REAL NOT NULL,
    lon REAL NOT NULL,
    status TEXT NOT NULL DEFAULT 'New report',
    created_at TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS supporters (
    issue_id TEXT NOT NULL REFERENCES issues(id) ON DELETE CASCADE,
    supporter_id TEXT NOT NULL,
    PRIMARY KEY (issue_id, supporter_id)
  );
  CREATE INDEX IF NOT EXISTS issues_created_at_idx ON issues(created_at DESC);
`);

function migrateLegacyJson() {
  if (!fsSync.existsSync(legacyDataFile)) return;
  const existing = Number(database.prepare('SELECT COUNT(*) AS count FROM issues').get().count);
  if (existing > 0) return;
  const legacyIssues = JSON.parse(fsSync.readFileSync(legacyDataFile, 'utf8'));
  if (!Array.isArray(legacyIssues)) throw new Error('Legacy issue data must be a JSON array.');
  const insertIssue = database.prepare(`INSERT OR IGNORE INTO issues
    (id, title, category, place, details, lat, lon, status, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`);
  const insertSupporter = database.prepare('INSERT OR IGNORE INTO supporters (issue_id, supporter_id) VALUES (?, ?)');
  database.exec('BEGIN IMMEDIATE');
  try {
    for (const issue of legacyIssues) {
      if (!issue || !issue.id || !issue.title) continue;
      insertIssue.run(String(issue.id), String(issue.title), String(issue.category || 'Other'), String(issue.place || 'Unknown'), String(issue.details || ''), Number(issue.lat) || 0, Number(issue.lon) || 0, String(issue.status || 'New report'), String(issue.createdAt || new Date().toISOString()));
      const supporters = Array.isArray(issue.supporters) ? issue.supporters : [];
      for (const supporter of supporters) insertSupporter.run(String(issue.id), String(supporter));
      for (let index = supporters.length; index < Number(issue.supports || 0); index++) insertSupporter.run(String(issue.id), `legacy-${issue.id}-${index}`);
    }
    database.exec('COMMIT');
  } catch (error) {
    database.exec('ROLLBACK');
    throw error;
  }
}
migrateLegacyJson();

function listIssues() {
  return database.prepare(`SELECT i.id, i.title, i.category, i.place, i.details, i.lat, i.lon, i.status,
      COUNT(s.supporter_id) AS supports, i.created_at AS createdAt
    FROM issues i LEFT JOIN supporters s ON s.issue_id = i.id
    GROUP BY i.id ORDER BY i.created_at DESC`).all();
}

function getIssue(id) {
  return database.prepare(`SELECT i.id, i.title, i.category, i.place, i.details, i.lat, i.lon, i.status,
      COUNT(s.supporter_id) AS supports, i.created_at AS createdAt
    FROM issues i LEFT JOIN supporters s ON s.issue_id = i.id
    WHERE i.id = ? GROUP BY i.id`).get(id) || null;
}

function insertIssue(issue) {
  database.prepare(`INSERT INTO issues
    (id, title, category, place, details, lat, lon, status, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`).run(issue.id, issue.title, issue.category, issue.place, issue.details, issue.lat, issue.lon, issue.status, issue.createdAt);
  broadcast();
}

function addSupport(issueId, supporterId) {
  if (!getIssue(issueId)) return null;
  database.prepare('INSERT OR IGNORE INTO supporters (issue_id, supporter_id) VALUES (?, ?)').run(issueId, supporterId);
  const issue = getIssue(issueId);
  broadcast();
  return { supports: issue.supports, supported: true };
}

function sendJson(res, status, value) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(value));
}

function allowLocalFileOrigin(req, res) {
  const origin = req.headers.origin;
  if (origin === 'null') {
    res.setHeader('Access-Control-Allow-Origin', 'null');
    res.setHeader('Vary', 'Origin');
  }
  if (req.method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': origin === 'null' ? 'null' : 'same-origin',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
      'Access-Control-Max-Age': '600',
      'Vary': 'Origin'
    });
    res.end();
    return false;
  }
  return true;
}

function broadcast() {
  const payload = `event: issues\ndata: ${JSON.stringify(listIssues())}\n\n`;
  for (const client of clients) client.write(payload);
}

function limited(req, limit) {
  const key = req.socket.remoteAddress || 'unknown';
  const now = Date.now();
  const record = rate.get(key) || { start: now, count: 0 };
  if (now - record.start > 60 * 60 * 1000) { record.start = now; record.count = 0; }
  record.count++;
  rate.set(key, record);
  return record.count > limit;
}

async function readBody(req, maxBytes = 12000) {
  let body = '';
  for await (const chunk of req) {
    body += chunk;
    if (Buffer.byteLength(body) > maxBytes) throw Object.assign(new Error('Request is too large.'), { status: 413 });
  }
  try { return JSON.parse(body || '{}'); }
  catch { throw Object.assign(new Error('Invalid JSON.'), { status: 400 }); }
}

const server = http.createServer(async (req, res) => {
  try {
    if (!allowLocalFileOrigin(req, res)) return;
    const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);

    if (url.pathname === '/api/health' && req.method === 'GET') {
      const issues = listIssues();
      return sendJson(res, 200, { ok: true, service: 'CityFix API', version: 1, reports: issues.length, liveConnections: clients.size });
    }
    if (url.pathname === '/api/docs' && req.method === 'GET') return sendJson(res, 200, {
      service: 'CityFix API', version: 1,
      endpoints: [
        { method: 'GET', path: '/api/health', description: 'Service health, report count, and live connection count.' },
        { method: 'GET', path: '/api/issues', description: 'List public issue reports.' },
        { method: 'GET', path: '/api/issues/:id', description: 'Get one public issue report.' },
        { method: 'POST', path: '/api/issues', description: 'Create a report with title, category, place, details, lat, and lon.' },
        { method: 'POST', path: '/api/issues/:id/support', description: 'Support a report once per browser ID.' },
        { method: 'GET', path: '/api/events', description: 'Server-sent events stream for live report and support updates.' }
      ]
    });
    if (url.pathname === '/api/events' && req.method === 'GET') {
      res.writeHead(200, {
        'Content-Type': 'text/event-stream; charset=utf-8',
        'Cache-Control': 'no-cache, no-transform',
        'Connection': 'keep-alive',
        'X-Accel-Buffering': 'no'
      });
      res.write(`event: issues\ndata: ${JSON.stringify(listIssues())}\n\n`);
      clients.add(res);
      const heartbeat = setInterval(() => res.write(': keepalive\n\n'), 25000);
      res.on('close', () => { clearInterval(heartbeat); clients.delete(res); });
      return;
    }
    if (url.pathname === '/api/issues' && req.method === 'GET') return sendJson(res, 200, listIssues());
    const issueMatch = url.pathname.match(/^\/api\/issues\/([\w-]+)$/);
    if (issueMatch && req.method === 'GET') {
      const issue = getIssue(issueMatch[1]);
      if (!issue) return sendJson(res, 404, { error: 'Report not found.' });
      return sendJson(res, 200, issue);
    }

    if (url.pathname === '/api/issues' && req.method === 'POST') {
      if (limited(req, 30)) return sendJson(res, 429, { error: 'Too many reports from this connection. Try again later.' });
      const input = await readBody(req);
      const title = String(input.title || '').trim();
      const place = String(input.place || '').trim();
      const category = String(input.category || 'Other');
      const details = String(input.details || '').trim();
      const lat = Number(input.lat), lon = Number(input.lon);
      if (!title || title.length > 120) return sendJson(res, 400, { error: 'Add a title up to 120 characters.' });
      if (!place || place.length > 120) return sendJson(res, 400, { error: 'Add a location up to 120 characters.' });
      if (!categories.has(category)) return sendJson(res, 400, { error: 'Choose a valid issue type.' });
      if (!Number.isFinite(lat) || lat < -90 || lat > 90 || !Number.isFinite(lon) || lon < -180 || lon > 180) return sendJson(res, 400, { error: 'Choose a valid map location.' });
      if (details.length > 600) return sendJson(res, 400, { error: 'Details must be 600 characters or fewer.' });
      const issue = {
        id: crypto.randomUUID(), title, category, place, details,
        lat, lon, status: 'New report',
        createdAt: new Date().toISOString()
      };
      insertIssue(issue);
      return sendJson(res, 201, getIssue(issue.id));
    }

    const supportMatch = url.pathname.match(/^\/api\/issues\/([\w-]+)\/support$/);
    if (supportMatch && req.method === 'POST') {
      if (limited(req, 120)) return sendJson(res, 429, { error: 'Too many requests. Try again later.' });
      const input = await readBody(req, 2000);
      const supporter = String(input.supporter || '').slice(0, 80);
      if (!supporter) return sendJson(res, 400, { error: 'A browser support ID is required.' });
      const result = addSupport(supportMatch[1], supporter);
      if (!result) return sendJson(res, 404, { error: 'Report not found.' });
      return sendJson(res, 200, result);
    }

    if (url.pathname.startsWith('/api/')) return sendJson(res, 404, { error: 'API route not found.' });
    if (req.method !== 'GET' && req.method !== 'HEAD') return sendJson(res, 405, { error: 'Method not allowed.' });
    const relative = url.pathname === '/' ? 'index.html' : decodeURIComponent(url.pathname.slice(1));
    if (relative === 'server.cjs' || relative.startsWith('data/')) return sendJson(res, 403, { error: 'Forbidden.' });
    const file = path.resolve(root, relative);
    if (!file.startsWith(root + path.sep) && file !== path.join(root, 'index.html')) return sendJson(res, 403, { error: 'Forbidden.' });
    const ext = path.extname(file).toLowerCase();
    const types = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg' };
    const contents = await fs.readFile(file);
    res.writeHead(200, { 'Content-Type': types[ext] || 'application/octet-stream', 'X-Content-Type-Options': 'nosniff' });
    if (req.method === 'HEAD') return res.end();
    return res.end(contents);
  } catch (error) {
    const status = error.status || (error.code === 'ENOENT' ? 404 : 500);
    if (!res.headersSent) sendJson(res, status, { error: error.status ? error.message : error.code === 'ENOENT' ? 'Not found.' : 'Server error.' });
    else res.end();
    if (!error.status && error.code !== 'ENOENT') console.error(error);
  }
});

server.listen(port, host, () => console.log(`CityFix live tracker listening at http://localhost:${port}`));
