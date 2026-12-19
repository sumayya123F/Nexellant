// Nexellant shared script, loaded by every page (home and games).
// Part 1 — offline: registers the service worker (sw.js) that keeps the whole site on the device, adds the install
// manifest and icons, and says so when the internet goes away.
(() => {
  const me = document.currentScript;
  const ROOT = new URL('..', me ? me.src : location.href).href;                // the site's root, from this script's address
  window.NX_ROOT = ROOT;
  const head = document.head, has = sel => head.querySelector(sel);
  const link = (rel, href, extra) => { if (has(`link[rel="${rel}"]`)) return; const l = document.createElement('link');
    l.rel = rel; l.href = ROOT + href; Object.assign(l, extra || {}); head.appendChild(l) };
  link('manifest', 'manifest.webmanifest'); link('icon', 'icons/favicon-64.png', { type: 'image/png' });
  link('apple-touch-icon', 'icons/apple-touch-icon.png');

  if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol))
    addEventListener('load', () => navigator.serviceWorker.register(ROOT + 'sw.js', { scope: ROOT }).catch(() => {}));

  // A small note at the bottom when the internet goes away or comes back.
  let noteEl = null, noteT = 0;
  // Settings → Notifications → Little notes: Off hides these; important ones (pass true) always show
  function note(text, important) {
    try { if (!important && localStorage.getItem('nexellant-notes') === 'off') return } catch (e) {}
    if (!noteEl) {
      noteEl = document.createElement('div'); noteEl.id = 'nxNote'; noteEl.setAttribute('role', 'status');
      noteEl.style.cssText = 'position:fixed;left:50%;bottom:calc(16px + env(safe-area-inset-bottom));transform:translateX(-50%);' +
        'z-index:2147483000;background:#141a2bf2;color:#f5f7ff;border:1px solid #ffffff26;border-radius:999px;padding:9px 16px;' +
        'font:600 13px/1.3 Inter,system-ui,sans-serif;box-shadow:0 10px 30px #0006;pointer-events:none;transition:opacity .3s;max-width:92vw;text-align:center';
      document.body.appendChild(noteEl);
    }
    noteEl.textContent = text; noteEl.style.opacity = '1'; clearTimeout(noteT);
    noteT = setTimeout(() => noteEl.style.opacity = '0', 4200);
  }
  window.NX = Object.assign(window.NX || {}, { root: ROOT, note, online: () => navigator.onLine });
  // Meeting Room calls can pause a game's sound while someone talks (a room setting), so remember the page's audio
  NX.audioContexts = [];
  for (const k of ['AudioContext', 'webkitAudioContext']) { const O = window[k]; if (typeof O !== 'function' || O.nxTracked) continue;
    try { const T = class extends O { constructor(...a) { super(...a); NX.audioContexts.push(window.WeakRef ? new WeakRef(this) : this); if (NX.audioContexts.length > 40) NX.audioContexts.shift() } };
      T.nxTracked = true; window[k] = T } catch (_) {} }
  addEventListener('offline', () => note("📴 You're offline. Your games still work, and you can play with people nearby (same Wi-Fi or hotspot) or on this device. Comments and messages wait and send when you're back."));
  addEventListener('online', () => note('📶 Back online. Anything you wrote offline is being sent.'));
  if (!navigator.onLine) addEventListener('DOMContentLoaded', () => note("📴 You're offline. Your games still work."));

  // Part 2 — profile, friends, invites and calls (nx/social.js, loaded only when needed).
  // Games call NX.room.enter({room, url, dock}) when you're in a private room with a code, and NX.room.leave() after.
  // tests only: with ?net=local, &as=name lets each tab be a different person
  const q = new URLSearchParams(location.search);
  if (q.get('net') === 'local') sessionStorage.setItem('nx-net', 'local');
  if (sessionStorage.getItem('nx-net') === 'local' && q.get('as')) sessionStorage.setItem('nx-as', q.get('as').replace(/\W/g, '').slice(0, 12));
  NX.pkey = 'nexellant-profile' + (sessionStorage.getItem('nx-net') === 'local' && sessionStorage.getItem('nx-as') ? ':' + sessionStorage.getItem('nx-as') : '');
  let socialP = null;
  const social = () => socialP || (socialP = import(ROOT + 'nx/social.js').then(m => (m.boot(), m)));
  const pending = { room: null };
  NX.social = social;
  NX.openAccount = () => social().then(m => m.openAccount());
  NX.installed = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  NX.hasProfile = () => !!localStorage.getItem(NX.pkey);
  NX.roomUrl = hash => { const u = new URL(location.href); u.searchParams.delete('as'); u.hash = hash; return u.href };  // an invite link to this room
  NX.room = {
    enter(info) { pending.room = info; social().then(m => { if (pending.room === info) m.roomEnter(info) }) },
    leave() { pending.room = null; if (socialP) socialP.then(m => m.roomLeave()) },
    place(slot, mini) { if (pending.room) { pending.room.slot = slot; pending.room.mini = mini } if (socialP) socialP.then(m => m.roomPlace(slot, mini)) } };   // move the bar
  // the games you've played, for your profile (nx/achieve.js shows them with your achievements)
  const GM = { gridlock: 'GRIDLOCK', vyro: 'VYRO', 'mind-vault': 'Mind Vault', petalpop: 'PetalPop', lastcard: 'Last Card', 'boat-simulation': 'Boat Simulation' },
    gm = (location.pathname.match(/\/games\/([a-z-]+)\//) || [])[1];
  // UNO became Last Card: carry its history over (once)
  try { const k = 'nexellant-played', p = JSON.parse(localStorage.getItem(k) || '{}') || {};
    if (p.UNO) { const a = p.UNO, b = p['Last Card'] || {}; p['Last Card'] = { n: (a.n | 0) + (b.n | 0), first: Math.min(a.first || Date.now(), b.first || Date.now()), last: Math.max(a.last || 0, b.last || 0) }; delete p.UNO; localStorage.setItem(k, JSON.stringify(p)) } } catch (_) {}
  if (GM[gm]) try { const k = 'nexellant-played', p = JSON.parse(localStorage.getItem(k) || '{}') || {}, g = GM[gm], o = p[g] || {}, now = Date.now();
    p[g] = { n: (o.n | 0) + 1, first: o.first || now, last: now }; localStorage.setItem(k, JSON.stringify(p)) } catch (_) {}
  // Across the games (nx/across.js): the Kind Streak plant, the weekly Chain Quest and Ball Passport stamps.
  // A game says what just happened: NX.did('level'), NX.did('fish'), NX.did('run', 640)… and the news shows as notes.
  const AG = { 'boat-simulation': 'boat' }, ag = AG[gm] || gm; let noteQ = [], noteBusy = 0;
  const nextNote = () => { const t = noteQ.shift(); if (!t) { noteBusy = 0; return } note(t); noteBusy = setTimeout(nextNote, 4600) };
  NX.did = (ev, n) => ag ? import(ROOT + 'nx/across.js').then(m => { const out = m.did(ag, ev, n), loud = out.filter(o => !o.quiet);
    for (const o of loud.length ? loud : out.slice(-1)) noteQ.push(o.text); if (!noteBusy && noteQ.length) nextNote(); return out }).catch(() => []) : Promise.resolve([]);
  // Part 3 — Nexellant's own ads (nx/ads.js, loaded when a page asks for one): only Nexellant's games and features.
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); NX.installEvt = e });   // kept for the "Install" ad
  let adsP = null; const ads = () => adsP || (adsP = import(ROOT + 'nx/ads.js'));
  NX.ads = { banner: el => ads().then(m => m.banner(el)), slot: el => ads().then(m => m.slot(el)),
    between: o => ads().then(m => m.between(o)), reward: (el, give) => ads().then(m => m.reward(el, give)), hint: (el, give) => ads().then(m => m.hint(el, give)) };
  if (NX.hasProfile() || /access_token=|type=recovery|error_description=/.test(location.hash))
    addEventListener('load', () => setTimeout(() => social().then(m => {   // My Rooms comes along everywhere (walkie-talkie, the room bar in games)
      const p = m.api.prof; if (p && p.rooms && p.rooms.length) import(ROOT + 'nx/rooms.js').then(r => r.boot()) }), /access_token|type=recovery/.test(location.hash) ? 0 : 600));
})();
