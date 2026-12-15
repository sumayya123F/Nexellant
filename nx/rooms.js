// My Rooms: a group's own place on Nexellant (a website feature, not part of a game).
// - Up to 10 members (the Boss can choose a smaller size), offline members included; you can be in up to 4 rooms.
// - Every member keeps a copy of the room (name, icon, members, Boss…) in their profile; copies catch up whenever
//   members are online together (Realtime channel "nx-room-<id>"), so no database tables are needed.
// - Only the Boss renames the room, sets its size and sees / shares its code. Anyone can change the icon; the room is told.
// - Joining: with the room code (from the Boss), or from an invite (a one-time ticket, so the code stays with the Boss).
//   Someone from the room has to be online to let you in.
// - Walkie-talkie: hold to talk, let go to send; everyone in the room who is online hears it.
// - Calls: voice, and the game screens members choose to share (never cameras). They follow you into games.
import { api as A } from './social.js';
const esc = A.esc, NX = window.NX, ROOT = A.ROOT;
const ICONS = ['🎮', '🎲', '🃏', '🎵', '🎧', '🏆', '⚽', '🚀', '🌊', '🌙', '⭐', '🔥', '🍕', '🐱', '🦊', '🐼', '🎨', '📚', '🧩', '👾', '🏝️', '🎯', '💎', '🌸'];
const MAX = 10, MAXROOMS = 4, SIZES = [2, 4, 6, 8, 10], TICKET = 30 * 60e3, LOGN = 60, TALK = 10;
const PICS = Object.values(A.PICS), picOk = p => PICS.includes(p) ? p : '👤';
const GAME = (() => { const m = location.pathname.match(/\/games\/([^/.]+)/); if (!m) return '';
  return { uno: 'UNO', gridlock: 'GRIDLOCK', vyro: 'VYRO', jambox: 'JAMBOX', nonotune: 'NONOTUNE', 'mind-vault': 'Mind Vault', 'boat-simulation': 'Boat Simulation' }[m[1]] || '' })();
const PLAY = [['UNO', 'games/uno.html', '🃏'], ['GRIDLOCK', 'games/gridlock/index.html', '🔵'], ['VYRO', 'games/vyro/index.html', '🌊'], ['JAMBOX', 'games/jambox/index.html', '🎤'],
  ['NONOTUNE', 'games/nonotune/index.html', '🎼'], ['Mind Vault', 'games/mind-vault/index.html', '🔐'], ['Boat Simulation', 'games/boat-simulation/index.html', '⛵']];
const rand = (n, set = '0123456789abcdefghijklmnopqrstuvwxyz') => { const r = crypto.getRandomValues(new Uint8Array(n)); let s = ''; for (const x of r) s += set[x % set.length]; return s };
const newCode = () => rand(6, '23456789ABCDEFGHJKLMNPQRSTUVWXYZ'), CODE6 = /^[2-9A-HJ-NP-Z]{6}$/;
const me = () => A.prof, myCode = () => A.prof && A.prof.code;
const myMember = () => ({ c: myCode(), n: me().name, p: A.myPic(), j: Date.now() });

/* ---------- a room, as everybody keeps it ---------- */
function clean(r) { if (!r || !/^r[0-9a-z]{10}$/.test(r.id || '') || !CODE6.test(r.code || '')) return null; const seen = new Set();
  const members = (Array.isArray(r.members) ? r.members : []).filter(m => m && A.CODE_RE.test(m.c || '') && !seen.has(m.c) && seen.add(m.c)).slice(0, MAX)
    .map(m => ({ c: m.c, n: A.cleanName(m.n) || 'Player', p: picOk(m.p), j: +m.j || 0 }));
  const boss = members.some(m => m.c === r.boss) ? r.boss : (members.slice().sort((a, b) => a.j - b.j)[0] || {}).c || '';
  return { id: r.id, code: r.code, name: A.cleanName(r.name) || 'Our room', icon: ICONS.includes(r.icon) ? r.icon : '🎮', boss, size: SIZES.includes(+r.size) ? +r.size : MAX,
    members, v: +r.v || 0, by: A.CODE_RE.test(r.by || '') ? r.by : '', tk: (Array.isArray(r.tk) ? r.tk : []).filter(t => t && /^[0-9a-z]{12}$/.test(t.t || '') && Date.now() - (+t.at || 0) < TICKET).slice(-20).map(t => ({ t: t.t, at: +t.at })),
    log: (Array.isArray(r.log) ? r.log : []).slice(-LOGN).map(x => ({ at: +x.at || 0, k: String(x.k || '').slice(0, 8), by: A.cleanName(x.by) || '', x: String(x.x || '').slice(0, 60) })) } }
const mine = () => ((me() && me().rooms) || []).map(clean).filter(Boolean);
const get = id => mine().find(r => r.id === id);
function put(r) { const p = me(); if (!p) return; const rs = mine().filter(x => x.id !== r.id); A.save({ ...p, rooms: [...rs, r].sort((a, b) => a.name.localeCompare(b.name)) }); changed() }
function drop(id) { const p = me(); if (!p) return; A.save({ ...p, rooms: mine().filter(x => x.id !== id) }); const L = live.get(id); if (L) { L.ch.close(); L.jch.close(); live.delete(id) } changed() }
const say = (r, k, x) => { r.log = [...r.log, { at: Date.now(), k, by: me().name, x: String(x || '').slice(0, 60) }].slice(-LOGN) };
// every change: a new version, by me, sent to everyone online in the room
function change(r, fn) { fn(r); r.v = Math.max(Date.now(), r.v + 1); r.by = myCode(); put(r); const L = live.get(r.id); if (L) L.ch.send('state', { room: r }) }

/* ---------- live: the room's channels while Nexellant is open ---------- */
const live = new Map();   // id → {ch, jch, online: [{c,n,p,g}], clips: [], unread}
let active = sessionStorage.getItem('nx-room') || '', open = '';   // active: the room you're playing with; open: the room page on screen
function connect(r) { if (live.has(r.id) || !navigator.onLine) return; const L = { online: [], clips: [], unread: 0, code: r.code, sentV: 0 };
  L.ch = A.channel('nx-room-' + r.id, { key: A.TAB, onPresence: l => { L.online = l.filter(x => A.CODE_RE.test(x.c || '')); changed() }, onMsg: (ev, d) => roomMsg(r.id, ev, d) });
  L.ch.track({ c: myCode(), n: me().name, p: A.myPic(), g: GAME, at: Date.now() });
  L.ch.ready.then(ok => { if (ok === 'ok') { const x = get(r.id); if (x) L.ch.send('hi', { v: x.v }) } });
  L.jch = A.channel('nx-rjoin-' + r.code, { key: 'm-' + A.TAB, onMsg: (ev, d) => joinMsg(r.id, ev, d) });
  live.set(r.id, L) }
function connectAll() { if (!me()) return; for (const r of mine()) { const L = live.get(r.id); if (L && L.code !== r.code) { L.ch.close(); L.jch.close(); live.delete(r.id) } connect(r) }
  for (const id of [...live.keys()]) if (!get(id)) { live.get(id).ch.close(); live.get(id).jch.close(); live.delete(id) } }
const onlineCodes = id => { const L = live.get(id); return L ? [...new Set(L.online.map(x => x.c))] : [] };
// one member answers knocks: the Boss if online, otherwise the online member with the smallest code
const answerer = r => { const on = onlineCodes(r.id).filter(c => r.members.some(m => m.c === c)); return on.includes(r.boss) ? r.boss : on.sort()[0] };
function roomMsg(id, ev, d) { const r = get(id), L = live.get(id); if (!r || !L || !d) return;
  if (ev === 'hi') { if (r.v > (+d.v || 0) && L.sentV !== r.v) { L.sentV = r.v; setTimeout(() => { const x = get(id); if (x) L.ch.send('state', { room: x }) }, 150 + Math.random() * 400) } return }
  if (ev === 'state') { const s = clean(d.room); if (!s || s.id !== id || s.v <= r.v) return; L.sentV = s.v;
    const byMember = r.members.some(m => m.c === s.by) || s.members.some(m => m.c === s.by);
    if (!byMember) return;
    // only the Boss changes the name, the size and the code, and hands over the Boss role
    // (the one exception: a Boss who leaves passes the role on, and isn't a member any more)
    const bossLeft = !s.members.some(m => m.c === r.boss) && s.by === r.boss;
    if (s.by !== r.boss) { s.name = r.name; s.size = r.size; s.code = r.code; if (!bossLeft) s.boss = r.boss }
    if (s.icon !== r.icon && open === id) NX.note(`${lastBy(s, 'icon') || 'Someone'} changed the room icon to ${s.icon}`);
    const seen = new Set(s.log.map(x => x.at + x.x)); s.log = [...s.log, ...r.log.filter(x => !seen.has(x.at + x.x))].sort((a, b) => a.at - b.at).slice(-LOGN);
    if (!s.members.some(m => m.c === myCode())) { NX.note(`You're no longer in ${r.name}.`); return drop(id) }
    return put(s) }
  if (ev === 'walkie') { if (!onlineCodes(id).includes(d.by) || typeof d.b64 !== 'string' || d.b64.length > 220000 || !/^audio\/[a-z0-9.;=+ -]+$/i.test(d.mime || '')) return;
    const m = r.members.find(x => x.c === d.by); if (!m) return;
    const clip = { by: m.n, at: Date.now(), len: Math.min(TALK, +d.len || 0), url: URL.createObjectURL(new Blob([Uint8Array.from(atob(d.b64), c => c.charCodeAt(0))], { type: d.mime })) };
    L.clips = [...L.clips, clip].slice(-12);
    if (open === id || active === id) playClip(clip); else L.unread++;
    return changed() }
  if (ev === 'knock') return letIn(r, d, L.ch) }
function joinMsg(id, ev, d) { const r = get(id), L = live.get(id); if (!r || !L || ev !== 'knock') return; letIn(r, d, L.jch, true) }
// someone knocks (with the code, or with a ticket from an invite): the answering member lets them in if there's room
function letIn(r, d, ch, byCode) { if (!d || !d.me || !A.CODE_RE.test(d.me.c || '') || typeof d.nonce !== 'string' || answerer(r) !== myCode()) return;
  if (!byCode) { const t = r.tk.find(x => x.t === d.t); if (!t) return ch.send('nope', { to: d.me.c, nonce: d.nonce, why: 'expired' }) }
  if (r.members.some(m => m.c === d.me.c)) return ch.send('welcome', { to: d.me.c, nonce: d.nonce, room: r });
  if (r.members.length >= r.size) return ch.send('nope', { to: d.me.c, nonce: d.nonce, why: 'full' });
  change(r, x => { x.members.push({ c: d.me.c, n: A.cleanName(d.me.n) || 'Player', p: picOk(d.me.p), j: Date.now() }); x.tk = x.tk.filter(t => t.t !== d.t); x.log.push({ at: Date.now(), k: 'join', by: A.cleanName(d.me.n) || 'Player', x: '' }) });
  ch.send('welcome', { to: d.me.c, nonce: d.nonce, room: get(r.id) }) }
const lastBy = (r, k) => { for (let i = r.log.length - 1; i >= 0; i--) if (r.log[i].k === k) return r.log[i].by; return '' };

// knocking: with a room code, or with an invite's ticket
async function knock(chName, extra) { if (!me()) return { why: 'guest' }; if (mine().length >= MAXROOMS) return { why: 'max' }; if (!navigator.onLine) return { why: 'offline' };
  const nonce = rand(8); let done;
  const res = new Promise(r => done = r), t = setTimeout(() => done({ why: 'nobody' }), 9000);
  const ch = A.channel(chName, { key: 'k-' + rand(8), onMsg: (ev, d) => { if (!d || d.to !== myCode() || d.nonce !== nonce) return;
    if (ev === 'welcome') { const r = clean(d.room); if (r && r.members.some(m => m.c === myCode())) done({ room: r }) } else if (ev === 'nope') done({ why: d.why === 'full' ? 'full' : 'expired' }) } });
  if (await ch.ready !== 'ok') { clearTimeout(t); ch.close(); return { why: 'offline' } }
  ch.send('knock', { me: { c: myCode(), n: me().name, p: A.myPic() }, nonce, ...extra });
  const out = await res; clearTimeout(t); setTimeout(() => ch.close(), 500);
  if (out.room) { put(out.room); connect(out.room) } return out }
const WHY = { guest: 'Create a profile first: rooms are for people with a profile.', max: `You're already in ${MAXROOMS} rooms. Leave one to join another.`, offline: 'You need the internet to join a room.',
  nobody: 'Nobody from that room answered. Check the code, and ask someone in the room (the Boss, say) to open Nexellant, then try again.', full: 'That room is full.', expired: 'That invite has expired. Ask for a new one.' };

/* ---------- walkie-talkie ---------- */
let rec = null;
async function talkStart(id, btn) { if (rec) return; const L = live.get(id); if (!L) return NX.note('You need the internet to talk to the room.', true);
  if (!window.MediaRecorder) return NX.note('This browser can\'t record a voice message.', true);
  let stream; try { stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } }) } catch (_) { return NX.note('🎙️ Allow the microphone to use the walkie-talkie.', true) }
  const mime = ['audio/webm;codecs=opus', 'audio/ogg;codecs=opus', 'audio/mp4'].find(m => MediaRecorder.isTypeSupported(m)) || '';
  const mr = new MediaRecorder(stream, { ...(mime ? { mimeType: mime } : {}), audioBitsPerSecond: 24000 }), parts = [];
  rec = { id, mr, stream, at: Date.now(), btn, cut: setTimeout(() => talkStop(), TALK * 1000) };
  mr.ondataavailable = e => { if (e.data.size) parts.push(e.data) };
  mr.onstop = async () => { stream.getTracks().forEach(t => t.stop()); const len = (Date.now() - rec.at) / 1000, r = rec; rec = null; paintTalk(r.btn, false);
    if (len < .4) return NX.note('Hold the button while you talk.');
    const blob = new Blob(parts, { type: mr.mimeType || mime || 'audio/webm' }), b64 = await new Promise(res => { const fr = new FileReader(); fr.onload = () => res(String(fr.result).split(',')[1] || ''); fr.readAsDataURL(blob) });
    if (b64.length > 220000) return NX.note('That was too long to send. Keep it under ' + TALK + ' seconds.', true);
    const L2 = live.get(r.id); if (!L2) return; L2.ch.send('walkie', { by: myCode(), mime: blob.type, b64, len: Math.round(len) });
    L2.clips = [...L2.clips, { by: 'You', at: Date.now(), len: Math.round(len), url: URL.createObjectURL(blob), mine: true }].slice(-12); changed() };
  mr.start(); paintTalk(btn, true) }
function talkStop() { if (rec && rec.mr.state === 'recording') { clearTimeout(rec.cut); rec.mr.stop() } }
function paintTalk(btn, on) { if (!btn) return; btn.classList.toggle('on', on); btn.querySelector('span').textContent = on ? 'Talking… let go to send' : 'Hold to talk' }
let playing = null;
function playClip(c) { if (playing) playing.pause(); const a = new Audio(c.url); playing = a; a.play().catch(() => { c.blocked = true; changed() }) }

/* ---------- calls: voice, and shared game screens (never cameras) ---------- */
let call = null;   // {id, ch, mod, list}
async function joinCall(id) { if (call) return; const r = get(id); if (!r) return; const mod = await import(ROOT + 'nx/call.js');
  const c = call = { id, list: [], mod };
  c.ch = A.channel('nx-call-room-' + id, { key: A.TAB, onPresence: l => { c.list = l; mod.presence(l); changed() }, onMsg: (ev, d) => mod.msg(ev, d) });
  if (await c.ch.ready !== 'ok') { c.ch.close(); call = null; return NX.note('Couldn\'t reach the call — check your internet.', true) }
  mod.join(c.ch, { me: A.TAB, name: me().name, pic: A.myPic(), video: false, root: ROOT, screenOnly: true, title: r.name, onChange: () => { if (!mod.active() && call === c) { c.ch.close(); call = null } changed() } });
  mod.presence(c.list) }
function leaveCall() { if (call) { call.mod.leave(); if (call) { call.ch.close(); call = null } } changed() }

/* ---------- drawing ---------- */
let host = null;
function changed() { if (host && document.body.contains(host.el)) draw(); paintBar() }
window.NX_roomsChanged = changed;
export function view(el, name, arg) { connectAll(); host = { el, name, arg }; open = name === 'room' ? arg : '';
  if (!el.dataset.rwired) { el.dataset.rwired = '1'; wire(el) }
  if (name === 'room' && arg && arg.startsWith('join/')) return joinFromInvite(el, arg.slice(5));
  draw() }
function draw() { const { el, name, arg } = host; const keep = {}; el.querySelectorAll('input[id]').forEach(i => keep[i.id] = i.value); const f = document.activeElement && el.contains(document.activeElement) ? document.activeElement.id : '';
  if (rec && el.contains(rec.btn)) return;            // don't redraw under a finger that's holding the walkie-talkie
  el.innerHTML = name === 'rooms' ? list() : room(get(arg));
  for (const id in keep) { const i = el.querySelector('#' + id); if (i && keep[id]) i.value = keep[id] } if (f) { const i = el.querySelector('#' + f); if (i) i.focus() } }
const guest = () => `<h1>My Rooms</h1><p class="lead">A room is your group's place on Nexellant: up to ${MAX} members, a walkie-talkie and calls that follow you into every game.</p>
  <div class="card" style="text-align:center;padding:34px 20px"><h2>Rooms need a profile</h2><p class="muted" style="max-width:460px;margin:8px auto 18px">You're playing as a guest, so nobody can find or invite you. Create a free profile to make or join rooms.</p><button class="btn p" data-go="profile">Create a profile</button></div>`;
function list() { if (!me()) return guest(); const rs = mine(), full = rs.length >= MAXROOMS;
  return `<h1>My Rooms</h1><p class="lead">Your groups on Nexellant. Up to ${MAX} members each, including members who are offline. You can be in up to ${MAXROOMS} rooms.</p>
  <div class="grid" style="grid-template-columns:repeat(auto-fill,minmax(240px,1fr))">${rs.map(r => { const on = onlineCodes(r.id).filter(c => c !== myCode()).length, L = live.get(r.id);
    return `<button class="game" data-go="room/${r.id}" style="padding:16px;gap:6px"><div style="display:flex;align-items:center;gap:12px"><div style="font-size:34px;width:52px;height:52px;border-radius:16px;display:grid;place-items:center;background:var(--raise);border:1px solid var(--line)">${esc(r.icon)}</div>
      <div style="min-width:0;flex:1"><strong>${esc(r.name)}</strong><small>${r.members.length} of ${r.size} members${r.boss === myCode() ? ' · you\'re the Boss' : ''}</small></div>${L && L.unread ? `<span class="badge on" style="position:static">${L.unread}</span>` : ''}</div>
      <small style="color:${on ? 'var(--good)' : 'var(--muted)'}">${!navigator.onLine ? 'You\'re offline' : on ? `${on} online now` : 'Nobody else online'}</small></button>` }).join('')}</div>
  ${rs.length ? '' : '<div class="empty">You\'re not in any room yet. Create one for your friends, or join one with a code.</div>'}
  <div class="cols" style="margin-top:22px"><div class="card"><h3>Create a room</h3><p class="muted" style="margin:0 0 10px;font-size:14px">You'll be its Boss: you name it and share its code.</p>
    <div style="display:flex;gap:8px"><input class="f" id="rName" maxlength="20" placeholder="Room name" data-renter="create"><button class="btn p" data-r="create" ${full ? 'disabled' : ''}>Create</button></div></div>
  <div class="card"><h3>Join with a code</h3><p class="muted" style="margin:0 0 10px;font-size:14px">The room's Boss gives out its code. Someone from the room must be online to let you in.</p>
    <div style="display:flex;gap:8px"><input class="f" id="rCode" maxlength="7" placeholder="ROOM CODE" autocomplete="off" style="text-transform:uppercase;font-family:ui-monospace,monospace;letter-spacing:.12em" data-renter="join"><button class="btn p" data-r="join" ${full ? 'disabled' : ''}>Join</button></div></div></div>
  <p class="muted" data-rmsg role="status" style="margin-top:12px;min-height:20px">${full ? `You're in ${MAXROOMS} rooms, the most you can be in. Leave one to create or join another.` : ''}</p>
  <div class="card" style="margin-top:6px"><h3>Meeting Rooms</h3><p class="muted" style="margin:0;font-size:14px">Meeting Rooms are a separate feature, coming with their agreed design.</p></div>` }
function room(r) { if (!me()) return guest(); if (!r) return `<button class="btn s g back" data-go="rooms">← My Rooms</button><div class="empty">This room isn't in your rooms any more.</div>`;
  const L = live.get(r.id), on = onlineCodes(r.id), boss = r.boss === myCode(), bossM = r.members.find(m => m.c === r.boss) || {}, inCall = call && call.id === r.id;
  const people = r.members.slice().sort((a, b) => (on.includes(b.c) - on.includes(a.c)) || a.j - b.j).map(m => { const o = on.includes(m.c), pr = L && L.online.find(x => x.c === m.c);
    return `<div class="row"><div style="width:42px;height:42px;border-radius:50%;display:grid;place-items:center;background:var(--raise);border:1px solid var(--line);font-size:22px;flex:none">${esc(m.p)}</div>
      <div class="t"><b>${esc(m.n)}${m.c === myCode() ? ' (you)' : ''}${m.c === r.boss ? ' <span title="Boss">👑</span>' : ''}</b><small><span style="display:inline-block;width:8px;height:8px;border-radius:50%;margin-right:6px;background:${o ? 'var(--good)' : 'var(--muted)'};opacity:${o ? 1 : .5}"></span>${o ? (pr && pr.g ? 'Playing ' + esc(pr.g) : 'Online') : 'Offline'}</small></div>
      ${boss && m.c !== myCode() ? `<button class="btn s g" data-r="boss" data-c="${esc(m.c)}">Make Boss</button>` : ''}</div>` }).join('');
  const friends = me().follows.filter(f => !r.members.some(m => m.c === f.code)).map(f => { const s = A.friends.get(f.code) || {}; return { f, s } }).filter(x => x.s.online);
  const clips = L ? L.clips.slice().reverse() : [];
  return `<button class="btn s g back" data-go="rooms">← My Rooms</button>
  <div style="display:flex;align-items:center;gap:16px;flex-wrap:wrap"><button data-r="icons" aria-label="Change the room icon" title="Change the room icon (anyone can)" style="font-size:44px;width:76px;height:76px;border-radius:22px;border:1px solid var(--line);background:var(--raise);display:grid;place-items:center">${esc(r.icon)}</button>
    <div style="flex:1;min-width:200px"><h1 style="margin:0">${esc(r.name)}</h1><div class="muted">${r.members.length} of ${r.size} members · 👑 Boss: ${esc(bossM.n || '—')}${!navigator.onLine ? ' · you\'re offline' : ''}</div></div>
    ${boss ? '<button class="btn s" data-r="rename">Rename</button>' : ''}</div>
  <div id="rIcons"></div>
  <div class="cols" style="margin-top:22px">
    <div class="card"><h3>Walkie-talkie</h3><p class="muted" style="margin:0 0 12px;font-size:14px">Hold the button and talk; let go to send. Everyone in the room who is online hears it, here or in a game.</p>
      <button class="talk" data-talk="${r.id}" ${L ? '' : 'disabled'} style="width:100%;min-height:64px;border-radius:20px;border:0;background:var(--btn);color:var(--btn-ink);font-weight:800;font-size:16px;display:flex;align-items:center;justify-content:center;gap:10px;box-shadow:var(--glow);touch-action:none;user-select:none;-webkit-user-select:none">🎙️ <span>Hold to talk</span></button>
      <div class="list" style="margin-top:8px">${clips.length ? clips.map((c, i) => `<div class="row"><div class="t"><b>${esc(c.by)}</b><small>${new Date(c.at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} · ${c.len || 1}s</small></div><button class="btn s" data-clip="${clips.length - 1 - i}">▶ Play</button></div>`).join('') : '<div class="empty" style="padding:14px">No voice messages yet.</div>'}</div></div>
    <div class="card"><h3>Call</h3><p class="muted" style="margin:0 0 12px;font-size:14px">Talk together, and see the game screens members share from inside their games. Cameras are never used.</p>
      ${inCall ? '<button class="btn" data-r="leavecall">Leave the call</button>' : call ? '<p class="muted">You\'re in another room\'s call.</p>' : `<button class="btn p" data-r="call" ${L ? '' : 'disabled'}>📞 Join the call</button>`}
      <h3 style="margin-top:20px">Play together</h3><p class="muted" style="margin:0 0 10px;font-size:14px">Open a game with this room: the walkie-talkie and the call come with you.</p>
      <div style="display:flex;flex-wrap:wrap;gap:8px">${PLAY.map(([n, u, g]) => `<button class="btn s" data-playin="${esc(u)}">${g} ${esc(n)}</button>`).join('')}</div></div>
    <div class="card"><h3>Members</h3><div class="list">${people}</div></div>
    <div class="card"><h3>Invite friends</h3><p class="muted" style="margin:0 0 6px;font-size:14px">Friends you follow who are online. They're asked first.</p>
      <div class="list">${friends.length ? friends.map(({ f, s }) => { const [t, dis] = A.invLabel(f.code); return `<div class="row"><div class="t"><b>${esc(s.n || f.name)}</b><small>${s.g ? 'Playing ' + esc(s.g) : 'Online'}</small></div><button class="btn s p" data-r="invite" data-c="${esc(f.code)}" ${dis || r.members.length >= r.size ? 'disabled' : ''}>${esc(r.members.length >= r.size ? 'Room full' : t)}</button></div>` }).join('') : '<div class="empty" style="padding:14px">None of the friends you follow are online right now.</div>'}</div>
      <h3 style="margin-top:18px">Room code</h3>${boss ? `<div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap"><span style="font:800 24px ui-monospace,monospace;letter-spacing:.14em;color:var(--accent)">${esc(r.code)}</span><button class="btn s" data-r="copycode">Copy</button><button class="btn s" data-r="sharecode">Share</button><button class="btn s g" data-r="newcode">New code</button></div>
        <p class="muted" style="margin:8px 0 0;font-size:14px">Only you, the Boss, can see and share it. A new code stops the old one working.</p>` : '<p class="muted" style="margin:0;font-size:14px">Only the Boss can share the room code. Ask them, or invite friends from the list above.</p>'}</div>
    ${boss ? `<div class="card"><h3>Room size</h3><p class="muted" style="margin:0 0 10px;font-size:14px">How many members the room can have, including offline members.</p><div class="seg" role="group" aria-label="Room size">${SIZES.map(n => `<button data-r="size" data-n="${n}" aria-pressed="${r.size === n}" ${n < r.members.length ? 'disabled' : ''}>${n}</button>`).join('')}</div></div>` : ''}
    <div class="card"><h3>What's happened</h3><div class="list">${r.log.slice(-12).reverse().map(x => `<div class="row"><div class="t"><small>${new Date(x.at).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}</small><b style="font-weight:600">${esc(logLine(x))}</b></div></div>`).join('') || '<div class="empty" style="padding:14px">Nothing yet.</div>'}</div>
      <div style="margin-top:14px"><button class="btn s g" data-r="leave" style="color:var(--danger)">Leave this room</button></div></div>
  </div>` }
const logLine = x => ({ make: `${x.by} created the room`, join: `${x.by} joined`, leave: `${x.by} left`, icon: `${x.by} changed the room icon to ${x.x}`, name: `${x.by} renamed the room to ${x.x}`,
  boss: `${x.by} made ${x.x} the Boss`, size: `${x.by} set the room size to ${x.x}`, code: `${x.by} made a new room code` }[x.k] || x.x);

/* ---------- what the buttons do ---------- */
function wire(el) {
  el.addEventListener('click', async e => { const b = e.target.closest('button'); if (!b || !host) return; const r = get(host.arg), a = b.dataset.r;
    if (b.dataset.clip != null) { const L = live.get(host.arg); const c = L && L.clips[+b.dataset.clip]; if (c) playClip(c); return }
    if (b.dataset.playin) { if (r) { sessionStorage.setItem('nx-room', r.id); active = r.id } location.href = ROOT + b.dataset.playin; return }
    if (b.dataset.icon) { if (r && r.icon !== b.dataset.icon) { change(r, x => { x.icon = b.dataset.icon; say(x, 'icon', b.dataset.icon) }); NX.note(`Room icon changed to ${b.dataset.icon} — the room has been told.`) } return }
    if (!a) return;
    if (a === 'create') { const n = A.cleanName((el.querySelector('#rName') || {}).value), pr = A.nameProblem(n); if (pr) return rmsg(pr.replace('name', 'room name').replace('Your room name', 'The room name'));
      if (mine().length >= MAXROOMS) return rmsg(WHY.max); const nr = clean({ id: 'r' + rand(10), code: newCode(), name: n, icon: ICONS[Math.floor(Math.random() * 8)], boss: myCode(), size: MAX, members: [myMember()], v: Date.now(), by: myCode(), tk: [], log: [{ at: Date.now(), k: 'make', by: me().name }] });
      put(nr); connect(nr); return NX.go('room/' + nr.id) }
    if (a === 'join') { const code = ((el.querySelector('#rCode') || {}).value || '').toUpperCase().replace(/[^0-9A-Z]/g, ''); if (!CODE6.test(code)) return rmsg('A room code has 6 letters and numbers.');
      if (mine().some(x => x.code === code)) return rmsg('You\'re already in that room.');
      rmsg('Knocking…', true); const out = await knock('nx-rjoin-' + code, {}); if (out.room) return NX.go('room/' + out.room.id); return rmsg(WHY[out.why] || WHY.nobody) }
    if (!r) return;
    if (a === 'icons') { const box = el.querySelector('#rIcons'); box.innerHTML = box.innerHTML ? '' : `<div class="card" style="margin-top:14px"><h3>Room icon</h3><p class="muted" style="margin:0 0 10px;font-size:14px">Anyone in the room can change it. Everyone is told.</p><div style="display:flex;flex-wrap:wrap;gap:6px">${ICONS.map(i => `<button data-icon="${i}" aria-label="${i}" style="font-size:26px;width:48px;height:48px;border-radius:14px;border:1px solid ${i === r.icon ? 'var(--accent)' : 'var(--line)'};background:var(--raise)">${i}</button>`).join('')}</div></div>`; return }
    if (a === 'rename' && r.boss === myCode()) { const n = A.cleanName(prompt('New room name', r.name) || ''); if (!n || n === r.name) return; const pr = A.nameProblem(n); if (pr) return NX.note(pr, true); return change(r, x => { x.name = n; say(x, 'name', n) }) }
    if (a === 'size' && r.boss === myCode()) { const n = +b.dataset.n; if (n < r.members.length) return; return change(r, x => { x.size = n; say(x, 'size', n) }) }
    if (a === 'boss' && r.boss === myCode()) { const m = r.members.find(x => x.c === b.dataset.c); if (!m || !confirm(`Make ${m.n} the Boss? Only the Boss can rename the room and share its code.`)) return; return change(r, x => { x.boss = m.c; say(x, 'boss', m.n) }) }
    if (a === 'copycode' && r.boss === myCode()) return A.copy(r.code, 'Room code copied.');
    if (a === 'sharecode' && r.boss === myCode()) { const text = `Join my room "${r.name}" on Nexellant: open My Rooms and enter the code ${r.code}.`; if (navigator.share) { try { await navigator.share({ title: r.name, text, url: ROOT + '#/rooms' }) } catch (_) {} return } return A.copy(text, 'Copied — send it to a friend.') }
    if (a === 'newcode' && r.boss === myCode()) { if (!confirm('Make a new room code? The old one stops working.')) return; const L = live.get(r.id); if (L) { L.ch.close(); L.jch.close(); live.delete(r.id) }
      const old = r.v; change(r, x => { x.code = newCode(); say(x, 'code') }); const L0 = live.get(r.id); connect(get(r.id)); const L2 = live.get(r.id); if (L2) L2.ch.ready.then(() => L2.ch.send('state', { room: get(r.id) })); return }
    if (a === 'invite') { const t = rand(12); change(r, x => { x.tk.push({ t, at: Date.now() }) }); return A.invite(b.dataset.c, { game: 'Nexellant', room: '', name: r.name, url: ROOT + '#/room/join/' + r.id + '.' + t }) }
    if (a === 'call') return joinCall(r.id);
    if (a === 'leavecall') return leaveCall();
    if (a === 'leave') { if (!confirm(`Leave ${r.name}?${r.boss === myCode() && r.members.length > 1 ? ' Someone else becomes the Boss.' : ''}`)) return;
      if (call && call.id === r.id) leaveCall();
      const rest = r.members.filter(m => m.c !== myCode()); if (rest.length) change(r, x => { x.members = rest; if (x.boss === myCode()) x.boss = rest.slice().sort((p, q) => p.j - q.j)[0].c; say(x, 'leave') });
      if (sessionStorage.getItem('nx-room') === r.id) sessionStorage.removeItem('nx-room'); setTimeout(() => drop(r.id), 600); NX.note(`You left ${r.name}.`); return NX.go('rooms') } });
  el.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.dataset.renter) { e.preventDefault(); const b = el.querySelector(`[data-r="${e.target.dataset.renter}"]`); if (b) b.click() } });
  // hold to talk: mouse, touch or the space bar while the button has focus
  el.addEventListener('pointerdown', e => { const b = e.target.closest('[data-talk]'); if (!b || b.disabled) return; e.preventDefault(); try { b.setPointerCapture(e.pointerId) } catch (_) {} talkStart(b.dataset.talk, b) });
  for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) el.addEventListener(ev, e => { if (e.target.closest && e.target.closest('[data-talk]')) talkStop() });
  el.addEventListener('keydown', e => { const b = e.target.closest && e.target.closest('[data-talk]'); if (b && e.key === ' ' && !e.repeat) { e.preventDefault(); talkStart(b.dataset.talk, b) } });
  el.addEventListener('keyup', e => { if (e.target.closest && e.target.closest('[data-talk]') && e.key === ' ') talkStop() }) }
const rmsg = (t, ok) => { const m = host && host.el.querySelector('[data-rmsg]'); if (m) { m.textContent = t; m.style.color = ok ? 'var(--muted)' : 'var(--danger)' } else NX.note(t, true) };
async function joinFromInvite(el, s) { const [id, t] = s.split('.'); history.replaceState(null, '', '#/rooms'); host = { el, name: 'rooms', arg: '' };
  if (get(id)) return NX.go('room/' + id);
  el.innerHTML = '<div class="empty">Joining the room…</div>';
  if (!/^r[0-9a-z]{10}$/.test(id || '') || !/^[0-9a-z]{12}$/.test(t || '')) { draw(); return rmsg('That invite link isn\'t complete.') }
  const out = await knock('nx-room-' + id, { t }); if (out.room) return NX.go('room/' + out.room.id); draw(); rmsg(WHY[out.why] || WHY.nobody) }

/* ---------- inside a game: the room comes along (walkie-talkie and call), in a small bar ---------- */
let bar = null, barOpen = false;
function paintBar() { if (!GAME) return; const r = active && get(active);
  if (!r) { if (bar) { bar.remove(); bar = null } return }
  if (!bar) { bar = document.createElement('div'); bar.className = 'nx-rbar'; document.body.appendChild(bar); css();
    bar.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const a = b.dataset.b;
      if (a === 'tog') { barOpen = !barOpen; paintBar() } else if (a === 'call') call ? leaveCall() : joinCall(active);
      else if (a === 'room') location.href = ROOT + '#/room/' + active; else if (a === 'off') { sessionStorage.removeItem('nx-room'); active = ''; if (call) leaveCall(); paintBar() } });
    bar.addEventListener('pointerdown', e => { const b = e.target.closest('[data-talk]'); if (!b) return; e.preventDefault(); try { b.setPointerCapture(e.pointerId) } catch (_) {} talkStart(active, b) });
    for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) bar.addEventListener(ev, e => { if (e.target.closest && e.target.closest('[data-talk]')) talkStop() }) }
  if (rec && bar.contains(rec.btn)) return;
  const on = onlineCodes(r.id).filter(c => c !== myCode()).length, inCall = call && call.id === r.id;
  bar.innerHTML = `<button class="nx-rb" data-b="tog" aria-expanded="${barOpen}" aria-label="Room ${esc(r.name)}" title="${esc(r.name)}">${esc(r.icon)}${on ? `<i>${on}</i>` : ''}</button>
    ${barOpen ? `<div class="nx-rp"><b>${esc(r.name)}</b><small>${on} online${inCall ? ' · in the call' : ''}</small>
      <button class="nx-rt" data-talk="1">🎙️ <span>Hold to talk</span></button>
      <div style="display:flex;gap:6px"><button data-b="call">${inCall ? '✕ Leave call' : '📞 Call'}</button><button data-b="room">Room</button><button data-b="off" title="Stop playing with this room">Hide</button></div></div>` : ''}` }
function css() { if (document.getElementById('nxRoomCss')) return; const s = document.createElement('style'); s.id = 'nxRoomCss'; s.textContent = `
.nx-rbar{position:fixed;left:max(10px,env(safe-area-inset-left));bottom:max(14px,env(safe-area-inset-bottom));align-items:flex-end!important;z-index:2147482900;display:flex;align-items:center;gap:8px;font:600 14px/1.3 Inter,system-ui,sans-serif;color:#f4f7ff}
.nx-rb{position:relative;width:46px;height:46px;border-radius:16px;border:1px solid #ffffff2e;background:#0b1530e6;backdrop-filter:blur(8px);font-size:24px;box-shadow:0 8px 24px #0007;cursor:pointer}
.nx-rb i{position:absolute;right:-5px;top:-5px;min-width:18px;height:18px;border-radius:9px;background:#4fe0a0;color:#04220f;font:800 11px/18px Inter,system-ui,sans-serif;font-style:normal}
.nx-rp{display:flex;flex-direction:column;gap:8px;padding:12px;border-radius:16px;background:#0b1530f2;border:1px solid #ffffff2e;box-shadow:0 14px 40px #0009;min-width:200px}
.nx-rp small{color:#9fb1d8;margin-top:-6px}.nx-rp button{font:inherit;font-weight:700;color:#f4f7ff;background:#ffffff14;border:1px solid #ffffff26;border-radius:11px;padding:7px 10px;cursor:pointer}
.nx-rp .nx-rt{min-height:48px;background:#f4f7ff;color:#071028;border:0;touch-action:none;user-select:none;-webkit-user-select:none}.nx-rp .nx-rt.on,.talk.on{background:#4fe0a0!important;color:#04220f!important}`; document.head.appendChild(s) }

export function boot() { connectAll(); paintBar() }
addEventListener('online', () => { connectAll(); changed() }); addEventListener('offline', () => { for (const L of live.values()) { L.ch.close(); L.jch.close() } live.clear(); changed() });
