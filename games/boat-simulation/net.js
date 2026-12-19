// Boat Simulation's connections (the same as VYRO's and Last Card's). Online rooms use Supabase Realtime (Broadcast + Presence only: nothing is stored, no new keys;
// the public project address and key are in games/realtime-config.js, shared with GRIDLOCK and Last Card). ?net=local swaps it for
// BroadcastChannel between tabs of one browser (for tests on one computer). Nearby play (nx/nearby.js) links devices on
// one Wi-Fi or hotspot straight to each other: the host's device is the room.
//
// const ch = await open(name, {meta, onRoster, onMsg, onDrop})   → null if it can't connect
// ch: {send(ev, p), track(meta), roster() → [{key, ...meta}], leave()}; messages arrive as onMsg(ev, p) with p.from = sender's key
const q = new URLSearchParams(location.search);
export const KIND = q.get('net') === 'local' ? 'local' : 'supabase';
const RT = window.NEXELLANT_REALTIME || {}, RT_OK = !!(RT.url && RT.key && !/YOUR-PROJECT/i.test(RT.url));
export const uid = () => (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2));
export const ME = 'k' + uid().replace(/-/g, '').slice(0, 14);     // who this tab is, the same on every channel
export const canOnline = () => KIND === 'local' || (RT_OK && navigator.onLine !== false);

/* ---------- chat safety (the same as GRIDLOCK's) ---------- */
export const CHAT_MAX = 140, CHAT_RATE = 1500;
export const PHRASES = ['Hi!', 'Follow me', 'Wait for me', 'Look, a whale!', 'Race you!', "Let's go fishing", 'Nice boat!', 'Thanks!', 'Bye!'];
const BAD = ['fuck', 'shit', 'bitch', 'asshole', 'cunt', 'dick', 'nigger', 'nigga', 'faggot', 'slut', 'whore', 'bastard'];
const BAD_RE = new RegExp(`(?<![a-z])(?:${BAD.join('|')})(?:ty|y|s|er|ers|ing|ed)?(?![a-z])`, 'gi');
export const cleanText = s => String(s ?? '').replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, CHAT_MAX);
export const maskWords = s => String(s).replace(BAD_RE, m => '*'.repeat(m.length));
export const cleanName = s => cleanText(s).replace(/[<>{}\[\]*]/g, '').slice(0, 16);

let sb = null;
const SDK = '../../vendor/supabase.js';
async function client() { if (!sb) { const S = await import(SDK); sb = S.createClient(RT.url, RT.key, { realtime: { params: { eventsPerSecond: 20 } }, auth: { persistSession: false, autoRefreshToken: false } }) } return sb }

export async function open(name, h) {
  let meta = { ...(h.meta || {}), key: ME }, alive = true;
  if (KIND === 'local') {
    const bc = new BroadcastChannel('bsim-' + name), others = new Map();
    const post = (ev, p) => { try { bc.postMessage({ ev, p: { ...p, from: ME } }) } catch (e) {} };
    bc.onmessage = e => { const { ev, p } = e.data || {}; if (!alive || !p || p.from === ME) return;
      if (ev === '_hi' || ev === '_beat') { const was = others.get(p.from); others.set(p.from, { ...p.meta, key: p.from, seen: Date.now() }); if (ev === '_hi') post('_beat', { meta });
        if (!was || JSON.stringify({ ...was, seen: 0 }) !== JSON.stringify({ ...p.meta, key: p.from, seen: 0 })) h.onRoster && h.onRoster() }
      else if (ev === '_bye') { others.delete(p.from); h.onRoster && h.onRoster() }
      else h.onMsg && h.onMsg(ev, p) };
    post('_hi', { meta });
    const beat = setInterval(() => { post('_beat', { meta }); let gone = false; for (const [k, v] of others) if (Date.now() - v.seen > 4000) { others.delete(k); gone = true } if (gone && h.onRoster) h.onRoster() }, 1000);
    await new Promise(r => setTimeout(r, 400));
    return { kind: 'local', send: (ev, p) => post(ev, p || {}), track(m) { meta = { ...m, key: ME }; post('_beat', { meta }) },
      roster: () => [{ ...meta }, ...[...others.values()].map(v => { const o = { ...v }; delete o.seen; return o })],
      leave() { if (!alive) return; alive = false; clearInterval(beat); post('_bye', {}); bc.close() } };
  }
  if (!RT_OK) return null;
  let c;
  try { c = (await client()).channel('bsim-' + name, { config: { broadcast: { self: false }, presence: { key: ME } } }) } catch (e) { return null }
  c.on('presence', { event: 'sync' }, () => { if (alive && h.onRoster) h.onRoster() });
  c.on('broadcast', { event: 'm' }, ({ payload }) => { if (alive && payload && payload.from && payload.from !== ME && h.onMsg) h.onMsg(payload.ev, payload) });
  const ok = await new Promise(res => { let done = false; const end = r => { if (!done) { done = true; res(r) } }; setTimeout(() => end(false), 12000);
    c.subscribe(async st => {
      if (st === 'SUBSCRIBED' && !done) { try { await c.track(meta) } catch (e) { return end(false) } setTimeout(() => end(true), 500) }
      else if (st === 'CHANNEL_ERROR' || st === 'TIMED_OUT' || st === 'CLOSED') { if (!done) end(false); else if (alive && h.onDrop) h.onDrop() } }) });
  if (!ok) { alive = false; try { sb.removeChannel(c) } catch (e) {} return null }
  return { kind: 'supabase', send: (ev, p) => { c.send({ type: 'broadcast', event: 'm', payload: { ...(p || {}), ev, from: ME } }).catch(() => {}) },
    track(m) { meta = { ...m, key: ME }; c.track(meta).catch(() => {}) },
    roster() { const out = []; for (const [k, ms] of Object.entries(c.presenceState())) { const m = ms[ms.length - 1]; if (m) out.push({ ...m, key: k }) } return out },
    leave() { if (!alive) return; alive = false; try { sb.removeChannel(c) } catch (e) {} } };
}

// nearby play: the host's device is the room and passes every message on; guests only talk to the host
export async function nearby(role, h) {
  let NB; try { NB = await import('../../nx/nearby.js') } catch (e) { return null }
  let meta = { ...(h.meta || {}), key: ME }, n = null;
  const o = { game: 'boat-simulation', title: 'Boat Simulation', name: meta.name, meta, max: 6,
    onRoster: () => n && h.onRoster && h.onRoster(), onMsg: (ev, p) => { if (n && p && p.from && p.from !== ME && h.onMsg) h.onMsg(p.ev, p) }, onDrop: () => n && h.onDrop && h.onDrop() };
  try { n = role === 'host' ? await NB.host(o) : await NB.join(o) } catch (e) { return null }
  if (!n) return null;
  for (let k = 0; k < 30 && n.role === 'guest' && n.roster().length < 2; k++) await new Promise(r => setTimeout(r, 100));
  return { kind: 'nearby', role: n.role, send: (ev, p) => n.send('m', { ...(p || {}), ev, from: ME }), track(m) { meta = { ...m, key: ME }; n.track(meta) },
    roster: () => n.roster().map(p => ({ ...p, key: p.key || p.id })), addPlayer: () => n.addPlayer(), leave() { try { n.leave() } catch (e) {} } };
}

/* ---------- Bottle Post: one call to Nexellant's database (the nx_bottle_* functions in docs/supabase/profiles.sql) ----------
   With ?net=local it asks the test server on this address instead (tools/profiles/server.mjs). Throws an Error whose
   .code is 'offline', 'off' (the database isn't set up yet), 'slow', 'missing', 'auth', 'empty' or 'fail'. */
const codeOf = (e, status) => { const m = String((e && e.message) || ''), k = m.match(/nx:([a-z]+)/);
  if (k) return k[1]; if (status === 404 || (e && ['PGRST202', '42883', '42P01'].includes(e.code))) return 'off'; return 'fail' };
const fail = code => Object.assign(new Error(code), { code });
export async function rpc(fn, args) {
  if (navigator.onLine === false) throw fail('offline');
  if (KIND === 'local') {
    let r; try { r = await fetch(new URL('../../rest/v1/rpc/' + fn, import.meta.url), { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(args || {}) }) } catch (_) { throw fail('fail') }
    const j = await r.json().catch(() => null); if (r.ok) return j; throw fail(codeOf(j, r.status));
  }
  if (!RT_OK) throw fail('off');
  let c; try { c = await client() } catch (_) { throw fail('fail') }
  const { data, error } = await c.rpc(fn, args || {}); if (error) throw fail(codeOf(error)); return data;
}
