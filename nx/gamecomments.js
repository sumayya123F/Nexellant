// Comments on a game's page (#/game/<name>): anyone can read them; people with a profile write them.
// The same rules as profile comments: friendly words only, 200 letters, no tagging. They also show on the writer's
// profile, for the people who follow them.
import { api as A } from './social.js';
import * as DB from './db.js';
import { avatar } from './profile.js';
const esc = A.esc, NX = window.NX;
let cur = null;

export function render(el, game) { cur = { el, game }; el.innerHTML = `<div class="card"><h3>Comments</h3><div data-gcbody><p class="muted" style="margin:0">Loading…</p></div></div>`;
  if (!el.dataset.wired) { el.dataset.wired = '1'; el.addEventListener('click', click); el.addEventListener('input', e => { if (e.target.id === 'gcText') { const c = el.querySelector('[data-gccount]'); if (c) c.textContent = e.target.value.length } }) }
  load() }
async function load() { const { el, game } = cur, me = DB.me();
  let list, why = '';
  let cached = false;
  try { list = await DB.rpc('nx_gc_list', { p_game: game, ...(me || {}) }); keep(game, list) }
  catch (e) { const c = e.code === 'offline' ? kept(game) : null;   // offline: the comments from your last visit
    if (c) { list = c; cached = true } else why = e.code === 'off' ? 'Comments on games come on as soon as Nexellant\'s profile database is switched on.' : e.message }
  if (!cur || cur.el !== el || cur.game !== game) return;
  const body = el.querySelector('[data-gcbody]'); if (!body) return;
  if (why) { body.innerHTML = `<p class="muted" style="margin:0">${esc(why)}</p>`; return }
  const form = A.prof ? `<textarea class="f" id="gcText" maxlength="200" rows="2" placeholder="What do you think of ${esc(game)}?"></textarea>
      <div style="display:flex;align-items:center;gap:8px"><button class="btn s p" data-gcpost>Post</button><span class="muted" style="margin-left:auto;font-size:12px"><span data-gccount>0</span>/200</span></div>
      <p class="muted" style="margin:4px 0 12px;font-size:13px">Everyone can read comments here. Yours also show on your profile, for the people who follow you.</p>`
    : `<p class="muted" style="margin:0 0 12px">Everyone can read these. To write one, <button class="btn s" data-go="profile">create a profile</button></p>`;
  const wait = DB.outbox().filter(x => x.show && x.show.kind === 'gc' && x.show.game === game).reverse().map(x => `<div style="display:flex;gap:10px;padding:10px 0;border-top:1px solid var(--line)">${avatar(A.prof.avatar && A.prof.avatar.k === 'nx' ? A.prof.avatar : { k: 'nx', id: DB.defaultAvatar() }, 36)}
      <div style="flex:1;min-width:0"><b>${esc(A.prof.name)}</b><small class="muted" style="margin-left:6px">⏳ Waiting to send</small><p style="margin:2px 0 0;overflow-wrap:anywhere;white-space:pre-wrap">${esc(x.show.body)}</p></div></div>`).join('');
  body.innerHTML = (cached ? '<p class="muted" style="margin:0 0 10px;font-size:13px">📴 You\'re offline: these are the comments from your last visit. What you write now is sent when you\'re back online.</p>' : '') + form + wait + (list.length ? list.map(c => `<div style="display:flex;gap:10px;padding:10px 0;border-top:1px solid var(--line)">${avatar(c.by.avatar, 36)}
      <div style="flex:1;min-width:0">${A.prof && c.by.pid ? `<button data-go="profile/${esc(c.by.pid)}" style="border:0;background:none;padding:0;color:inherit;font-weight:750;cursor:pointer">${esc(c.by.name)}</button>` : `<b>${esc(c.by.name)}</b>`}
      <small class="muted" style="margin-left:6px">${new Date(c.at).toLocaleDateString()}</small><p style="margin:2px 0 0;overflow-wrap:anywhere;white-space:pre-wrap">${esc(c.body)}</p></div>
      ${c.mine ? `<button data-gcdel="${esc(c.id)}" style="border:0;background:none;color:var(--muted);font-size:13px;cursor:pointer;align-self:flex-start" aria-label="Delete my comment">Delete</button>` : ''}</div>`).join('')
    : wait ? '' : '<p class="muted" style="margin:0">No comments yet. Be the first!</p>') }
// a copy of each game's comments, so they still show with no internet (the last 10 games)
const GKEY = 'nexellant-gc-cache';
function kept(game) { try { const v = JSON.parse(localStorage.getItem(GKEY) || '{}')[game]; return v ? v.l : null } catch (_) { return null } }
function keep(game, l) { try { const all = JSON.parse(localStorage.getItem(GKEY) || '{}'); all[game] = { at: Date.now(), l: (l || []).slice(0, 40).map(c => ({ ...c, mine: false })) };
    for (const k of Object.keys(all).sort((a, b) => all[b].at - all[a].at).slice(10)) delete all[k]; localStorage.setItem(GKEY, JSON.stringify(all)) } catch (_) {} }
addEventListener('nx-sent', e => { const it = e.detail && e.detail.item; if (it && it.fn === 'nx_gc_add' && cur && document.body.contains(cur.el)) load() });
addEventListener('nx-outbox', () => { if (cur && document.body.contains(cur.el)) load() });
async function click(e) { const b = e.target.closest('button'); if (!b || !cur) return;
  if ('gcpost' in b.dataset) { const box = cur.el.querySelector('#gcText'), t = (box.value || '').trim(); if (!t) return;
    if (/@[\p{L}\p{N}_]/u.test(t)) return NX.note('Tagging people isn\'t possible on Nexellant. Just write their name.', true);
    if (A.rude(t)) return NX.note('Please keep it friendly: that has a word Nexellant doesn\'t allow.', true);
    b.disabled = true; try { const r = await DB.send('nx_gc_add', { p_game: cur.game, p_body: t }, { kind: 'gc', game: cur.game, body: t }); box.value = '';
      if (r.queued) NX.note('⏳ Saved. Your comment will be sent when you\'re back online.'); else load() } catch (er) { NX.note(er.message, true) } b.disabled = false; return }
  if (b.dataset.gcdel) { if (!confirm('Delete your comment?')) return; try { await DB.call('nx_gc_del', { p_id: b.dataset.gcdel }); load() } catch (er) { NX.note(er.message, true) } } }
