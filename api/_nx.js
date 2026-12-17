// Shared by api/avatar.js and api/sauce.js (files starting with _ aren't web addresses on Vercel).
// They need two Vercel environment variables (Vercel → the project → Settings → Environment Variables):
//   ANTHROPIC_API_KEY          Claude, which checks profile pictures (people answer "sauce?" questions, not the AI)
//   SUPABASE_SERVICE_ROLE_KEY  Supabase → Project Settings → API Keys → under "Secret keys", the key named "default"
//                              (sb_secret_…), or the legacy "service_role" key. It lets these
//                              functions save a checked picture and the Helper's answers; it never reaches the browser.
// Optional: SUPABASE_URL (the project address; the one in games/realtime-config.js is used without it),
//           HELP_MODEL / HELP_FAMILY (the same model choice as the Help Assistant, see api/help.js).
const Anthropic = require('@anthropic-ai/sdk');

const SUPABASE_URL = () => String(process.env.SUPABASE_URL || 'https://pwzovfvdlqorsrejgqgm.supabase.co').replace(/\/+$/, '');

function send(res, code, obj) {
  res.statusCode = code; res.setHeader('Content-Type', 'application/json; charset=utf-8'); res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(obj));
}
// only Nexellant's own pages may call these
function sameSite(req) {
  const h = req.headers || {}, host = String(h['x-forwarded-host'] || h.host || '').split(',')[0].trim().toLowerCase();
  if (h['sec-fetch-site'] && !/^(same-origin|none)$/.test(h['sec-fetch-site'])) return false;
  const o = h.origin || h.referer;
  if (!o) return false;
  try { return new URL(o).host.toLowerCase() === host } catch (_) { return false }
}
async function readBody(req, max) {
  if (req.body && typeof req.body === 'object' && !Buffer.isBuffer(req.body)) return req.body;
  let raw = typeof req.body === 'string' ? req.body : Buffer.isBuffer(req.body) ? req.body.toString('utf8') : null;
  if (raw === null) { raw = ''; for await (const c of req) { raw += c; if (raw.length > (max || 600000)) return null } }
  try { return JSON.parse(raw || '{}') } catch (_) { return {} }
}
// n requests per person per window
function limiter(n, windowMs) { const hits = new Map();
  return (req) => { const ip = String((req.headers || {})['x-forwarded-for'] || (req.socket || {}).remoteAddress || '').split(',')[0].trim(), now = Date.now();
    const list = (hits.get(ip) || []).filter(t => now - t < windowMs);
    if (list.length >= n) { hits.set(ip, list); return true }
    list.push(now); hits.set(ip, list);
    if (hits.size > 5000) for (const [k, v] of hits) if (!v.length || now - v[v.length - 1] > windowMs) hits.delete(k);
    return false } }
const text = (s, n) => String(s == null ? '' : s).replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n);

/* ---------- the profile database, as Nexellant's server ---------- */
// Either kind of Supabase secret key works: the newer "Secret key" (sb_secret_…, often named "default") or the legacy
// service_role key (a long key starting eyJ). A publishable key (sb_publishable_…) can't do this job, so it counts as not set.
const svcKey = () => { const k = String(process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim(); return k && !k.startsWith('sb_publishable_') ? k : '' };
const svcReady = () => !!svcKey();
async function svc(fn, args) {
  const key = svcKey(); if (!key) throw new Error('The profile database key isn\'t set.');
  const headers = { 'Content-Type': 'application/json', apikey: key };
  if (key.startsWith('eyJ')) headers.Authorization = 'Bearer ' + key;   // the legacy key is a token; the newer secret key goes in apikey only
  const r = await fetch(SUPABASE_URL() + '/rest/v1/rpc/' + fn, { method: 'POST', headers, body: JSON.stringify(args || {}) });
  const t = await r.text(); let j = null; try { j = t ? JSON.parse(t) : null } catch (_) {}
  if (!r.ok) throw Object.assign(new Error('database: ' + ((j && j.message) || r.status)), { db: { status: r.status, code: j && j.code || '', message: String(j && (j.message || j.hint) || '') } });
  return j;
}
// what went wrong with the database, in plain words for the website owner (never shows the key)
function dbWhy(e) {
  const d = (e && e.db) || {}, m = (d.message + ' ' + d.code).toLowerCase();
  if (!d.status) return 'The website couldn\'t reach the Supabase database.';
  if (d.status === 401 || /invalid api key|jwt|unauthor|no api key/.test(m)) return 'Supabase refused the key. In Vercel, SUPABASE_SERVICE_ROLE_KEY must be the key under "Secret keys" (sb_secret_…) from this same Supabase project, copied in full. Then redeploy.';
  if (/permission denied/.test(m)) return 'The key isn\'t allowed to use the profile database. Use the key under "Secret keys" (sb_secret_…), not the publishable one, and redeploy.';
  if (d.code === 'PGRST202' || /could not find the function/.test(m)) return 'The profile database is missing a part. Run docs/supabase/profiles.sql again in Supabase → SQL Editor.';
  return 'The database said: ' + (d.message || d.status);
}
const CODE_RE = /^NX-[2-9A-HJ-NP-Z]{4}-[2-9A-HJ-NP-Z]{2}$/, KEY_RE = /^[A-Za-z0-9]{24,48}$/;
async function who(body) { const code = String(body.code || ''), key = String(body.key || '');
  if (!CODE_RE.test(code) || !KEY_RE.test(key)) return null;
  return (await svc('nx_svc_auth', { p_code: code, p_key: key })) === true ? code : null }

/* ---------- Claude ---------- */
let injected = null;
const setClient = c => { injected = c };   // tests
const aiReady = () => !!(injected || process.env.ANTHROPIC_API_KEY);
const client = () => injected || (process.env.ANTHROPIC_API_KEY ? new Anthropic() : null);
let chosen = null;
async function pickModel(c) {
  if (process.env.HELP_MODEL) return process.env.HELP_MODEL.trim();
  if (chosen && Date.now() - chosen.at < 3600000) return chosen.id;
  const family = String(process.env.HELP_FAMILY || 'opus').trim().toLowerCase();
  let first = null;
  for await (const m of c.models.list({ limit: 100 })) { if (!first) first = m.id; if (m.id.toLowerCase().includes(family)) { chosen = { id: m.id, at: Date.now() }; return m.id } }
  if (!first) throw new Error('No Claude models are available to this key.');
  chosen = { id: first, at: Date.now() }; return first;
}
// one request; if a safety check declines, the server-side fallback answers; models without it get a plain request
async function ask(c, params) {
  const p = { model: await pickModel(c), ...params };
  try { return await c.beta.messages.create({ ...p, betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default' }) }
  catch (e) { if (e instanceof Anthropic.BadRequestError || (e && e.status === 400 && !injected)) return c.messages.create(p); throw e }
}
const outText = r => (r && Array.isArray(r.content) ? r.content : []).filter(b => b.type === 'text').map(b => b.text).join('\n').trim();
// the last {...} in a reply, as an object
function lastJson(t) { const s = String(t || ''), end = s.lastIndexOf('}');
  for (let i = s.lastIndexOf('{'); i >= 0; i = s.lastIndexOf('{', i - 1)) { try { const o = JSON.parse(s.slice(i, end + 1)); if (o && typeof o === 'object') return o } catch (_) {} if (i === 0) break }
  return null }
// "data:image/webp;base64,…" → {media_type, data}
function dataUrl(s) { const m = /^data:(image\/(?:webp|png|jpeg));base64,([A-Za-z0-9+/]+=*)$/.exec(String(s || '')); return m ? { media_type: m[1], data: m[2] } : null }

module.exports = { send, sameSite, readBody, limiter, text, svc, dbWhy, svcReady, who, client, aiReady, setClient, ask, outText, lastJson, dataUrl, CODE_RE };
