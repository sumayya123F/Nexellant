// The profile page: one continuous page, your own (#/profile) or someone else's (#/profile/<id>).
// At the top the picture, name and bio; then the gaming identity (games, statistics, achievements), rooms, comments on
// games, and comments and reactions from friends. What each person sees is decided by the profile database
// (docs/supabase/profiles.sql): followers see gaming information only, friends (people who follow each other) also
// see comments and reactions. Your own page also has who can comment, your friend code, account and voice.
import { api as A } from './social.js';
import * as DB from './db.js';
import { summary, clean, LIST, BY_ID, GAMES } from './achieve.js';
const esc = A.esc, NX = window.NX, ROOT = A.ROOT;
const EMOJI = ['❤️', '😂', '😮', '👍', '🔥', '🎉'];
const IMG_KEY = () => NX.pkey + ':avatar';   // your uploaded picture, kept on this device too

/* ---------- state ---------- */
let host = null;           // {el, redraw}
let data = { own: null, other: {} };   // nx_view answers: own, and others by id
let state = { own: 'idle', other: {} }; // idle | loading | ok | off | error
// a "sauce?" question about the profile picture (the same plain words api/sauce.js listens for): people can answer it
const ASKS = /\b(sauce|source|src)\b|\b(where|who).{0,40}\b(pfp|avatar|pic|picture|photo|image|drawing|art)\b/i;
let answering = '';   // the question you're writing an answer to
let picking = false, editing = false, allAch = false, avatarOn = null, busy = '', camStream = null; let avatarMode = 'claude';

const PERSON = '<svg viewBox="0 0 24 24" style="width:58%;height:58%;fill:none;stroke:currentColor;stroke-width:1.7"><circle cx="12" cy="8.5" r="3.7"/><path d="M4.5 20c1.2-3.8 4-5.6 7.5-5.6s6.3 1.8 7.5 5.6"/></svg>';
// a picture: {k:'img', img} or {k:'nx', id: 'icon:person' | 'pic:cat' | 'game:GRIDLOCK'}
export function avatar(av, size) { const s = size || 42, box = `width:${s}px;height:${s}px;font-size:${Math.round(s * .55)}px`;
  if (av && av.k === 'img' && av.img) return `<span class="pf-av" style="${box}"><img src="${esc(av.img)}" alt=""></span>`;
  const [k, v] = String((av && av.id) || 'icon:person').split(':');
  if (k === 'pic' && A.PICS[v]) return `<span class="pf-av" style="${box}">${A.PICS[v]}</span>`;
  if (k === 'game' && GAMES[v]) return `<span class="pf-av" style="${box}"><img src="${ROOT + GAMES[v].icon}" alt=""></span>`;
  return `<span class="pf-av" style="${box};color:var(--accent)">${PERSON}</span>` }
const myAvatar = p => p.avatar && p.avatar.k === 'img' ? { k: 'img', img: localStorage.getItem(IMG_KEY()) || (data.own && data.own.avatar && data.own.avatar.img) || '' } : p.avatar || { k: 'nx', id: DB.defaultAvatar() };

function css() { if (document.getElementById('pfCss')) return; const s = document.createElement('style'); s.id = 'pfCss'; s.textContent = `
.pf-av{border-radius:50%;display:inline-grid;place-items:center;background:var(--raise);border:1px solid var(--line);flex:none;overflow:hidden;line-height:1}
.pf-av img{width:100%;height:100%;object-fit:cover;display:block}
.pf-hero{display:flex;gap:18px;align-items:center;flex-wrap:wrap}.pf-hero h1{margin:0;font-size:clamp(24px,5vw,34px);overflow-wrap:anywhere}
.pf-bio{margin:6px 0 0;max-width:560px;white-space:pre-wrap;overflow-wrap:anywhere}.pf-sec{margin-top:18px}
.pf-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(52px,1fr));gap:8px;margin-top:10px}
.pf-grid button{aspect-ratio:1;border:2px solid var(--line);background:var(--raise);border-radius:14px;display:grid;place-items:center;padding:4px;font-size:26px;cursor:pointer}
.pf-grid button[aria-pressed=true]{border-color:var(--accent)}.pf-grid img{width:100%;height:100%;object-fit:contain;border-radius:10px}
.pf-games{display:flex;gap:10px;flex-wrap:wrap}.pf-game{display:flex;gap:8px;align-items:center;padding:6px 12px 6px 6px;border-radius:14px;background:var(--raise);border:1px solid var(--line);font-weight:700;font-size:14px}
.pf-game img{width:30px;height:30px;border-radius:8px}.pf-game small{color:var(--muted);font-weight:600}
.pf-stats{display:grid;grid-template-columns:repeat(auto-fill,minmax(130px,1fr));gap:8px;margin-top:12px}.pf-stats div{padding:10px 12px;border-radius:14px;background:var(--raise);border:1px solid var(--line)}
.pf-stats b{display:block;font-size:20px}.pf-stats small{color:var(--muted)}
.pf-ach{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:8px;margin-top:10px}
.pf-a{display:flex;gap:10px;align-items:center;padding:10px;border-radius:14px;border:1px solid var(--line);background:var(--raise)}
.pf-a i{font-style:normal;font-size:22px;width:36px;height:36px;border-radius:50%;display:grid;place-items:center;background:color-mix(in srgb,var(--accent) 22%,transparent);flex:none}
.pf-a b{display:block;font-size:14px;line-height:1.2}.pf-a small{color:var(--muted);font-size:12px;line-height:1.25;display:block}.pf-a.off{opacity:.5}.pf-a.off i{background:var(--raise);filter:grayscale(1)}
.pf-c{padding:12px 0;border-top:1px solid var(--line)}.pf-c:first-child{border-top:0}.pf-ch{display:flex;gap:10px;align-items:flex-start}
.pf-cb{flex:1;min-width:0}.pf-cb p{margin:2px 0 0;overflow-wrap:anywhere;white-space:pre-wrap}.pf-cb .who{font-weight:750;font-size:14px;border:0;background:none;padding:0;color:inherit;cursor:pointer}
.pf-cb .who.helper{color:var(--accent);cursor:default}.pf-cb time{color:var(--muted);font-size:12px;margin-left:6px}
.pf-reply.pf-ask{background:none;border:0;padding:0}.pf-reply{margin:8px 0 0 50px;padding:10px 12px;border-radius:14px;background:var(--raise);border:1px solid var(--line)}
.pf-rx{display:flex;gap:6px;flex-wrap:wrap;margin-top:6px}.pf-rx button{border:1px solid var(--line);background:var(--raise);border-radius:999px;padding:3px 9px;font-size:14px;min-height:30px;cursor:pointer}
.pf-rx button[aria-pressed=true]{border-color:var(--accent);background:color-mix(in srgb,var(--accent) 18%,transparent)}.pf-rx button:disabled{cursor:default;opacity:.75}
.pf-x{border:0;background:none;color:var(--muted);font-size:13px;padding:2px 6px;cursor:pointer;margin-left:auto;flex:none}
.pf-room{display:flex;gap:12px;align-items:center;padding:10px 0;border-top:1px solid var(--line)}.pf-room:first-child{border-top:0}.pf-room .ic{font-size:26px;width:40px;text-align:center}
.pf-room .t{flex:1;min-width:0}.pf-room small{color:var(--muted)}
.pf-sw{display:flex;align-items:center;gap:10px;padding:10px 0;border-top:1px solid var(--line)}.pf-sw .t{flex:1;min-width:0}.pf-sw .t b{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.pf-tog{position:relative;width:46px;height:28px;border-radius:14px;border:1px solid var(--line);background:var(--raise);cursor:pointer;flex:none}
.pf-tog::after{content:'';position:absolute;top:3px;left:3px;width:20px;height:20px;border-radius:50%;background:var(--muted);transition:left .2s}
.pf-tog[aria-checked=true]{background:var(--good)}.pf-tog[aria-checked=true]::after{left:21px;background:#fff}
.pf-count{font-size:12px;color:var(--muted);text-align:right}.pf-note{font-size:14px;color:var(--muted);margin:6px 0 0}
.pf-cam{position:fixed;inset:0;z-index:2147483100;background:#05060ccc;display:grid;place-items:center;padding:16px}
.pf-cam div{background:var(--panel);border:1px solid var(--line);border-radius:22px;padding:16px;width:min(420px,100%);text-align:center}
.pf-cam video{width:100%;aspect-ratio:1;object-fit:cover;border-radius:16px;background:#000;transform:scaleX(-1)}
@media(max-width:560px){.pf-hero{flex-direction:column;align-items:flex-start}.pf-reply{margin-left:20px}}`; document.head.appendChild(s) }

/* ---------- loading ---------- */
function load(id) { const own = !id;
  if (own ? state.own === 'loading' : state.other[id] === 'loading') return;
  own ? state.own = 'loading' : state.other[id] = 'loading';
  // a new profile is put in the database first
  (A.prof && A.prof.pid ? Promise.resolve() : DB.sync()).then(() => DB.call('nx_view', { p_target: id || '' })).then(v => { keep(id, v); if (own) { data.own = v; state.own = 'ok'; seen(v) } else { data.other[id] = v; state.other[id] = 'ok' } },
    e => { const c = e.code === 'offline' || !navigator.onLine ? kept(id) : null;   // offline: the copy from your last visit
      if (c) { c.cached = true; if (own) { data.own = c; state.own = 'ok' } else { data.other[id] = c; state.other[id] = 'ok' } return }
      const s = e.code === 'off' ? 'off' : e.code === 'missing' ? 'missing' : 'error'; own ? state.own = s : state.other[id] = s; if (!own) data.other[id] = { err: e.message } })
    .finally(() => redraw()) }
// a copy of each profile page you open, so it still shows with no internet (the last 12 pages)
const VKEY = () => (NX.pkey || 'nexellant-profile') + ':views';
function kept(id) { try { const all = JSON.parse(localStorage.getItem(VKEY()) || '{}'), v = all[id || 'me']; return v ? JSON.parse(JSON.stringify(v.v)) : null } catch (_) { return null } }
function keep(id, v) { try { const all = JSON.parse(localStorage.getItem(VKEY()) || '{}'), c = JSON.parse(JSON.stringify(v));
    if (c.avatar && c.avatar.img && !id) c.avatar.img = '';   // your own picture is kept separately
    all[id || 'me'] = { at: Date.now(), v: c }; const ks = Object.keys(all).sort((a, b) => all[b].at - all[a].at); for (const k of ks.slice(12)) delete all[k];
    localStorage.setItem(VKEY(), JSON.stringify(all)) } catch (_) {} }
// something you wrote offline was sent: show the real thing, and ask Helper about pictures ("sauce?") as usual
addEventListener('nx-sent', e => { const { item, result } = e.detail || {}; if (!item || !/^nx_(comment|react)$/.test(item.fn)) return;
  const owner = item.show && item.show.owner || ''; if (item.fn === 'nx_comment' && result && result.id && !(item.args && item.args.p_reply_to)) sauce(result.id, owner); refresh(owner) });
addEventListener('nx-outbox', () => redraw());
function sauce(id, owner) { const m = A.prof; if (!m) return; fetch(ROOT + 'api/sauce', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ code: m.code, key: m.key, id }) })
  .then(x => x.ok ? x.json() : null).then(j => { if (j && j.answered) refresh(owner) }, () => {}) }
function seen(v) { if (v && v.unread) { DB.call('nx_seen').catch(() => {}); NX.profileUnread && NX.profileUnread(0) } }
const redraw = () => { if (host && document.body.contains(host.el)) host.redraw() };
// after a change: ask again (keeps the page as it is meanwhile)
function refresh(id) { if (id) state.other[id] = 'idle'; else state.own = 'idle'; load(id) }
// opening a profile page (not just drawing it again): show what's known at once, and ask the database again
export function enter(id) { if (id) { if (state.other[id] !== 'loading') state.other[id] = 'idle' } else if (state.own !== 'loading') state.own = 'idle' }
export function reset() { data = { own: null, other: {} }; state = { own: 'idle', other: {} } }

/* ---------- the page ---------- */
// own: html(null, extra) — extra is the account, voice and help cards from nx/views.js
export function html(el, redrawFn, id, extra) { css(); host = { el, redraw: redrawFn }; const p = A.prof;
  if (!p) return '';
  if (id && id === p.pid) id = '';
  if (avatarOn === null) { avatarOn = false; fetch(ROOT + 'api/avatar', { cache: 'no-store' }).then(r => r.ok ? r.json() : null).then(j => { avatarOn = !!(j && j.ok); avatarMode = j && j.mode || 'claude'; if (picking) { if (avatarOn && avatarMode === 'device') loadChecker(); redraw() } }, () => {}) }   // it only shows in the picture chooser: no redraw (and no lost click) otherwise
  if (id) { if (!state.other[id] || state.other[id] === 'idle') load(id); return visitor(id) }
  if (state.own === 'idle') load();
  return mine(p, extra) }

function mine(p, extra) { const v = data.own, st = state.own, g = summary(), av = myAvatar(p);
  const rooms = (p.rooms || []).length;
  return `<div class="card"><div class="pf-hero">${avatar(av, 96)}<div style="flex:1;min-width:220px">
      ${editing ? `<label class="muted" for="pfName" style="font-size:13px">Username</label><input class="f" id="pfName" maxlength="20" value="${esc(p.name)}" data-enter="pfsave">
        <label class="muted" for="pfBio" style="font-size:13px;display:block;margin-top:8px">Bio</label><textarea class="f" id="pfBio" maxlength="150" rows="2" placeholder="A few words about you and the games you like">${esc(p.bio || '')}</textarea>
        <div class="pf-count"><span data-count="pfBio">${(p.bio || '').length}</span>/150</div><div><button class="btn s p" data-pf="save">Save</button><button class="btn s g" data-pf="cancel">Cancel</button></div>`
      : `<h1>${esc(p.name)}</h1>${p.bio ? `<p class="pf-bio">${esc(p.bio)}</p>` : '<p class="pf-bio muted">No bio yet.</p>'}
        <div style="margin-top:6px"><button class="btn s" data-pf="edit">Edit name and bio</button><button class="btn s" data-pf="pick" aria-expanded="${picking}">Change picture</button></div>`}
    </div></div>
    ${statsRow([[p.follows.length, 'Following', 'friends'], [(p.followers || []).length, 'Followers', 'friends'], [rooms, rooms === 1 ? 'Room' : 'Rooms', 'rooms'], [g.ach.length, 'Achievements']])}
    ${picking ? picker(p) : ''}<p data-pfmsg role="status" class="pf-note" style="min-height:0">${esc(busy)}</p></div>
  <div class="cols pf-sec">${gamesCard(g, true)}${achCard(g)}</div>
  <div class="cols pf-sec">${roomsCard(v ? v.rooms : (p.rooms || []).map(r => ({ id: r.id, name: r.name, icon: r.icon, n: (r.members || []).length, open: true })), true)}${gameCommentsCard(v, st, true)}</div>
  <div class="cols pf-sec">${commentsCard(v, st, '', true)}${whoCard(v, st)}</div>
  <div class="cols pf-sec">${extra || ''}</div>` }

function visitor(id) { const v = data.other[id], st = state.other[id];
  const back = `<button class="btn s g back" data-back>← Back</button>`;
  if (!v || st === 'loading' && !v.name) return `${back}<div class="empty">Loading the profile…</div>`;
  if (v.err) return `${back}<div class="card empty">${st === 'missing' ? 'This profile isn\'t there any more.' : esc(v.err)}</div>`;
  const rel = v.rel, g = clean(v.game);
  const relTxt = rel === 'friend' ? '🤝 Friends: you follow each other' : rel === 'follower' ? 'You follow them' : 'You don\'t follow them';
  const hero = `<div class="card"><div class="pf-hero">${avatar(v.avatar, 96)}<div style="flex:1;min-width:220px"><h1>${esc(v.name)}</h1>
    ${v.bio ? `<p class="pf-bio">${esc(v.bio)}</p>` : ''}<div style="margin-top:8px"><span class="pill">${relTxt}</span></div></div></div></div>`;
  if (rel === 'none') return `${back}${hero}<div class="card pf-sec empty">${esc(v.name)} shares their games, achievements and rooms with the people who follow them. To follow someone, ask them for their friend code.</div>`;
  return `${back}${hero}<div class="cols pf-sec">${gamesCard(g, false)}${achCard(g)}</div>
    <div class="cols pf-sec">${roomsCard(v.rooms, false)}${gameCommentsCard(v, st, false)}</div>
    <div class="cols pf-sec">${rel === 'friend' ? commentsCard(v, st, id, false) : `<div class="card"><h3>Comments</h3><p class="muted" style="margin:0">Only friends see and write comments here. You become friends when you both follow each other.</p></div>`}</div>` }

const statsRow = items => `<div style="display:flex;gap:22px;flex-wrap:wrap;margin-top:14px">${items.map(([n, t, go]) => `<${go ? `button data-go="${go}" style="border:0;background:none;padding:0;text-align:left;color:inherit;cursor:pointer"` : 'div'}><b style="font-size:20px;display:block">${n}</b><small class="muted">${t}</small></${go ? 'button' : 'div'}>`).join('')}</div>`;

function picker(p) { const cur = p.avatar && p.avatar.k === 'nx' ? p.avatar.id : p.avatar ? '' : DB.defaultAvatar();
  const ids = ['icon:person', ...Object.keys(A.PICS).filter(k => k !== 'person').map(k => 'pic:' + k), ...Object.keys(GAMES).map(g => 'game:' + g)];
  return `<div class="pf-sec" style="border-top:1px solid var(--line);padding-top:14px"><h3 style="margin:0">Choose your picture</h3>
    <p class="muted" style="margin:4px 0 0;font-size:14px">Everyone who can see your profile sees it.</p>
    <div class="pf-grid" role="group" aria-label="Nexellant pictures">${ids.map(id => `<button data-pfav="${esc(id)}" aria-pressed="${cur === id}" title="${esc(label(id))}" aria-label="${esc(label(id))}">${avatar({ k: 'nx', id }, 40).replace('class="pf-av"', 'class="pf-av" style="border:0;background:none"')}</button>`).join('')}</div>
    <h3 style="margin:16px 0 4px">Or your own picture</h3>
    ${avatarOn ? `<p class="muted" style="margin:0 0 8px;font-size:14px">${avatarMode === 'device' ? 'Upload a picture or take a photo. Your device checks it first: rude or naked pictures can\'t be used. <b>Never use a picture that shows your address, phone number, school or full name.</b>' : 'Upload a picture or take a photo. Nexellant checks it first: pictures that aren\'t right for the website, or that show personal details like an address or phone number, can\'t be used.'}</p>
      <input class="f" id="pfSrc" maxlength="120" placeholder="Where's the picture from? (optional, e.g. the artist)"><input type="file" id="pfFile" accept="image/*" hidden>
      <div><button class="btn s" data-pf="upload">📁 Upload a picture</button><button class="btn s" data-pf="camera">📷 Take a photo</button></div>`
      : '<p class="muted" style="margin:0;font-size:14px">Uploading pictures and taking photos come on as soon as Nexellant\'s picture check is switched on. Choose one of Nexellant\'s pictures for now.</p>'}</div>` }
const label = id => { const [k, v] = id.split(':'); return k === 'pic' ? `The ${v}` : k === 'game' ? `${v} icon` : 'Standard picture' };

function gamesCard(g, own) {
  const games = g.games.map(x => `<span class="pf-game">${GAMES[x.g] ? `<img src="${ROOT + GAMES[x.g].icon}" alt="">` : '🎮'}<span>${esc(x.g)}${x.n > 1 ? ` <small>· played ${x.n} times</small>` : ''}</span></span>`).join('');
  return `<div class="card"><h3>Games</h3>${games ? `<div class="pf-games">${games}</div>` : `<p class="muted" style="margin:0">${own ? 'Play a game and it appears here.' : 'No games yet.'}</p>`}
    ${g.stats.length ? `<div class="pf-stats">${g.stats.map(s => `<div><b>${esc(s[1])}</b><small>${esc(s[0])}</small></div>`).join('')}</div>` : ''}</div>` }
const ACH_ICON = { Nexellant: '⭐', GRIDLOCK: '🌀', VYRO: '🌊', 'Mind Vault': '🔐', PetalPop: '🌸' };
function achCard(g) { const got = new Set(g.ach);
  // the earned ones first, then a few to aim for; all of them with "Show all"
  const todo = LIST.filter(a => !got.has(a[0])), list = [...LIST.filter(a => got.has(a[0])), ...(allAch ? todo : todo.slice(0, 4))];
  return `<div class="card"><h3>Achievements <small class="muted">${got.size} of ${LIST.length}</small></h3><div class="pf-ach">${list.map(([id, game, t, d]) =>
    `<div class="pf-a${got.has(id) ? '' : ' off'}" title="${esc(d)}"><i aria-hidden="true">${ACH_ICON[game] || '⭐'}</i><div><b>${esc(t)}</b><small>${esc(d)}${got.has(id) ? '' : ' · not yet'}</small></div></div>`).join('')}</div>
    ${todo.length > 4 ? `<button class="btn s g" data-pf="allach" aria-expanded="${allAch}">${allAch ? 'Show fewer' : `Show all ${LIST.length}`}</button>` : ''}</div>` }

function roomsCard(rooms, own) { rooms = rooms || [];
  return `<div class="card"><h3>Rooms</h3>${rooms.length ? rooms.map(r => `<div class="pf-room"><span class="ic">${esc(r.icon || '🎮')}</span><div class="t"><b>${esc(r.name)}</b><br><small>${r.n || 0} member${r.n === 1 ? '' : 's'}${r.open ? '' : ' · 🔒 you aren\'t invited'}</small></div>
      ${r.open ? `<button class="btn s" data-pfroom="${esc(r.id)}">Open</button>` : `<button class="btn s g" data-pflock aria-label="Locked: you aren't invited to ${esc(r.name)}">🔒</button>`}</div>`).join('')
    : `<p class="muted" style="margin:0">${own ? 'No rooms yet.' : 'No rooms.'}</p>`}${own ? '<div><button class="btn s" data-go="rooms">My Rooms</button></div>' : ''}</div>` }

function gameCommentsCard(v, st, own) { const list = v && v.gameComments;
  const body = list ? (list.length ? list.map(c => `<div class="pf-c"><div class="pf-ch"><div class="pf-cb"><button class="who" data-go="game/${esc(c.game)}">${esc(c.game)}</button><time>${when(c.at)}</time><p>${esc(c.body)}</p></div></div></div>`).join('')
      : `<p class="muted" style="margin:0">${own ? 'Comments you write on game pages appear here, for the people who follow you.' : 'None yet.'}</p>`)
    : offNote(st);
  return `<div class="card"><h3>Comments on games</h3>${body}</div>` }

function commentsCard(v, st, id, own) {
  if (!v || !v.comments) return `<div class="card"><h3>Comments</h3>${offNote(st)}</div>`;
  const top = v.comments.filter(c => !c.replyTo), replies = v.comments.filter(c => c.replyTo), can = !!v.canReact;
  const waiting = DB.outbox().filter(x => x.show && x.show.kind === 'comment' && x.show.owner === (id || ''));
  const item = c => { const rs = replies.filter(r => r.replyTo === c.id), asks = !c.helper && !c.mine && v.canComment && ASKS.test(c.body);   // not under your own question
    const waitAns = waiting.filter(x => x.show.replyTo === c.id).map(x => `<div class="pf-reply"><div class="pf-ch"><div class="pf-cb"><span class="who">${esc(A.prof.name)}</span><time>⏳ Waiting to send</time><p>${esc(x.show.body)}</p></div></div></div>`).join('');
    const ans = !asks ? '' : answering === c.id
      ? `<div class="pf-reply"><textarea class="f" id="pfAns" maxlength="200" rows="2" placeholder="${own ? 'Say where your picture comes from' : 'Say where the picture comes from'}"></textarea>
        <div style="display:flex;align-items:center;gap:8px"><button class="btn s p" data-pf="ansPost" data-pfq="${esc(c.id)}" data-pfo="${esc(id)}">Answer</button><button class="btn s g" data-pf="ansCancel">Cancel</button><span class="pf-count" style="margin-left:auto"><span data-count="pfAns">0</span>/200</span></div></div>`
      : `<div class="pf-reply pf-ask"><button class="btn s g" data-pf="answer" data-pfq="${esc(c.id)}">💬 ${own ? 'Answer this' : 'I know! Answer'}</button></div>`;
    return `<div class="pf-c"><div class="pf-ch">${c.helper ? avatar({ k: 'nx', id: 'icon:person' }, 40) : avatar(c.by.avatar, 40)}<div class="pf-cb">
      ${c.by.pid && !c.helper ? `<button class="who" data-go="profile/${esc(c.by.pid)}">${esc(c.by.name)}</button>` : `<span class="who">${esc(c.by.name)}</span>`}<time>${when(c.at)}</time><p>${esc(c.body)}</p>
      ${reacts(c.reactions, c.myReactions, can, id, c.id)}</div>${c.mine || own ? `<button class="pf-x" data-pfdel="${esc(c.id)}" data-pfo="${esc(id)}" aria-label="Delete this comment">Delete</button>` : ''}</div>
      ${rs.map(r => `<div class="pf-reply"><div class="pf-ch"><div class="pf-cb"><span class="who ${r.helper ? 'helper' : ''}">${r.helper ? '✨ Nexellant Helper' : esc(r.by.name)}</span><time>${when(r.at)}</time><p>${r.helper ? helperText(r.body) : esc(r.body)}</p></div>
        ${r.mine || own ? `<button class="pf-x" data-pfdel="${esc(r.id)}" data-pfo="${esc(id)}" aria-label="Delete this answer">Delete</button>` : ''}</div></div>`).join('')}${waitAns}${ans}</div>` };
  const wait = waiting.filter(x => !x.show.replyTo).reverse().map(x => `<div class="pf-c"><div class="pf-ch">${avatar(myAvatar(A.prof), 40)}<div class="pf-cb">
      <span class="who">${esc(A.prof.name)}</span><time>⏳ Waiting to send</time><p>${esc(x.show.body)}</p></div></div></div>`).join('');
  return `<div class="card"><h3>Comments</h3>${v.cached ? '<p class="pf-note" style="font-size:13px;margin:0 0 8px">📴 You\'re offline: this is what you saw last time. What you write now is sent when you\'re back online.</p>' : ''}
    <div style="margin:0 0 10px">${reacts(v.reactions, v.myReactions, can, id, 'p', own ? 'Reactions to your profile' : 'React to this profile')}</div>
    ${v.canComment ? `<textarea class="f" id="pfCm" maxlength="200" rows="2" placeholder="${own ? 'Write a note on your profile' : 'Write a comment'}"></textarea>
      <div style="display:flex;align-items:center;gap:8px"><button class="btn s p" data-pf="comment" data-pfo="${esc(id)}">Post</button><span class="pf-count" style="margin-left:auto"><span data-count="pfCm">0</span>/200</span></div>
      <p class="pf-note" style="font-size:13px">Friends see comments. ${own ? 'When a friend asks "sauce?" about your picture, you can answer them.' : 'Ask "sauce?" to find out where the picture comes from: the owner or a friend can answer.'}</p>`
      : `<p class="muted" style="margin:0">${own ? '' : 'The owner of this profile has turned off your comments.'}</p>`}
    <div style="margin-top:8px">${wait}${top.length ? top.slice().reverse().map(item).join('') : wait ? '' : '<p class="muted" style="margin:0">No comments yet.</p>'}</div></div>` }
function reacts(counts, mine, can, owner, target, label) { counts = counts || {}; mine = mine || [];
  const show = can ? EMOJI : EMOJI.filter(e => counts[e]); if (!show.length) return '';
  return `<div class="pf-rx" role="group" aria-label="${esc(label || 'Reactions')}">${show.map(e => `<button data-pfrx="${e}" data-pft="${esc(target)}" data-pfo="${esc(owner)}" aria-pressed="${mine.includes(e)}" ${can ? '' : 'disabled'}>${e}${counts[e] ? ' ' + counts[e] : ''}</button>`).join('')}</div>` }
// the Helper's answers: [Open GRIDLOCK](#/game/GRIDLOCK) becomes a button, a source address a link
function helperText(t) { return esc(t).replace(/\[([^\]]{1,40})\]\(#\/(game\/[A-Za-z ]{2,30})\)/g, (m, a, g) => `<br><button class="btn s" data-go="${g}">${a}</button>`)
  .replace(/https:\/\/[^\s<>"']+/g, u => `<a href="${u}" target="_blank" rel="noopener noreferrer nofollow ugc">${u}</a>`) }

function whoCard(v, st) {
  if (!v || !v.friends) return `<div class="card"><h3>Who can comment</h3>${offNote(st)}</div>`;
  const fr = v.friends.map(f => `<div class="pf-sw">${avatar(f.avatar, 36)}<div class="t"><b><button class="who" style="border:0;background:none;padding:0;color:inherit;font:inherit;cursor:pointer" data-go="profile/${esc(f.pid)}">${esc(f.name)}</button></b><small class="muted">${f.blocked ? 'Blocked: can\'t comment or react' : 'Can comment on my profile'}</small></div>
    ${f.blocked ? '' : `<button class="pf-tog" role="switch" aria-checked="${!f.muted}" aria-label="${esc(f.name)} can comment on my profile" data-pfmod="${f.muted ? 'unmute' : 'mute'}" data-pid="${esc(f.pid)}"></button>`}
    <button class="btn s g" data-pfmod="${f.blocked ? 'unblock' : 'block'}" data-pid="${esc(f.pid)}">${f.blocked ? 'Unblock' : 'Block'}</button></div>`).join('');
  const bl = (v.blockedPeople || []).filter(b => !v.friends.some(f => f.pid === b.pid)).map(b => `<div class="pf-sw">${avatar(b.avatar, 36)}<div class="t"><b>${esc(b.name)}</b><small class="muted">Blocked</small></div><button class="btn s g" data-pfmod="unblock" data-pid="${esc(b.pid)}">Unblock</button></div>`).join('');
  return `<div class="card"><h3>Who can comment</h3><p class="muted" style="margin:0 0 6px;font-size:14px">Friends (people who follow each other) can comment and react. People who only follow you see your games, never your comments, friend code or email.</p>
    ${fr || '<p class="muted" style="margin:0">No friends yet. When you and someone follow each other, they appear here.</p>'}${bl}</div>` }

function offNote(st) { return `<p class="muted" style="margin:0">${st === 'loading' || st === 'idle' ? 'Loading…' : st === 'off' ? 'Comments, reactions and rooms on profiles come on as soon as Nexellant\'s profile database is switched on.' : navigator.onLine ? 'Couldn\'t load this just now. <button class="btn s" data-pf="retry">Try again</button>' : 'You\'re offline. This comes back with the internet.'}</p>` }
function when(at) { const t = new Date(at), s = (Date.now() - t) / 1000; if (!isFinite(s)) return '';
  return s < 60 ? 'just now' : s < 3600 ? Math.floor(s / 60) + ' min ago' : s < 86400 ? Math.floor(s / 3600) + ' h ago' : t.toLocaleDateString() }

/* ---------- what the buttons do ---------- */
const say = (t, keep) => { busy = t || ''; const m = host && host.el.querySelector('[data-pfmsg]'); if (m) m.textContent = busy; if (!keep && t) setTimeout(() => { if (busy === t) { busy = ''; if (m) m.textContent = '' } }, 6000) };
export async function click(e) { const b = e.target.closest('button'); if (!b || !host || !host.el.contains(b)) return false; const p = A.prof; if (!p) return false;
  const d = b.dataset;
  if (d.pf === 'edit') { editing = true; picking = false; redraw(); setTimeout(() => { const i = host.el.querySelector('#pfName'); if (i) i.focus() }, 20); return true }
  if (d.pf === 'cancel') { editing = false; redraw(); return true }
  if (d.pf === 'save') return saveEdit();
  if (d.pf === 'allach') { allAch = !allAch; redraw(); return true }
  if (d.pf === 'pick') { picking = !picking; editing = false; redraw(); if (picking && avatarOn && avatarMode === 'device') loadChecker(); return true }   // get the free check ready while they choose
  if (d.pf === 'retry') { refresh(location.hash.split('/')[2] || ''); return true }
  if (d.pfav) { A.save({ ...A.prof, avatar: { k: 'nx', id: d.pfav } }); localStorage.removeItem(IMG_KEY()); picking = false; if (data.own) data.own.avatar = { k: 'nx', id: d.pfav }; redraw(); NX.note('Picture saved.'); return true }
  if (d.pf === 'upload') { const f = host.el.querySelector('#pfFile'); f.onchange = () => { const file = f.files && f.files[0]; f.value = ''; if (file) fromFile(file) }; f.click(); return true }
  if (d.pf === 'camera') { camera(); return true }
  if (d.pf === 'comment') return comment(d.pfo || '');
  if (d.pf === 'answer') { answering = d.pfq; redraw(); setTimeout(() => { const i = host.el.querySelector('#pfAns'); if (i) i.focus() }, 20); return true }
  if (d.pf === 'ansCancel') { answering = ''; redraw(); return true }
  if (d.pf === 'ansPost') return answer(d.pfo || '', d.pfq);
  if (d.pfdel) { if (!confirm('Delete this comment?')) return true; try { await DB.call('nx_comment_del', { p_id: d.pfdel }); refresh(d.pfo || '') } catch (er) { NX.note(er.message, true) } return true }
  if (d.pfrx) { const on = b.getAttribute('aria-pressed') !== 'true'; b.setAttribute('aria-pressed', on);
    try { const r = await DB.send('nx_react', { p_owner: d.pfo || p.pid, p_target: d.pft, p_emoji: d.pfrx, p_on: on }, { kind: 'react', owner: d.pfo || '', target: d.pft, emoji: d.pfrx, on });
      if (r.queued) NX.note('⏳ Saved. Your reaction will be sent when you\'re back online.'); else refresh(d.pfo || '') } catch (er) { NX.note(er.message, true); refresh(d.pfo || '') } return true }
  if (d.pfmod) { const what = d.pfmod; if (what === 'block' && !confirm('Block them? They won\'t be able to comment on or react to your profile.')) return true;
    try { await DB.call('nx_moderate', { p_pid: d.pid, p_what: what }); NX.note({ mute: 'They can\'t comment now.', unmute: 'They can comment again.', block: 'Blocked.', unblock: 'Unblocked.' }[what]); refresh('') } catch (er) { NX.note(er.message, true) } return true }
  if (d.pfroom) { const r = (p.rooms || []).find(x => x.id === d.pfroom); NX.go(r ? 'room/' + r.id : 'room/view/' + d.pfroom); return true }
  if ('pflock' in d) { NX.note('🔒 You aren\'t invited to this room.'); return true }
  return false }
export function input(e) { const t = e.target; if (!t || !t.id) return; const c = host && host.el.querySelector(`[data-count="${t.id}"]`); if (c) c.textContent = t.value.length }

function saveEdit() { const n = A.cleanName(host.el.querySelector('#pfName').value), pr = A.nameProblem(n); if (pr) { say(pr); return true }
  const bio = A.cleanBio(host.el.querySelector('#pfBio').value); if (/@[\p{L}\p{N}_]/u.test(bio)) { say('Tagging people isn\'t possible on Nexellant.'); return true }
  if (A.rude(bio)) { say('Please keep your bio friendly.'); return true }
  A.save({ ...A.prof, name: n, bio }); editing = false; redraw(); NX.note('Saved.'); return true }

// an answer to a "sauce?" question: a reply under it, by the profile's owner or a friend (the same rules as comments)
async function answer(owner, q) { const box = host.el.querySelector('#pfAns'), t = (box && box.value || '').trim(); if (!t) return true;
  if (/@[\p{L}\p{N}_]/u.test(t)) { NX.note('Tagging people isn\'t possible on Nexellant. Just write their name.', true); return true }
  if (A.rude(t)) { NX.note('Please keep it friendly: that has a word Nexellant doesn\'t allow.', true); return true }
  try { const r = await DB.send('nx_comment', { p_owner: owner || A.prof.pid, p_body: t, p_reply_to: q }, { kind: 'comment', owner: owner || '', body: t, replyTo: q }); answering = '';
    if (r.queued) { NX.note('⏳ Saved. It will be sent when you\'re back online.'); redraw(); return true }
    NX.note('Thanks! Your answer is under the question.'); refresh(owner) }
  catch (er) { NX.note(er.message, true) } return true }

async function comment(owner) { const box = host.el.querySelector('#pfCm'), t = (box.value || '').trim(); if (!t) return true;
  if (/@[\p{L}\p{N}_]/u.test(t)) { NX.note('Tagging people isn\'t possible on Nexellant. Just write their name.', true); return true }
  if (A.rude(t)) { NX.note('Please keep it friendly: that has a word Nexellant doesn\'t allow.', true); return true }
  try { const r = await DB.send('nx_comment', { p_owner: owner || A.prof.pid, p_body: t, p_reply_to: '' }, { kind: 'comment', owner: owner || '', body: t }); box.value = '';
    if (r.queued) { NX.note('⏳ Saved. It will be sent when you\'re back online.'); redraw(); return true }
    refresh(owner); sauce(r.result.id, owner) }   // a question about the picture gets an answer from Nexellant Helper
  catch (er) { NX.note(er.message, true) } return true }

/* ---------- your own picture: upload or camera, checked by api/avatar.js ---------- */
async function fromFile(file) { if (!/^image\//.test(file.type)) return say('That isn\'t a picture.');
  try { const bmp = await createImageBitmap(file); send(square(bmp, bmp.width, bmp.height), false) } catch (_) { say('That picture couldn\'t be opened. Try another one.') } }
function square(src, w, h, mirror) { const c = document.createElement('canvas'), n = 256, s = Math.min(w, h); c.width = c.height = n; const x = c.getContext('2d');
  if (mirror) { x.translate(n, 0); x.scale(-1, 1) } x.drawImage(src, (w - s) / 2, (h - s) / 2, s, s, 0, 0, n, n);
  let u = c.toDataURL('image/webp', .85); if (!/^data:image\/webp/.test(u)) u = c.toDataURL('image/jpeg', .85); return u }
// The free check, on the player's own device (when the website has no paid picture check): a small open picture model
// (NSFWJS, MIT licence, in vendor/nsfwjs) that scores how rude a picture looks. Loaded only the first time someone uploads.
let checker = null, checkerReady = false;
function loadChecker() {   // the program and the model download side by side; the model is a plain binary file (quick to read)
  if (checker) return checker;
  const dir = ROOT + 'vendor/nsfwjs/';
  fetch(dir + 'model/group1-shard1of1').catch(() => {});   // start the biggest download straight away
  const step = (what, p) => p.catch(e => { throw Object.assign(new Error(what), { cause: e }) });   // which part went wrong, for the message
  checker = step('program', new Promise((ok, no) => { const e = document.createElement('script'); e.src = dir + 'nsfwjs.min.js'; e.onload = ok; e.onerror = no; document.head.appendChild(e) }))
    .then(() => step('model', fetch(dir + 'model/model.json', { cache: 'no-cache' }).then(r => { if (!r.ok) throw new Error('status ' + r.status) })))
    .then(() => step('start', window.nsfwjs.load(dir + 'model/model.json', { size: 224 }))).then(m => { checkerReady = true; return m });
  checker.catch(() => { checker = null });
  return checker;
}
async function deviceCheck(img) {
  let m; try { m = await loadChecker() } catch (e) { if (!netFail(e)) throw e; m = await loadChecker() }   // a download hiccup: one more try
  const pic = new Image(); pic.src = img; await pic.decode();
  let out; try { out = await m.classify(pic) } catch (e) { throw Object.assign(new Error('run'), { cause: e }) }
  const dev = {}; for (const o of out) dev[o.className] = Math.round(o.probability * 1e4) / 1e4;
  return dev;
}
const netFail = e => !!e && (e.message === 'program' || e.message === 'model' || (e.message === 'start' && /request|fetch|network|status code|load failed/i.test(String(e.cause && e.cause.message || e.cause))));
function checkWhy(e) {   // plain words for each part that can go wrong
  const m = e && e.message;
  if (netFail(e)) return 'The picture check couldn\'t download. Check the internet, then close this page, open it again and try once more.';
  if (m === 'start' || m === 'run') return 'Your browser couldn\'t run the picture check. Try updating your browser, or try another browser.';
  return 'That picture couldn\'t be read. Try another one.';
}
const devOk = d => (d.Porn || 0) + (d.Hentai || 0) < 0.3 && (d.Sexy || 0) < 0.45;   // the same limits as api/avatar.js
async function send(img, cam) { const p = A.prof, src = cam ? '' : ((host.el.querySelector('#pfSrc') || {}).value || '').trim();
  say('Checking the picture…', true);
  let dev;
  if (avatarMode === 'device') {
    if (!checkerReady) say('Getting the picture check ready (only the first time on this device)…', true);
    try { dev = await deviceCheck(img) } catch (e) { return say(checkWhy(e), true) }
    if (!devOk(dev)) return say('This picture can\'t be used here. Try another one.', true);
    say('Saving your picture…', true);
  }
  try { const r = await fetch(ROOT + 'api/avatar', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ code: p.code, key: p.key, img, cam, src, dev }) });
    const j = await r.json().catch(() => ({}));
    if (!j.ok) return say(j.error || 'The picture couldn\'t be checked just now. Try again in a moment.', true);
    try { localStorage.setItem(IMG_KEY(), img) } catch (_) {}
    A.save({ ...A.prof, avatar: { k: 'img', cam: !!cam } }); if (data.own) data.own.avatar = { k: 'img', img, cam }; picking = false; say(''); redraw(); NX.note('✅ Picture saved.') }
  catch (_) { say('You need the internet to use your own picture.', true) } }
async function camera() { if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return say('This device can\'t take photos here. Upload a picture instead.');
  try { camStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: 640, height: 640 }, audio: false }) } catch (_) { return say('The camera isn\'t allowed. You can allow it in your browser, or upload a picture instead.') }
  const ov = document.createElement('div'); ov.className = 'pf-cam'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-label', 'Take a photo');
  ov.innerHTML = `<div><video autoplay playsinline muted></video><div style="margin-top:12px"><button class="btn p" data-snap>📸 Take the photo</button><button class="btn g" data-close>Cancel</button></div></div>`;
  document.body.appendChild(ov); const vid = ov.querySelector('video'); vid.srcObject = camStream;
  const close = () => { camStream && camStream.getTracks().forEach(t => t.stop()); camStream = null; ov.remove() };
  ov.addEventListener('click', e => { if (e.target.closest('[data-close]') || e.target === ov) close();
    if (e.target.closest('[data-snap]')) { const img = square(vid, vid.videoWidth, vid.videoHeight, true); close(); send(img, true) } });
  ov.addEventListener('keydown', e => { if (e.key === 'Escape') close() }); ov.querySelector('[data-snap]').focus() }

/* ---------- a room seen from a profile (#/room/view/<id>): the whole conversation, for members and invited people ---------- */
export async function roomView(el, id) { css();
  const p = A.prof; if (p && (p.rooms || []).some(r => r.id === id)) return NX.go('room/' + id);
  el.innerHTML = `<button class="btn s g back" data-back>← Back</button><div class="empty">Loading the room…</div>`;
  if (!p) { el.innerHTML = `<button class="btn s g back" data-back>← Back</button><div class="card empty">Rooms are for people with a profile.</div>`; return }
  let r; try { r = await DB.call('nx_room_chat', { p_id: id }) } catch (e) { el.innerHTML = `<button class="btn s g back" data-back>← Back</button><div class="card empty">${esc(e.message)}</div>`; return }
  el.innerHTML = `<button class="btn s g back" data-back>← Back</button><h1 style="display:flex;gap:10px;align-items:center"><span>${esc(r.icon)}</span>${esc(r.name)}</h1>
    <p class="lead">${r.members.length} member${r.members.length === 1 ? '' : 's'}: ${r.members.map(esc).join(', ')}. You've been invited, so you can read the conversation.</p>
    <div class="card"><h3>Conversation</h3>${r.msgs.length ? r.msgs.map(m => `<div class="pf-c"><div class="pf-cb"><span class="who">${esc(m.n)}</span><time>${when(m.at)}</time><p>${esc(m.t)}</p></div></div>`).join('') : '<p class="muted" style="margin:0">No messages yet.</p>'}
    <p class="pf-note">To join in, accept the invite you were sent.</p></div>` }
