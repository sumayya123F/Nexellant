// Test server for the profile system (not part of the website). It serves the site, answers the browser's database calls
// like Supabase does (/rest/v1/rpc/<function>) from a real local Postgres that has docs/supabase/profiles.sql loaded,
// and runs api/avatar.js and api/sauce.js with a stand-in for Claude. Open pages with ?net=local to use it.
//   PGHOST=/srv/nxpg PGPORT=5433 PGUSER=postgres PGDATABASE=nx NODE_PATH=<where pg is installed> node tools/profiles/server.mjs [port]
// POST /__test/ai {avatar:'ok'|'no', asks:true|false, found:{what,url}|null} sets what the stand-in Claude answers next;
//   {key:'none'} takes the Anthropic key away (pictures then use the free check on the device), {key:'on'} brings it back.
// POST /__test/sql {q} runs SQL (tests only: e.g. to age an invite).
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
const require = createRequire(import.meta.url);
const { Pool } = require(require.resolve('pg', { paths: (process.env.NODE_PATH || '').split(':').filter(Boolean) }));
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const PORT = +process.argv[2] || 8770, SERVICE = 'sb_secret_test-service-key';
const pool = new Pool();

// which functions the browser may call (the same as the grants in profiles.sql); nx_svc_* need the service key
const PUBLIC = new Set(); const SVC = new Set();
for (const m of fs.readFileSync(path.join(ROOT, 'docs/supabase/profiles.sql'), 'utf8').matchAll(/function (nx_[a-z_]+)\(/g)) (m[1].startsWith('nx_svc_') ? SVC : PUBLIC).add(m[1]);
for (const f of ['nx_id', 'nx_hash', 'nx_clean', 'nx_rude', 'nx_code_ok', 'nx_me', 'nx_rel', 'nx_card', 'nx_text_ok', 'nx_bottle_ok', 'nx_bottle_name']) PUBLIC.delete(f);

const typeCache = {};
async function argTypes(fn) { if (!typeCache[fn]) { const r = await pool.query(`select proargnames n, proargtypes::regtype[]::text[] t from pg_proc where proname = $1 limit 1`, [fn]);
  const o = {}; if (r.rows[0]) r.rows[0].n.forEach((k, i) => o[k] = r.rows[0].t[i]); typeCache[fn] = o } return typeCache[fn] }
async function rpc(fn, args, service) {
  if (!(PUBLIC.has(fn) || (service && SVC.has(fn)))) return [404, { code: 'PGRST202', message: 'Could not find the function ' + fn }];
  const names = Object.keys(args || {}).filter(k => /^p_[a-z_]+$/.test(k));
  const types = await argTypes(fn);   // like Supabase: JSON for jsonb arguments, arrays for text[]
  const vals = names.map(k => { const v = args[k]; return v !== null && typeof v === 'object' && types[k] === 'jsonb' ? JSON.stringify(v) : v });
  try { const r = await pool.query(`select ${fn}(${names.map((k, i) => `${k} => $${i + 1}`).join(', ')}) as r`, vals); return [200, r.rows[0].r] }
  catch (e) { return [e.code === '42883' ? 404 : 400, { code: e.code, message: e.message }] }
}

// the stand-in for Claude
const ai = { avatar: 'ok', asks: true, found: null, calls: [] };
const reply = (t, stop) => ({ stop_reason: stop || 'end_turn', content: [{ type: 'text', text: t }] });
const fake = { models: { async *list() { yield { id: 'test-model' } } },
  messages: { create: async p => answer(p) }, beta: { messages: { create: async p => answer(p) } } };
function answer(p) { const sys = String(p.system || ''); ai.calls.push({ sys: sys.slice(0, 40), tools: (p.tools || []).map(t => t.type) });
  if (/check profile pictures/.test(sys)) return ai.avatar === 'ok' ? reply('{"ok": true}') : reply('{"ok": false, "reason": "Please choose a picture without a phone number on it."}');
  if (/Decide whether the comment asks/.test(sys)) return reply(JSON.stringify({ asks: ai.asks }));
  if (/find where a picture comes from/.test(sys)) return reply('Looked it up.\n' + JSON.stringify(ai.found ? { found: true, ...ai.found } : { found: false }));
  return reply('?') }

const api = {};
async function loadApi(name) { if (!api[name]) { const m = require(path.join(ROOT, 'api', name + '.js')); require(path.join(ROOT, 'api/_nx.js')).setClient(fake); api[name] = m } return api[name] }
process.env.SUPABASE_URL = `http://127.0.0.1:${PORT}`; process.env.SUPABASE_SERVICE_ROLE_KEY = SERVICE; process.env.ANTHROPIC_API_KEY = process.env.ANTHROPIC_API_KEY || '';

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp',
  '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json', '.jpg': 'image/jpeg', '.mp3': 'audio/mpeg' };
const body = req => new Promise(res => { let s = ''; req.on('data', c => s += c); req.on('end', () => { try { res(JSON.parse(s || '{}')) } catch (_) { res({}) } }) });
const json = (res, code, o) => { res.writeHead(code, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(o)) };

http.createServer(async (req, res) => {
  const u = new URL(req.url, 'http://x');
  try {
    let m;
    if ((m = u.pathname.match(/^\/rest\/v1\/rpc\/([a-z_]+)$/)) && req.method === 'POST') {
      const service = req.headers.authorization === 'Bearer ' + SERVICE || req.headers.apikey === SERVICE; const [code, out] = await rpc(m[1], await body(req), service); return json(res, code, out) }
    if (u.pathname === '/__test/ai') { if (req.method === 'GET') return json(res, 200, ai); const b = await body(req); Object.assign(ai, b);
      if (b.key) { await loadApi('avatar'); require(path.join(ROOT, 'api/_nx.js')).setClient(b.key === 'none' ? null : fake) }   // key:'none': no Anthropic key, the free device check
      return json(res, 200, ai) }
    if (u.pathname === '/__test/sql') { const r = await pool.query((await body(req)).q); return json(res, 200, r.rows || []) }
    if ((m = u.pathname.match(/^\/api\/(avatar|sauce)$/))) { const h = await loadApi(m[1]); if (req.method === 'POST') req.body = await body(req); return h(req, res) }
    let f = path.join(ROOT, decodeURIComponent(u.pathname)); if (!f.startsWith(ROOT)) return json(res, 403, {});
    if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, 'index.html');
    if (!fs.existsSync(f)) { res.writeHead(404); return res.end('not found') }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res);
  } catch (e) { console.error(e); json(res, 500, { message: String(e.message) }) }
}).listen(PORT, () => console.log('profiles test server on http://127.0.0.1:' + PORT));
