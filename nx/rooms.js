// Meeting Rooms (and My Rooms, the list of the rooms you're in): a group's own place on Nexellant, a website feature.
// - Up to 10 members (the Chairman can choose a smaller size), offline members included; you can be in up to 4 rooms.
// - Public rooms can be found and joined from Meeting Rooms; private rooms show there locked (name only) and need the code.
// - Every member keeps a copy of the room (name, icon, members, Chairman…) in their profile; copies catch up whenever
//   members are online together (Realtime channel "nx-room-<id>"), so no database is needed. A room lives while it has
//   members, and is gone when the last one leaves.
// - The Chairman (Boss) renames the room, sets public/private and its size, and starts calls. Anyone changes the icon
//   (the room is told), chats, invites friends they follow, and can start a Play Check (nx/playcheck.js): a quick random
//   game whose winner becomes the Chairman.
// - Calls happen only while playing a game (nx/meetcall.js): push-to-talk in each member's AI voice, and the other
//   players' game screens in small screens at the side.
import { api as A } from './social.js';
const esc = A.esc, NX = window.NX, ROOT = A.ROOT;
export const ICONS = ['🎮', '🎲', '🃏', '🎵', '🎧', '🏆', '⚽', '🚀', '🌊', '🌙', '⭐', '🔥', '🍕', '🐱', '🦊', '🐼', '🎨', '📚', '🧩', '👾', '🏝️', '🎯', '💎', '🌸'];
const MAX = 10, MAXROOMS = 4, SIZES = [2, 4, 6, 8, 10], TICKET = 30 * 60e3, LOGN = 80, CHATN = 150;
const PICS = Object.values(A.PICS), picOk = p => PICS.includes(p) ? p : '👤';
export const PLAY = [['UNO', 'games/uno.html', '🃏'], ['GRIDLOCK', 'games/gridlock/index.html', '🔵'], ['VYRO', 'games/vyro/index.html', '🌊'], ['JAMBOX', 'games/jambox/index.html', '🎤'],
  ['NONOTUNE', 'games/nonotune/index.html', '🎼'], ['Mind Vault', 'games/mind-vault/index.html', '🔐'], ['PetalPop', 'games/petalpop/index.html', '🌸'], ['Boat Simulation', 'games/boat-simulation/index.html', '⛵']];
export const GAME = (() => { const p = location.pathname; const g = PLAY.find(([, u]) => p.endsWith('/' + u) || (u.endsWith('/index.html') && p.endsWith('/' + u.replace('index.html', '')))); return g ? g[0] : '' })();
export const rand = (n, set = '0123456789abcdefghijklmnopqrstuvwxyz') => { const r = crypto.getRandomValues(new Uint8Array(n)); let s = ''; for (const x of r) s += set[x % set.length]; return s };
const newCode = () => rand(6, '23456789ABCDEFGHJKLMNPQRSTUVWXYZ'), CODE6 = /^[2-9A-HJ-NP-Z]{6}$/;
export const me = () => A.prof, myCode = () => A.prof && A.prof.code;
const myMember = () => ({ c: myCode(), n: me().name, p: A.myPic(), j: Date.now() });
export const cleanText = t => String(t || '').replace(/[\u0000-\u001f\u007f\u200b-\u200f\u2028-\u202e]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 300);
export const isPlayCheck = t => /^\s*play[\s-]*check\s*[!.]*\s*$/i.test(t);

/* ---------- my room settings (this device): voice messages, reading the chat aloud, game sound while someone talks ---------- */
const SKEY = 'nexellant-roomset';
export function settings() { let s = {}; try { s = JSON.parse(localStorage.getItem(SKEY) || '{}') || {} } catch (_) {}
  return { autoplay: s.autoplay !== false, autoread: s.autoread === true, music: s.music === 'pause' ? 'pause' : 'keep', vol: Math.min(1, Math.max(0, s.vol == null ? 1 : +s.vol)) } }
function setSetting(k, v) { const s = settings(); s[k] = v; localStorage.setItem(SKEY, JSON.stringify(s)) }
// your AI voice for calls, chosen in Profile: {id, name}; id 'own' means your own voice, by choice
export const myVoice = () => { const v = me() && me().voice; return v && v.id ? v : null };

/* ---------- a room, as everybody keeps it ---------- */
function clean(r) { if (!r || !/^r[0-9a-z]{10}$/.test(r.id || '') || !CODE6.test(r.code || '')) return null; const seen = new Set();
  const members = (Array.isArray(r.members) ? r.members : []).filter(m => m && A.CODE_RE.test(m.c || '') && !seen.has(m.c) && seen.add(m.c)).slice(0, MAX)
    .map(m => ({ c: m.c, n: A.cleanName(m.n) || 'Player', p: picOk(m.p), j: +m.j || 0 }));
  const boss = members.some(m => m.c === r.boss) ? r.boss : (members.slice().sort((a, b) => a.j - b.j)[0] || {}).c || '';
  return { id: r.id, code: r.code, name: A.cleanName(r.name) || 'Our room', icon: ICONS.includes(r.icon) ? r.icon : '🎮', boss, size: SIZES.includes(+r.size) ? +r.size : MAX, pub: !!r.pub,
    members, v: +r.v || 0, by: A.CODE_RE.test(r.by || '') ? r.by : '', tk: (Array.isArray(r.tk) ? r.tk : []).filter(t => t && /^[0-9a-z]{12}$/.test(t.t || '') && Date.now() - (+t.at || 0) < TICKET).slice(-20).map(t => ({ t: t.t, at: +t.at })),
    log: (Array.isArray(r.log) ? r.log : []).slice(-LOGN).map(x => ({ at: +x.at || 0, k: String(x.k || '').slice(0, 8), by: A.cleanName(x.by) || '', x: String(x.x || '').slice(0, 60), ...(A.CODE_RE.test(x.w || '') ? { w: x.w } : {}) })) } }
export const mine = () => ((me() && me().rooms) || []).map(clean).filter(Boolean);
export const get = id => mine().find(r => r.id === id);
function put(r) { const p = me(); if (!p) return; const rs = mine().filter(x => x.id !== r.id); A.save({ ...p, rooms: [...rs, r].sort((a, b) => a.name.localeCompare(b.name)) }); dbRoom(r.id); changed() }
function drop(id) { const p = me(); if (!p) return; A.save({ ...p, rooms: mine().filter(x => x.id !== id) }); db().then(D => D.call('nx_room_leave', { p_id: id })).catch(() => {}); const L = live.get(id); if (L) { L.ch.close(); L.jch.close(); live.delete(id) }
  try { localStorage.removeItem(chatKey(id)) } catch (_) {} if (active === id) setActive(''); lobbyTrack(); changed() }
export const say = (r, k, x, w) => { r.log = [...r.log, { at: Date.now(), k, by: me().name, x: String(x || '').slice(0, 60), ...(w ? { w } : {}) }].slice(-LOGN) };
// every change: a new version, by me, sent to everyone online in the room
export function change(r, fn) { fn(r); r.v = Math.max(Date.now(), r.v + 1); r.by = myCode(); put(r); const L = live.get(r.id); if (L) L.ch.send('state', { room: r }); lobbyTrack() }
export const memberName = (r, c) => ((r.members.find(m => m.c === c) || {}).n) || 'Someone';

/* ---------- the room chat: kept on each member's device; members who were away catch up from those online ---------- */
const chatKey = id => (NX.pkey || 'nexellant-profile') + ':chat:' + id;
export function chat(id) { try { return JSON.parse(localStorage.getItem(chatKey(id)) || '[]') } catch (_) { return [] } }
function chatAdd(id, msgs) { const have = chat(id), ids = new Set(have.map(m => m.id)); let n = 0;
  for (const m of msgs) if (!ids.has(m.id)) { have.push(m); ids.add(m.id); n++ }
  if (n) { have.sort((a, b) => a.at - b.at); try { localStorage.setItem(chatKey(id), JSON.stringify(have.slice(-CHATN))) } catch (_) {} dbRoom(id) } return n }
/* ---------- a copy in the profile database: a room shows on its members' profiles, and the people a member invites can
   read the whole conversation from there (nx/profile.js). Messages already on this device are copied when the room is opened. ---------- */
const db = () => import(ROOT + 'nx/db.js'), dbq = new Set(), dbSent = new Map(); let dbT = 0, dbP = Promise.resolve();
function dbRoom(id) { dbq.add(id); clearTimeout(dbT); dbT = setTimeout(() => { dbP = dbP.then(dbFlush) }, 1500) }
async function dbFlush() { const ids = [...dbq]; dbq.clear(); let D; try { D = await db() } catch (_) { return }
  for (const id of ids) { const r = get(id); if (!r) continue;
    try { await D.call('nx_room_put', { p_room: { id: r.id, name: r.name, icon: r.icon, pub: !!r.pub, members: r.members.map(m => m.c), v: r.v } });
      const after = dbSent.get(id) || 0, msgs = chat(id).filter(m => m.at > after);
      if (msgs.length) { await D.call('nx_room_msgs', { p_id: id, p_msgs: msgs.slice(-150).map(m => ({ id: m.id, at: m.at, c: m.c, n: m.n, t: m.t })) }); dbSent.set(id, msgs[msgs.length - 1].at) } }
    catch (e) { if (e.code === 'off' || e.code === 'offline') return } } }
function dbInvite(id, code) { dbRoom(id); clearTimeout(dbT); dbP = dbP.then(dbFlush).then(() => db()).then(D => D.call('nx_room_invite', { p_id: id, p_to: code })).catch(() => {}) }
const okMsg = (r, m) => m && /^[0-9a-z]{10}$/.test(m.id || '') && r.members.some(x => x.c === m.c) && typeof m.t === 'string' && cleanText(m.t) && +m.at > 0 && +m.at < Date.now() + 60e3
  ? { id: m.id, at: +m.at, c: m.c, n: memberName(r, m.c), t: cleanText(m.t), ...(typeof m.v === 'string' && /^[A-Za-z0-9]{2,40}$/.test(m.v) ? { v: m.v } : {}) } : null;
export function post(id, text) { const r = get(id), t = cleanText(text); if (!r || !t || !me()) return false;
  const m = { id: rand(10), at: Date.now(), c: myCode(), n: me().name, t, ...(myVoice() ? { v: myVoice().id } : {}) };
  const L = live.get(id); if (!L || !L.ready) m.w = 1;   // no connection: it waits on this device (⏳) and goes out when the room connects
  chatAdd(id, [m]); if (L && L.ready) L.ch.send('chat', { m });
  if (isPlayCheck(t) && L && L.ready) startPlayCheck(id);
  changed(); return true }

// messages written while offline: send them now, a little apart (members' devices ignore more than 6 in 5 seconds)
function sendWaiting(id) { const w = chat(id).filter(m => m.w && m.c === myCode()); if (!w.length) return;
  w.slice(-20).forEach((m, i) => setTimeout(() => { const L = live.get(id); if (!L || !L.ready) return; const { w: _, ...out } = m; L.ch.send('chat', { m: out });
    const all = chat(id); for (const x of all) if (x.id === m.id) delete x.w; try { localStorage.setItem(chatKey(id), JSON.stringify(all)) } catch (_) {} changed() }, 300 + i * 950)) }
/* ---------- live: the room's channels while Nexellant is open ---------- */
export const live = new Map();   // id → {ch, jch, online: [{c,n,p,g,call}], unread, code, sentV}
let active = sessionStorage.getItem('nx-room') || '', open = '';   // active: the room you're playing with; open: the room page on screen
export const activeRoom = () => (active && get(active)) ? active : '';
export function setActive(id) { active = id || ''; id ? sessionStorage.setItem('nx-room', id) : sessionStorage.removeItem('nx-room'); changed() }
let meta = { g: GAME, call: '' };   // what everyone in my rooms sees of me: the game I'm in, and the call I'm in
export function setMeta(m) { meta = { ...meta, ...m }; for (const L of live.values()) L.ch.track(myPresence()) }
const myPresence = () => ({ c: myCode(), n: me().name, p: A.myPic(), g: meta.g, call: meta.call || '', at: Date.now() });
function connect(r) { if (live.has(r.id) || !navigator.onLine) return; const L = { online: [], unread: 0, code: r.code, sentV: 0 };
  L.ch = A.channel('nx-room-' + r.id, { key: A.TAB, onPresence: l => { L.online = l.filter(x => A.CODE_RE.test(x.c || '')); changed(); if (pcMod) pcMod.presence(r.id) }, onMsg: (ev, d) => roomMsg(r.id, ev, d) });
  L.ch.track(myPresence());
  L.ch.ready.then(ok => { if (ok === 'ok') { L.ready = true; const x = get(r.id), last = chat(r.id).slice(-1)[0]; if (x) L.ch.send('hi', { v: x.v, c: myCode(), last: last ? last.at : 0 }); sendWaiting(r.id) } });
  L.jch = A.channel('nx-rjoin-' + r.code, { key: 'm-' + A.TAB, onMsg: (ev, d) => joinMsg(r.id, ev, d) });
  live.set(r.id, L) }
function connectAll() { if (!me()) return; for (const r of mine()) { const L = live.get(r.id); if (L && L.code !== r.code) { L.ch.close(); L.jch.close(); live.delete(r.id) } connect(r) }
  for (const id of [...live.keys()]) if (!get(id)) { live.get(id).ch.close(); live.get(id).jch.close(); live.delete(id) } lobbyTrack() }
export const onlineCodes = id => { const L = live.get(id), r = get(id); return L && r ? [...new Set(L.online.map(x => x.c))].filter(c => r.members.some(m => m.c === c)) : [] };
export const presenceOf = (id, c) => { const L = live.get(id); return L ? L.online.filter(x => x.c === c).sort((a, b) => (b.at || 0) - (a.at || 0))[0] : null };
export const send = (id, ev, d) => { const L = live.get(id); if (L) L.ch.send(ev, d) };
// one member answers knocks and catch-up requests: the Chairman if online, otherwise the online member with the smallest code
const answerer = r => { const on = onlineCodes(r.id); return on.includes(r.boss) ? r.boss : on.sort()[0] };
const lastPc = r => r.log.filter(x => x.k === 'pc').reduce((a, x) => Math.max(a, x.at), 0);
let pcMod = null, callMod = null;
const loadPc = () => import(ROOT + 'nx/playcheck.js').then(m => (pcMod = m));
const loadCall = () => import(ROOT + 'nx/meetcall.js').then(m => (callMod = m));
const rate = new Map();   // sender → recent message times (a little flood guard)
function roomMsg(id, ev, d) { const r = get(id), L = live.get(id); if (!r || !L || !d) return;
  if (ev === 'hi') { if (r.v > (+d.v || 0) && L.sentV !== r.v) { L.sentV = r.v; setTimeout(() => { const x = get(id); if (x) L.ch.send('state', { room: x }) }, 150 + Math.random() * 400) }
    if (answerer(r) === myCode() && A.CODE_RE.test(d.c || '') && r.members.some(m => m.c === d.c)) { const msgs = chat(id).filter(m => m.at > (+d.last || 0)).slice(-60); if (msgs.length) L.ch.send('hist', { to: d.c, msgs }) }
    return }
  if (ev === 'state') { const s = clean(d.room); if (!s || s.id !== id || s.v <= r.v) return; L.sentV = s.v;
    if (!r.members.some(m => m.c === s.by) && !s.members.some(m => m.c === s.by)) return;
    // only the Chairman renames, sets size, public/private and the code, and hands the role on. The exceptions: a
    // Chairman who leaves passes the role on, and a Play Check's winner becomes Chairman.
    const bossLeft = !s.members.some(m => m.c === r.boss) && s.by === r.boss, pc = s.log.find(x => x.k === 'pc' && x.at > lastPc(r) && x.w === s.boss);
    if (s.by !== r.boss) { s.name = r.name; s.size = r.size; s.code = r.code; s.pub = r.pub; if (!bossLeft && !pc) s.boss = r.boss }
    if (s.icon !== r.icon && open === id) NX.note(`${lastBy(s, 'icon') || 'Someone'} changed the room icon to ${s.icon}`);
    const seen = new Set(s.log.map(x => x.at + x.k + x.x)); s.log = [...s.log, ...r.log.filter(x => !seen.has(x.at + x.k + x.x))].sort((a, b) => a.at - b.at).slice(-LOGN);
    if (!s.members.some(m => m.c === myCode())) { NX.note(`You're no longer in ${r.name}.`); return drop(id) }
    return put(s) }
  if (ev === 'chat') { const m = okMsg(r, d.m); if (!m || m.c === myCode()) return; const now = Date.now(), t = (rate.get(m.c) || []).filter(x => now - x < 5000);
    if (t.length >= 6) return; t.push(now); rate.set(m.c, t);
    if (chatAdd(id, [m])) { if (open !== id) L.unread++; if (settings().autoread) readAloud(m); if (isPlayCheck(m.t)) loadPc() } return changed() }
  if (ev === 'hist') { if (d.to !== myCode() || !Array.isArray(d.msgs)) return; if (chatAdd(id, d.msgs.slice(0, 60).map(m => okMsg(r, m)).filter(Boolean))) changed(); return }
  if (ev === 'knock') return letIn(r, d, L.ch);
  if (ev === 'pc') return (pcMod ? Promise.resolve(pcMod) : loadPc()).then(m => m.msg(id, d));
  if (ev === 'ring' || ev === 'callend') return (callMod ? Promise.resolve(callMod) : loadCall()).then(m => m.roomMsg(id, ev, d)) }
function joinMsg(id, ev, d) { const r = get(id), L = live.get(id); if (!r || !L || ev !== 'knock') return; letIn(r, d, L.jch, true) }
// someone knocks (with the code, with a ticket from an invite, or at a public room): the answering member lets them in if there's room
function letIn(r, d, ch, byCode) { if (!d || !d.me || !A.CODE_RE.test(d.me.c || '') || typeof d.nonce !== 'string' || answerer(r) !== myCode()) return;
  if (!byCode && !(d.pub && r.pub)) { const t = r.tk.find(x => x.t === d.t); if (!t) return ch.send('nope', { to: d.me.c, nonce: d.nonce, why: d.pub ? 'private' : 'expired' }) }
  if (r.members.some(m => m.c === d.me.c)) return ch.send('welcome', { to: d.me.c, nonce: d.nonce, room: r });
  if (r.members.length >= r.size) return ch.send('nope', { to: d.me.c, nonce: d.nonce, why: 'full' });
  change(r, x => { x.members.push({ c: d.me.c, n: A.cleanName(d.me.n) || 'Player', p: picOk(d.me.p), j: Date.now() }); x.tk = x.tk.filter(t => t.t !== d.t); x.log.push({ at: Date.now(), k: 'join', by: A.cleanName(d.me.n) || 'Player', x: '' }) });
  ch.send('welcome', { to: d.me.c, nonce: d.nonce, room: get(r.id) }) }
const lastBy = (r, k) => { for (let i = r.log.length - 1; i >= 0; i--) if (r.log[i].k === k) return r.log[i].by; return '' };

// knocking: with a room code, an invite's ticket, or at a public room's door
async function knock(chName, extra) { if (!me()) return { why: 'guest' }; if (mine().length >= MAXROOMS) return { why: 'max' }; if (!navigator.onLine) return { why: 'offline' };
  const nonce = rand(8); let done;
  const res = new Promise(r => done = r), t = setTimeout(() => done({ why: 'nobody' }), 9000);
  const ch = A.channel(chName, { key: 'k-' + rand(8), onMsg: (ev, d) => { if (!d || d.to !== myCode() || d.nonce !== nonce) return;
    if (ev === 'welcome') { const r = clean(d.room); if (r && r.members.some(m => m.c === myCode())) done({ room: r }) } else if (ev === 'nope') done({ why: ['full', 'private'].includes(d.why) ? d.why : 'expired' }) } });
  if (await ch.ready !== 'ok') { clearTimeout(t); ch.close(); return { why: 'offline' } }
  ch.send('knock', { me: { c: myCode(), n: me().name, p: A.myPic() }, nonce, ...extra });
  const out = await res; clearTimeout(t); setTimeout(() => ch.close(), 500);
  if (out.room) { put(out.room); connect(out.room); lobbyTrack() } return out }
const WHY = { guest: 'Create a profile first: rooms are for people with a profile.', max: `You're already in ${MAXROOMS} rooms. Leave one to join another.`, offline: 'You need the internet to join a room.',
  nobody: 'Nobody from that room answered. Check the code, and ask someone in the room to open Nexellant, then try again.', full: 'That room is full.', expired: 'That invite has expired. Ask for a new one.',
  private: 'That room is private now: ask a member for its code.' };

/* ---------- the lobby: rooms show up in Meeting Rooms while a member is online (private ones locked: name only) ---------- */
let lobby = null, lobbyRooms = new Map();
function lobbyOpen(watchOnly) { if (lobby || !navigator.onLine) return; if (!watchOnly && !(me() && mine().length)) return;
  lobby = A.channel('nx-meet-lobby', { key: 'l-' + A.TAB, onPresence: l => { lobbyRooms = new Map();
    for (const x of l) for (const r of (Array.isArray(x.rooms) ? x.rooms : []).slice(0, MAXROOMS)) if (r && /^r[0-9a-z]{10}$/.test(r.id || '') && ICONS.includes(r.icon)) {
      const was = lobbyRooms.get(r.id); if (!was || (+r.v || 0) > was.v) lobbyRooms.set(r.id, { id: r.id, name: A.cleanName(r.name) || 'A room', icon: r.icon, pub: !!r.pub, n: Math.min(MAX, +r.n || 1), size: SIZES.includes(+r.size) ? +r.size : MAX, v: +r.v || 0 }) }
    if (host && host.name === 'meet' && document.body.contains(host.el)) draw() } });
  lobbyTrack() }
function lobbyTrack() { if (!lobby) { if (me() && mine().length) lobbyOpen(); return }
  if (me() && mine().length) lobby.track({ rooms: mine().map(r => ({ id: r.id, name: r.name, icon: r.icon, pub: r.pub, n: r.members.length, size: r.size, v: r.v })) }); else lobby.untrack() }

/* ---------- reading new chat messages aloud (a room setting): in the sender's AI voice, if they chose one ---------- */
const readQ = []; let reading = false;
function readAloud(m) { if (document.hidden) return; readQ.push(m); if (readQ.length > 4) readQ.shift(); if (!reading) readNext() }
async function readNext() { const m = readQ.shift(); if (!m) { reading = false; return } reading = true;
  const text = `${m.n} says: ${m.t}`.slice(0, 200);
  try { if (!m.v || m.v === 'own') throw 0; const r = await fetch(ROOT + 'api/voice', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text, voice: m.v }) });
    if (!r.ok) throw 0; const a = new Audio(URL.createObjectURL(await r.blob())); a.volume = settings().vol; a.dataset.nx = '1'; await a.play(); await new Promise(res => { a.onended = a.onerror = res }) }
  catch (_) { if (window.speechSynthesis) await new Promise(res => { const u = new SpeechSynthesisUtterance(text); u.volume = settings().vol; u.onend = u.onerror = res; speechSynthesis.speak(u); setTimeout(res, 15000) }) }
  readNext() }

/* ---------- Play Check ---------- */
export function startPlayCheck(id) { loadPc().then(m => m.start(id)) }

/* ---------- drawing ---------- */
let host = null;
export function changed() { if (host && document.body.contains(host.el)) draw(); if (callMod) callMod.paint(); if (pcMod) pcMod.paint() }
window.NX_roomsChanged = changed;
export function view(el, name, arg) { connectAll(); host = { el, name, arg }; open = name === 'room' ? arg : '';
  if (name === 'meet') lobbyOpen(true);
  if (!el.dataset.rwired) { el.dataset.rwired = '1'; wire(el) }
  if (name === 'room' && arg && arg.startsWith('join/')) return joinFromInvite(el, arg.slice(5));
  if (name === 'room' && get(arg)) dbRoom(arg);
  draw(true) }
function draw(first) { const { el, name, arg } = host;
  const keep = {}; el.querySelectorAll('input[id],textarea[id]').forEach(i => keep[i.id] = i.value); const f = document.activeElement && el.contains(document.activeElement) ? document.activeElement.id : '';
  const box0 = el.querySelector('#rChat'), atEnd = !box0 || box0.scrollHeight - box0.scrollTop - box0.clientHeight < 40;
  if (name === 'room' && live.get(arg)) live.get(arg).unread = 0;
  el.innerHTML = name === 'rooms' ? list() : name === 'meet' ? meet() : room(get(arg));
  for (const id in keep) { const i = el.querySelector('#' + id); if (i && keep[id]) i.value = keep[id] } if (f) { const i = el.querySelector('#' + f); if (i) i.focus() }
  const box = el.querySelector('#rChat'); if (box && (first || atEnd)) box.scrollTop = box.scrollHeight }
const guest = (h, what) => `<h1>${h}</h1><p class="lead">${what}</p>
  <div class="card" style="text-align:center;padding:34px 20px"><h2>Rooms need a profile</h2><p class="muted" style="max-width:460px;margin:8px auto 18px">You're playing as a guest, so nobody can find or invite you. Create a free profile to make or join rooms.</p><button class="btn p" data-go="profile">Create a profile</button></div>`;
export const callActive = id => { const L = live.get(id); return L ? (L.online.find(x => x.call) || {}).call || '' : '' };
const roomTile = (r, L) => { const on = onlineCodes(r.id).filter(c => c !== myCode()).length, calling = callActive(r.id);
  return `<button class="game" data-go="room/${r.id}" style="padding:16px;gap:6px"><div style="display:flex;align-items:center;gap:12px"><div class="rIco">${esc(r.icon)}</div>
    <div style="min-width:0;flex:1"><strong>${esc(r.name)}</strong><small>${r.pub ? '🌐 Public' : '🔒 Private'} · ${r.members.length} of ${r.size}${r.boss === myCode() ? ' · 👑 you' : ''}</small></div>${L && L.unread ? `<span class="badge on" style="position:static">${L.unread}</span>` : ''}</div>
    <small style="color:${on ? 'var(--good)' : 'var(--muted)'}">${!navigator.onLine ? 'You\'re offline' : calling ? '📞 Call in progress' : on ? `${on} online now` : 'Nobody else online'}</small></button>` };
const CSS = `<style>.rIco{font-size:30px;width:50px;height:50px;border-radius:16px;display:grid;place-items:center;background:var(--raise);border:1px solid var(--line);flex:none}
.rGrid{display:grid;grid-template-columns:minmax(0,1.6fr) minmax(280px,1fr);gap:18px;align-items:start}@media(max-width:860px){.rGrid{grid-template-columns:1fr}}
.rChatCard{display:flex;flex-direction:column;padding:0!important;overflow:hidden}.rCode{display:flex;align-items:center;gap:10px;flex-wrap:wrap;padding:12px 16px;border-bottom:1px solid var(--line);background:var(--raise)}
.rCode b{font:800 18px ui-monospace,monospace;letter-spacing:.14em;color:var(--accent)}
#rChat{height:min(52vh,460px);overflow:auto;display:flex;flex-direction:column;gap:6px;padding:14px 16px}
.rm{max-width:82%;padding:8px 12px;border-radius:16px;background:var(--raise);border:1px solid var(--line);align-self:flex-start;animation:rmIn .25s var(--ease);overflow-wrap:anywhere}
.rm.me{align-self:flex-end;background:var(--btn);color:var(--btn-ink);border-color:transparent}.rm small{display:block;font-size:11px;opacity:.7;font-weight:700}
.rm.sys{align-self:center;background:none;border:0;color:var(--muted);font-size:13px;text-align:center;padding:2px 8px;animation:none}.rm.sys.pc{color:var(--accent);font-weight:700}
@keyframes rmIn{from{opacity:0;transform:translateY(6px)}}
.rSend{display:flex;gap:8px;padding:12px 16px;border-top:1px solid var(--line);flex-wrap:wrap}.rSend input{flex:1;min-width:160px}
.rDot{display:inline-block;width:8px;height:8px;border-radius:50%;margin-right:6px}</style>`;
function list() { const h = 'My Rooms'; if (!me()) return guest(h, `The Meeting Rooms you belong to. Up to ${MAX} members each, and you can be in up to ${MAXROOMS} rooms.`);
  const rs = mine();
  return CSS + `<h1>${h}</h1><p class="lead">The Meeting Rooms you belong to: up to ${MAX} members each, including members who are offline. You can be in up to ${MAXROOMS} rooms.</p>
  <div class="grid" style="grid-template-columns:repeat(auto-fill,minmax(250px,1fr))">${rs.map(r => roomTile(r, live.get(r.id))).join('')}</div>
  ${rs.length ? '' : '<div class="empty">You\'re not in any room yet.</div>'}
  <div style="margin-top:18px;display:flex;gap:10px;flex-wrap:wrap"><button class="btn p" data-go="meet">${rs.length >= MAXROOMS ? 'Meeting Rooms' : 'Find or create a room'}</button></div>` }
let newPub = false;
function meet() { const h = 'Meeting Rooms', full = me() && mine().length >= MAXROOMS, mineIds = new Set(mine().map(r => r.id));
  const all = [...lobbyRooms.values()].sort((a, b) => b.n - a.n || a.name.localeCompare(b.name)), pub = all.filter(r => r.pub), priv = all.filter(r => !r.pub);
  const row = r => `<div class="row"><div class="rIco" style="width:44px;height:44px;font-size:24px">${esc(r.icon)}</div><div class="t"><b>${esc(r.name)}${r.pub ? '' : ' 🔒'}</b><small>${r.n} of ${r.size} members${r.pub ? '' : ' · private'}</small></div>
    ${mineIds.has(r.id) ? `<button class="btn s" data-go="room/${r.id}">Open</button>` : r.pub ? `<button class="btn s p" data-r="joinpub" data-id="${r.id}" ${r.n >= r.size || full ? 'disabled' : ''}>${r.n >= r.size ? 'Full' : 'Join'}</button>` : '<button class="btn s" data-r="needcode">Enter code</button>'}</div>`;
  return CSS + `<h1>${h}</h1><p class="lead">Meet, chat and organise games together. Public rooms are open to everyone; private rooms need their code. Each room has a Chairman, and a Play Check can choose a new one.</p>
  ${me() ? `<div class="cols"><div class="card"><h3>Create a room</h3><p class="muted" style="margin:0 0 10px;font-size:14px">You'll be its first Chairman.</p>
    <input class="f" id="rName" maxlength="20" placeholder="Room name" data-renter="create">
    <div style="display:flex;gap:10px;align-items:center;margin-top:10px;flex-wrap:wrap"><div class="seg" role="group" aria-label="Who can join"><button data-r="newpub" data-v="0" aria-pressed="${!newPub}">🔒 Private</button><button data-r="newpub" data-v="1" aria-pressed="${newPub}">🌐 Public</button></div>
    <button class="btn p" data-r="create" ${full ? 'disabled' : ''}>Create</button></div></div>
  <div class="card"><h3>Join with a code</h3><p class="muted" style="margin:0 0 10px;font-size:14px">Private rooms share their code with members. Someone from the room must be online to let you in.</p>
    <div style="display:flex;gap:8px"><input class="f" id="rCode" maxlength="7" placeholder="ROOM CODE" autocomplete="off" style="text-transform:uppercase;font-family:ui-monospace,monospace;letter-spacing:.12em" data-renter="join"><button class="btn p" data-r="join" ${full ? 'disabled' : ''}>Join</button></div></div></div>
  <p class="muted" data-rmsg role="status" style="margin-top:12px;min-height:20px">${full ? `You're in ${MAXROOMS} rooms, the most you can be in. Leave one to create or join another.` : ''}</p>`
  : '<div class="card" style="text-align:center;padding:26px 20px"><h3>Rooms need a profile</h3><p class="muted" style="max-width:460px;margin:6px auto 14px">You can look around as a guest. To create or join a room, create a free profile.</p><button class="btn p" data-go="profile">Create a profile</button></div>'}
  <div class="cols" style="margin-top:8px"><div class="card"><h3>🌐 Public rooms</h3><div class="list">${pub.map(row).join('') || `<div class="empty" style="padding:16px">${navigator.onLine ? 'No public rooms are open right now. Rooms show up here while a member is online.' : 'You\'re offline.'}</div>`}</div></div>
  <div class="card"><h3>🔒 Private rooms</h3><p class="muted" style="margin:0 0 4px;font-size:14px">Only members see a private room's code.</p><div class="list">${priv.map(row).join('') || '<div class="empty" style="padding:16px">None online right now.</div>'}</div></div></div>` }
function chatHtml(r) { const lines = [...chat(r.id).map(m => ({ ...m, kind: 'm' })), ...r.log.map(x => ({ ...x, kind: 's' }))].sort((a, b) => a.at - b.at).slice(-CHATN);
  if (!lines.length) return '<div class="empty" style="margin:auto">Say hi to the room. Type <b>Play Check</b> to choose the Chairman with a quick game.</div>';
  let day = ''; return lines.map(x => { const d = new Date(x.at).toLocaleDateString([], { month: 'short', day: 'numeric' }), sep = d !== day ? (day = d, `<div class="rm sys">${d}</div>`) : '';
    const time = new Date(x.at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    if (x.kind === 's') return sep + `<div class="rm sys${x.k === 'pc' ? ' pc' : ''}">${esc(logLine(x))} · ${time}</div>`;
    const mineMsg = x.c === myCode(); return sep + `<div class="rm${mineMsg ? ' me' : ''}">${mineMsg ? '' : `<small>${esc(memberName(r, x.c))}</small>`}${esc(x.t)}<small style="text-align:right;margin-top:2px">${x.w && mineMsg ? '⏳ waiting to send' : time}</small></div>` }).join('') }
function room(r) { if (!me()) return guest('Meeting Room', 'Rooms are for people with a profile.'); if (!r) return `<button class="btn s g back" data-go="rooms">← My Rooms</button><div class="empty">This room isn't in your rooms any more.</div>`;
  const L = live.get(r.id), on = onlineCodes(r.id), boss = r.boss === myCode(), bossM = r.members.find(m => m.c === r.boss) || {}, st = settings(), call = callActive(r.id), v = myVoice();
  const people = r.members.slice().sort((a, b) => (on.includes(b.c) - on.includes(a.c)) || a.j - b.j).map(m => { const o = on.includes(m.c), pr = presenceOf(r.id, m.c);
    return `<div class="row" style="padding:10px 2px"><div style="width:38px;height:38px;border-radius:50%;display:grid;place-items:center;background:var(--raise);border:1px solid var(--line);font-size:20px;flex:none">${esc(m.p)}</div>
      <div class="t"><b>${esc(m.n)}${m.c === myCode() ? ' (you)' : ''}${m.c === r.boss ? ' <span title="Chairman">👑</span>' : ''}</b><small><span class="rDot" style="background:${o ? 'var(--good)' : 'var(--muted)'};opacity:${o ? 1 : .5}"></span>${o ? (pr && pr.g ? 'Playing ' + esc(pr.g) + (pr.call ? ' · in the call' : '') : 'Online') : 'Offline'}</small></div>
      ${boss && m.c !== myCode() ? `<button class="btn s g" data-r="boss" data-c="${esc(m.c)}" title="Hand the Chairman role to ${esc(m.n)}">Make Chairman</button>` : ''}</div>` }).join('');
  const friends = me().follows.filter(f => !r.members.some(m => m.c === f.code)).map(f => ({ f, s: A.friends.get(f.code) || {} })).filter(x => x.s.online);
  const seg = (k, opts, cur) => `<div class="seg" role="group">${opts.map(([val, t]) => `<button data-set="${k}" data-v="${val}" aria-pressed="${String(cur) === String(val)}">${t}</button>`).join('')}</div>`;
  return CSS + `<button class="btn s g back" data-go="rooms">← My Rooms</button>
  <div style="display:flex;align-items:center;gap:16px;flex-wrap:wrap"><button data-r="icons" aria-label="Change the room icon" title="Change the room icon (any member can)" class="rIco" style="width:72px;height:72px;font-size:42px;border-radius:22px;cursor:pointer">${esc(r.icon)}</button>
    <div style="flex:1;min-width:200px"><h1 style="margin:0">${esc(r.name)}</h1><div class="muted">${r.pub ? '🌐 Public' : '🔒 Private'} · ${r.members.length} of ${r.size} members · 👑 Chairman: ${esc(bossM.n || '—')}${!navigator.onLine ? ' · you\'re offline' : ''}</div></div>
    ${boss ? '<button class="btn s" data-r="rename">Rename</button>' : ''}</div>
  <div id="rIcons"></div>
  <div class="rGrid" style="margin-top:20px">
    <div class="card rChatCard"><div class="rCode"><span class="muted" style="font-size:12px;font-weight:800;letter-spacing:.08em">ROOM CODE</span><b>${esc(r.code)}</b>
        ${boss ? '<button class="btn s" data-r="copycode">Copy</button><button class="btn s" data-r="sharecode">Share</button><button class="btn s g" data-r="newcode">New code</button>' : '<span class="muted" style="font-size:12px">The Chairman shares it</span>'}
        <span class="muted" style="margin-left:auto;font-size:13px">${on.length} online</span></div>
      <div id="rChat" aria-live="polite">${chatHtml(r)}</div>
      <form class="rSend" data-r="sendform"><input class="f" id="rSay" maxlength="300" placeholder="${L ? 'Message the room' : 'You\'re offline — write anyway, it\'s sent when you\'re back'}" autocomplete="off"><button class="btn p" data-r="send">Send</button>
        <button class="btn" type="button" data-r="pc" ${L ? '' : 'disabled'} title="A quick random game: the winner becomes the Chairman">🎲 Play Check</button></form></div>
    <div style="display:grid;gap:18px">
      <div class="card"><h3>Members</h3><div class="list">${people}</div></div>
      <div class="card"><h3>Play and call</h3><p class="muted" style="margin:0 0 10px;font-size:14px">Calls happen while you play: open a game with this room, and the Chairman starts the call from the room button in the game. You talk with push-to-talk and see each other's games at the side.</p>
        ${call ? '<p style="margin:0 0 10px"><span class="pill live">Call in progress — open a game to join</span></p>' : ''}
        <div style="display:flex;flex-wrap:wrap;gap:8px">${PLAY.map(([n, u, g]) => `<button class="btn s" data-playin="${esc(u)}">${g} ${esc(n)}</button>`).join('')}</div></div>
      <div class="card"><h3>Invite friends</h3><p class="muted" style="margin:0 0 6px;font-size:14px">Friends you follow who are online. They're asked first.</p>
        <div class="list">${friends.length ? friends.map(({ f, s }) => { const [t, dis] = A.invLabel(f.code); return `<div class="row" style="padding:10px 2px"><div class="t"><b>${esc(s.n || f.name)}</b><small>${s.g ? 'Playing ' + esc(s.g) : 'Online'}</small></div><button class="btn s p" data-r="invite" data-c="${esc(f.code)}" ${dis || r.members.length >= r.size ? 'disabled' : ''}>${esc(r.members.length >= r.size ? 'Room full' : t)}</button></div>` }).join('') : '<div class="empty" style="padding:12px">None of the friends you follow are online right now.</div>'}</div></div>
      <div class="card"><h3>Room settings</h3>
        ${boss ? `<div class="row"><div class="t"><b>Who can join</b><small>Public rooms show in Meeting Rooms for anyone to join.</small></div>${seg('pub', [[0, '🔒 Private'], [1, '🌐 Public']], r.pub ? 1 : 0)}</div>
        <div class="row"><div class="t"><b>Room size</b><small>Members, offline ones included.</small></div><div class="seg" role="group">${SIZES.map(n => `<button data-r="size" data-n="${n}" aria-pressed="${r.size === n}" ${n < r.members.length ? 'disabled' : ''}>${n}</button>`).join('')}</div></div>` : ''}
        <div class="row"><div class="t"><b>My call voice</b><small>${v ? (v.id === 'own' ? 'Your own voice' : esc(v.name)) : 'Not chosen yet'}</small></div><button class="btn s" data-go="profile">${v ? 'Change' : 'Choose'}</button></div>
        <div class="row"><div class="t"><b>Voice messages</b><small>Play push-to-talk messages as they arrive.</small></div>${seg('autoplay', [[1, 'Auto'], [0, 'Tap to play']], st.autoplay ? 1 : 0)}</div>
        <div class="row"><div class="t"><b>Read the chat aloud</b><small>New messages are read in the sender's voice.</small></div>${seg('autoread', [[0, 'Off'], [1, 'On']], st.autoread ? 1 : 0)}</div>
        <div class="row"><div class="t"><b>Game music while someone talks</b><small>Pause your game's sound during voice messages.</small></div>${seg('music', [['keep', 'Keep'], ['pause', 'Pause']], st.music)}</div>
        <div class="row"><div class="t"><b>Voice volume</b></div><input type="range" min="0" max="1" step="0.1" value="${st.vol}" data-set="vol" aria-label="Voice volume" style="width:120px"></div>
        <div style="margin-top:12px"><button class="btn s g" data-r="leave" style="color:var(--danger)">Leave this room</button></div></div>
    </div></div>` }
export const logLine = x => ({ make: `${x.by} created the room`, join: `${x.by} joined`, leave: `${x.by} left`, icon: `${x.by} changed the room icon to ${x.x}`, name: `${x.by} renamed the room to ${x.x}`,
  boss: `${x.by} made ${x.x} the Chairman`, size: `${x.by} set the room size to ${x.x}`, code: `${x.by} made a new room code`, pub: `${x.by} made the room ${x.x}`,
  pc: `🎲 ${x.x} won the Play Check and is the new Chairman 👑`, newboss: `${x.x} is the Chairman now` }[x.k] || x.x);

/* ---------- what the buttons do ---------- */
function wire(el) {
  el.addEventListener('submit', e => { if (e.target.dataset.r !== 'sendform') return; e.preventDefault(); const i = el.querySelector('#rSay'); if (host && i && post(host.arg, i.value)) { i.value = ''; i.focus() } });
  el.addEventListener('input', e => { if (e.target.dataset.set === 'vol') setSetting('vol', +e.target.value) });
  el.addEventListener('click', async e => { const b = e.target.closest('button'); if (!b || !host) return; const r = get(host.arg), a = b.dataset.r;
    if (b.dataset.set && b.dataset.set !== 'vol') { const k = b.dataset.set, val = b.dataset.v;
      if (k === 'pub') { if (r && r.boss === myCode() && r.pub !== (val === '1')) change(r, x => { x.pub = val === '1'; say(x, 'pub', x.pub ? 'public' : 'private') }); return }
      setSetting(k, k === 'music' ? val : val === '1'); return draw() }
    if (b.dataset.playin) { if (r) setActive(r.id); location.href = ROOT + b.dataset.playin; return }
    if (b.dataset.icon) { if (r && r.icon !== b.dataset.icon) { change(r, x => { x.icon = b.dataset.icon; say(x, 'icon', b.dataset.icon) }); NX.note(`Room icon changed to ${b.dataset.icon} — the room has been told.`) } return }
    if (!a || a === 'send') return;
    if (a === 'newpub') { newPub = b.dataset.v === '1'; return draw() }
    if (a === 'create') { const n = A.cleanName((el.querySelector('#rName') || {}).value), pr = A.nameProblem(n); if (pr) return rmsg(pr.replace('Your name', 'The room name').replace('a name', 'a room name'));
      if (mine().length >= MAXROOMS) return rmsg(WHY.max); const nr = clean({ id: 'r' + rand(10), code: newCode(), name: n, icon: ICONS[Math.floor(Math.random() * 8)], boss: myCode(), size: MAX, pub: newPub, members: [myMember()], v: Date.now(), by: myCode(), tk: [], log: [{ at: Date.now(), k: 'make', by: me().name }] });
      put(nr); connect(nr); lobbyTrack(); return NX.go('room/' + nr.id) }
    if (a === 'join') { const code = ((el.querySelector('#rCode') || {}).value || '').toUpperCase().replace(/[^0-9A-Z]/g, ''); if (!CODE6.test(code)) return rmsg('A room code has 6 letters and numbers.');
      if (mine().some(x => x.code === code)) return rmsg('You\'re already in that room.');
      rmsg('Knocking…', true); const out = await knock('nx-rjoin-' + code, {}); if (out.room) return NX.go('room/' + out.room.id); return rmsg(WHY[out.why] || WHY.nobody) }
    if (a === 'joinpub') { if (!me()) return NX.go('profile'); rmsg('Knocking…', true); const out = await knock('nx-room-' + b.dataset.id, { pub: 1 }); if (out.room) return NX.go('room/' + out.room.id); return rmsg(WHY[out.why] || WHY.nobody) }
    if (a === 'needcode') { const i = el.querySelector('#rCode'); if (i) { i.focus(); i.scrollIntoView({ block: 'center' }) } return rmsg('Private room: enter its code to join. Ask a member for it.', true) }
    if (!r) return;
    if (a === 'pc') return startPlayCheck(r.id);
    if (a === 'icons') { const box = el.querySelector('#rIcons'); box.innerHTML = box.innerHTML ? '' : `<div class="card" style="margin-top:14px"><h3>Room icon</h3><p class="muted" style="margin:0 0 10px;font-size:14px">Any member can change it. The room is told.</p><div style="display:flex;flex-wrap:wrap;gap:6px">${ICONS.map(i => `<button data-icon="${i}" aria-label="${i}" style="font-size:26px;width:48px;height:48px;border-radius:14px;border:1px solid ${i === r.icon ? 'var(--accent)' : 'var(--line)'};background:var(--raise)">${i}</button>`).join('')}</div></div>`; return }
    if (a === 'rename' && r.boss === myCode()) { const n = A.cleanName(prompt('New room name', r.name) || ''); if (!n || n === r.name) return; const pr = A.nameProblem(n); if (pr) return NX.note(pr, true); return change(r, x => { x.name = n; say(x, 'name', n) }) }
    if (a === 'size' && r.boss === myCode()) { const n = +b.dataset.n; if (n < r.members.length) return; return change(r, x => { x.size = n; say(x, 'size', n) }) }
    if (a === 'boss' && r.boss === myCode()) { const m = r.members.find(x => x.c === b.dataset.c); if (!m || !confirm(`Make ${m.n} the Chairman? Only the Chairman renames the room and starts calls.`)) return; return change(r, x => { x.boss = m.c; say(x, 'boss', m.n) }) }
    if (a === 'copycode' && r.boss === myCode()) return A.copy(r.code, 'Room code copied.');
    if (a === 'sharecode' && r.boss === myCode()) { const text = `Join my room "${r.name}" on Nexellant: open Meeting Rooms and enter the code ${r.code}.`; if (navigator.share) { try { await navigator.share({ title: r.name, text, url: ROOT + '#/meet' }) } catch (_) {} return } return A.copy(text, 'Copied — send it to a friend.') }
    if (a === 'newcode' && r.boss === myCode()) { if (!confirm('Make a new room code? The old one stops working.')) return; const L = live.get(r.id); if (L) { L.ch.close(); L.jch.close(); live.delete(r.id) }
      change(r, x => { x.code = newCode(); say(x, 'code') }); connect(get(r.id)); const L2 = live.get(r.id); if (L2) L2.ch.ready.then(() => L2.ch.send('state', { room: get(r.id) })); return }
    if (a === 'invite') { const t = rand(12); change(r, x => { x.tk.push({ t, at: Date.now() }) }); dbInvite(r.id, b.dataset.c); return A.invite(b.dataset.c, { game: 'Nexellant', room: '', name: r.name, url: ROOT + '#/room/join/' + r.id + '.' + t }) }
    if (a === 'leave') { if (!confirm(`Leave ${r.name}?${r.boss === myCode() && r.members.length > 1 ? ' Someone else becomes the Chairman.' : r.members.length === 1 ? ' You\'re the last member, so the room will be deleted.' : ''}`)) return;
      const rest = r.members.filter(m => m.c !== myCode());
      if (rest.length) change(r, x => { x.members = rest; say(x, 'leave'); if (x.boss === myCode()) { x.boss = rest.slice().sort((p, q) => p.j - q.j)[0].c; say(x, 'newboss', memberName(x, x.boss)) } });
      setTimeout(() => drop(r.id), 600); NX.note(rest.length ? `You left ${r.name}.` : `You left ${r.name}, and the room was deleted.`); return NX.go('rooms') } });
  el.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.dataset.renter) { e.preventDefault(); const b = el.querySelector(`[data-r="${e.target.dataset.renter}"]`); if (b) b.click() } }) }
const rmsg = (t, ok) => { const m = host && host.el.querySelector('[data-rmsg]'); if (m) { m.textContent = t; m.style.color = ok ? 'var(--muted)' : 'var(--danger)' } else NX.note(t, true) };
async function joinFromInvite(el, s) { const [id, t] = s.split('.'); history.replaceState(null, '', '#/meet'); host = { el, name: 'meet', arg: '' };
  if (get(id)) return NX.go('room/' + id);
  el.innerHTML = '<div class="empty">Joining the room…</div>';
  if (!/^r[0-9a-z]{10}$/.test(id || '') || !/^[0-9a-z]{12}$/.test(t || '')) { draw(); return rmsg('That invite link isn\'t complete.') }
  const out = await knock('nx-room-' + id, { t }); if (out.room) return NX.go('room/' + out.room.id); draw(); rmsg(WHY[out.why] || WHY.nobody) }

// on every page: stay connected to my rooms (chat, Play Checks, calls); in a game, the room button comes too
export function boot() { connectAll(); if (GAME && me() && mine().length) loadCall().then(m => m.boot()) }
addEventListener('online', () => { connectAll(); changed() });
addEventListener('offline', () => { for (const L of live.values()) { L.ch.close(); L.jch.close() } live.clear(); if (lobby) { lobby.close(); lobby = null } changed() });
