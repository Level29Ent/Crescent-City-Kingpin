// Crescent City Kingpin global leaderboard on Cloudflare Workers + SQLite Durable Object.
// Same API shape as api/leaderboard.js (GET boards, POST submission), reachable from the
// iOS app (capacitor://localhost) and the GitHub Pages web build.
const metrics = ['cleaned', 'captured', 'heat'];
const labels = { cleaned: 'Total Cash Cleaned', captured: 'Corners Captured', heat: 'Max Heat Survived' };
const FIXED_ORIGINS = new Set([
  'capacitor://localhost', 'ionic://localhost', 'https://localhost', 'http://localhost',
  'https://level29ent.github.io', 'https://level29ent.com', 'https://www.level29ent.com',
]);
function allowedOrigin(origin) {
  if (!origin) return true;
  if (FIXED_ORIGINS.has(origin)) return true;
  return /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin);
}
function corsHeaders(req) {
  const origin = req.headers.get('Origin');
  const h = { 'Cache-Control': 'no-store', 'Vary': 'Origin', 'X-Content-Type-Options': 'nosniff' };
  if (origin && allowedOrigin(origin)) {
    h['Access-Control-Allow-Origin'] = origin;
    h['Access-Control-Allow-Methods'] = 'GET, POST, OPTIONS';
    h['Access-Control-Allow-Headers'] = 'Content-Type';
  }
  return h;
}
const json = (data, status, headers) => new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json', ...headers } });

export class KingpinLeaderboard {
  constructor(ctx) {
    this.sql = ctx.storage.sql;
    this.sql.exec(`CREATE TABLE IF NOT EXISTS players (id TEXT PRIMARY KEY, name TEXT NOT NULL, updated INTEGER NOT NULL)`);
    this.sql.exec(`CREATE TABLE IF NOT EXISTS scores (metric TEXT NOT NULL, player TEXT NOT NULL, score INTEGER NOT NULL, PRIMARY KEY (metric, player))`);
    this.sql.exec(`CREATE TABLE IF NOT EXISTS daily (date TEXT NOT NULL, player TEXT NOT NULL, ms INTEGER NOT NULL, PRIMARY KEY (date, player))`);
    this.sql.exec(`CREATE TABLE IF NOT EXISTS rates (key TEXT PRIMARY KEY, expires INTEGER NOT NULL)`);
  }
  rows(q, ...a) { return this.sql.exec(q, ...a).toArray(); }
  nameOf(id) { return this.rows('SELECT name FROM players WHERE id = ?', id)[0]?.name || 'Anonymous Kingpin'; }
  list() {
    const boards = {};
    for (const m of metrics) {
      boards[labels[m]] = this.rows('SELECT player, score FROM scores WHERE metric = ? ORDER BY score DESC, player LIMIT 20', m)
        .map(r => ({ name: this.nameOf(r.player), score: Number(r.score) }));
    }
    const date = new Date().toISOString().slice(0, 10);
    boards[`Daily ${date} · milliseconds (lower is better)`] = this.rows('SELECT player, ms FROM daily WHERE date = ? ORDER BY ms ASC, player LIMIT 20', date)
      .map(r => ({ name: this.nameOf(r.player), score: Number(r.ms) }));
    return { boards, verification: 'Self-reported single-player scores' };
  }
  submit(data, ip) {
    if (!data || typeof data.name !== 'string' || !/^[a-zA-Z0-9 _-]{1,24}$/.test(data.name)) return [400, { error: 'Alias must be 1–24 letters, numbers, spaces, underscores or hyphens' }];
    const caps = { cleaned: 1e9, captured: 1e6, heat: 100 };
    if (metrics.some(m => !Number.isSafeInteger(data[m]) || data[m] < 0 || data[m] > caps[m])) return [400, { error: 'Invalid score values' }];
    const today = new Date().toISOString().slice(0, 10);
    if (data.daily && (data.daily.date !== today || !Number.isSafeInteger(data.daily.ms) || data.daily.ms < 1000 || data.daily.ms > 86400000)) return [400, { error: 'Invalid daily time' }];
    const now = Date.now();
    this.sql.exec('DELETE FROM rates WHERE expires <= ?', now);
    if (this.rows('SELECT key FROM rates WHERE key = ?', ip).length) return [429, { error: 'Please wait 60 seconds between submissions' }];
    this.sql.exec('INSERT INTO rates(key, expires) VALUES (?, ?)', ip, now + 60000);
    const id = typeof data.playerId === 'string' && /^[a-f0-9-]{36}$/.test(data.playerId) ? data.playerId : crypto.randomUUID();
    this.sql.exec('INSERT INTO players(id, name, updated) VALUES (?, ?, ?) ON CONFLICT(id) DO UPDATE SET name = excluded.name, updated = excluded.updated', id, data.name, now);
    for (const m of metrics) {
      this.sql.exec('INSERT INTO scores(metric, player, score) VALUES (?, ?, ?) ON CONFLICT(metric, player) DO UPDATE SET score = MAX(score, excluded.score)', m, id, data[m]);
      this.sql.exec('DELETE FROM scores WHERE metric = ? AND player NOT IN (SELECT player FROM scores WHERE metric = ? ORDER BY score DESC, player LIMIT 1000)', m, m);
    }
    if (data.daily) {
      this.sql.exec('INSERT INTO daily(date, player, ms) VALUES (?, ?, ?) ON CONFLICT(date, player) DO UPDATE SET ms = MIN(ms, excluded.ms)', today, id, data.daily.ms);
      const cutoff = new Date(now - 2 * 86400000).toISOString().slice(0, 10);
      this.sql.exec('DELETE FROM daily WHERE date < ?', cutoff);
    }
    return [200, { ok: true, playerId: id }];
  }
  async fetch(req) {
    const url = new URL(req.url);
    if (req.method === 'GET') return Response.json(this.list());
    const body = await req.json();
    const [status, data] = this.submit(body.data, body.ip || 'unknown');
    return Response.json(data, { status });
  }
}

export default {
  async fetch(req, env) {
    const headers = corsHeaders(req);
    const origin = req.headers.get('Origin');
    if (!allowedOrigin(origin)) return json({ error: 'Origin not allowed.' }, 403, headers);
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers });
    const url = new URL(req.url);
    if (url.pathname === '/health') return json({ ok: true, service: 'crescent-city-kingpin-leaderboard' }, 200, headers);
    if (!['/', '/api/leaderboard', '/leaderboard'].includes(url.pathname)) return json({ error: 'Not found.' }, 404, headers);
    const stub = env.BOARD.get(env.BOARD.idFromName('leaderboard-v1'));
    if (req.method === 'GET') {
      const res = await stub.fetch('https://board/list');
      return new Response(await res.text(), { status: res.status, headers: { 'Content-Type': 'application/json', ...headers } });
    }
    if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405, { Allow: 'GET, POST', ...headers });
    if (!req.headers.get('content-type')?.startsWith('application/json')) return json({ error: 'JSON required' }, 415, headers);
    const text = await req.text();
    if (text.length > 1024) return json({ error: 'Submission too large' }, 413, headers);
    let data; try { data = JSON.parse(text); } catch { return json({ error: 'Invalid JSON' }, 400, headers); }
    const ip = req.headers.get('CF-Connecting-IP') || 'unknown';
    const hashed = [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(ip)))].map(b => b.toString(16).padStart(2, '0')).join('');
    const res = await stub.fetch('https://board/submit', { method: 'POST', body: JSON.stringify({ data, ip: hashed }) });
    return new Response(await res.text(), { status: res.status, headers: { 'Content-Type': 'application/json', ...headers } });
  },
};
