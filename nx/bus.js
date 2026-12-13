// Nexellant realtime for the shared features (friends, invites, calls).
// Supabase Realtime (Broadcast + Presence, no tables) like the games' rooms; with ?net=local it uses BroadcastChannel
// between tabs of one browser instead, so everything can be tested without the internet.
const ROOT = window.NX_ROOT || new URL('../', import.meta.url).href;
const qs = new URLSearchParams(location.search);
if (qs.get('net') === 'local') sessionStorage.setItem('nx-net', 'local');
export const LOCAL = sessionStorage.getItem('nx-net') === 'local';

async function config() {
  if (window.NEXELLANT_REALTIME) return window.NEXELLANT_REALTIME;
  await new Promise(res => { const s = document.createElement('script'); s.src = ROOT + 'games/realtime-config.js';
    s.onload = s.onerror = res; document.head.appendChild(s) });
  return window.NEXELLANT_REALTIME || null;
}
let sbP = null;
// one Supabase client for the page: realtime, and email sign-in (the session is kept under "nexellant-auth")
export function supa() {
  if (!sbP) sbP = (async () => {
    const cfg = await config();
    if (!cfg || !/^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(cfg.url || '') || !cfg.key || /YOUR|PLACEHOLDER/i.test(cfg.key)) return null;
    const m = await import(ROOT + 'vendor/supabase.js');
    return m.createClient(cfg.url, cfg.key, { auth: { storageKey: 'nexellant-auth', persistSession: true, autoRefreshToken: true,
      detectSessionInUrl: true, flowType: 'implicit' }, realtime: { params: { eventsPerSecond: 10 } } });
  })().catch(() => null);
  return sbP;
}

// channel(name, {key, onPresence(list), onMsg(ev, data)}) → {ready: Promise<'ok'|'error'>, track(meta), send(ev, data), list(), close()}
// list() gives [{key, ...meta}] of everyone tracking on the channel (you included).
export function channel(name, h) { return LOCAL ? localChannel(name, h) : supaChannel(name, h) }

function supaChannel(name, h) {
  let ch = null, meta = null, closed = false, ok = false;
  const list = () => { if (!ch) return []; const st = ch.presenceState(), out = [];
    for (const k in st) { const m = st[k][st[k].length - 1]; if (m) out.push({ ...m, key: k }) } return out };
  const ready = (async () => {
    const c = await supa(); if (!c || closed) return 'error';
    ch = c.channel(name, { config: { broadcast: { self: false }, presence: { key: h.key || 'watch-' + Math.random().toString(36).slice(2) } } });
    ch.on('broadcast', { event: 'm' }, ({ payload }) => { if (payload && h.onMsg) h.onMsg(payload.ev, payload.data) });
    ch.on('presence', { event: 'sync' }, () => h.onPresence && h.onPresence(list()));
    return await new Promise(res => {
      const t = setTimeout(() => res('error'), 10000);
      ch.subscribe(st => { if (st === 'SUBSCRIBED') { clearTimeout(t); ok = true; if (meta) ch.track(meta); res('ok') }
        else if (st === 'CHANNEL_ERROR' || st === 'TIMED_OUT') { clearTimeout(t); if (!ok) res('error'); else h.onDrop && h.onDrop() } });
    });
  })();
  return { ready, list,
    track(m) { meta = m; if (ch && ok) ch.track(m) },
    untrack() { meta = null; if (ch && ok) ch.untrack() },
    send(ev, data) { if (ch && ok) ch.send({ type: 'broadcast', event: 'm', payload: { ev, data } }) },
    async close() { closed = true; if (ch) { try { if (meta) await ch.untrack() } catch (_) {} try { await (await supa()).removeChannel(ch) } catch (_) {} } } };
}

function localChannel(name, h) {
  const bc = new BroadcastChannel('nxbus-' + name), id = h.key || null, peers = new Map();
  let meta = null, closed = false;
  const list = () => { const now = Date.now(), out = [];
    for (const [k, p] of peers) if (now - p.at < 6000) out.push({ ...p.meta, key: k }); else peers.delete(k);
    if (meta && id) out.push({ ...meta, key: id }); return out };
  const changed = () => h.onPresence && h.onPresence(list());
  bc.onmessage = e => { const m = e.data; if (!m || closed) return;
    if (m.t === 'msg') h.onMsg && h.onMsg(m.ev, m.data);
    else if (m.t === 'here') { const was = peers.get(m.key); peers.set(m.key, { meta: m.meta, at: Date.now() });
      if (!was || JSON.stringify(was.meta) !== JSON.stringify(m.meta)) changed() }
    else if (m.t === 'ask' && meta && id) bc.postMessage({ t: 'here', key: id, meta });
    else if (m.t === 'bye') { if (peers.delete(m.key)) changed() } };
  const beat = setInterval(() => { if (meta && id) bc.postMessage({ t: 'here', key: id, meta }); const n = peers.size; list(); if (peers.size !== n) changed() }, 2000);
  bc.postMessage({ t: 'ask' });
  return { ready: new Promise(r => setTimeout(() => { changed(); r('ok') }, 250)), list,
    track(m) { meta = m; if (id) bc.postMessage({ t: 'here', key: id, meta }); changed() },
    untrack() { if (meta && id) bc.postMessage({ t: 'bye', key: id }); meta = null; changed() },
    send(ev, data) { bc.postMessage({ t: 'msg', ev, data }) },
    async close() { closed = true; clearInterval(beat); if (meta && id) bc.postMessage({ t: 'bye', key: id }); bc.close() } };
}
