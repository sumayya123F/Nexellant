// Nexellant's small profile database (Supabase): profile pages, comments and reactions, game-page comments and
// Meeting Room chats. The browser only calls the nx_* functions from docs/supabase/profiles.sql; each one checks who
// is asking with the profile's secret key, so nobody can read what they aren't allowed to see.
// With ?net=local (tests) the same calls go to the test server on this address instead (tools/profiles/server.mjs).
import { supa, LOCAL } from './bus.js';
import { api as A } from './social.js';
import { summary } from './achieve.js';
const ROOT = window.NX_ROOT;

const WHY = {
  auth: 'Your profile couldn’t be checked on this device. Sign in again.',
  name: 'Please pick a friendlier name.', rude: 'Please keep it friendly: that has a word Nexellant doesn’t allow.',
  tag: 'Tagging people isn’t possible on Nexellant. Just write their name.', empty: 'Write something first.',
  friends: 'Only friends can do that. Friends are people who follow each other.', muted: 'The owner of this profile has turned off your comments.',
  slow: 'That’s a lot in a short time. Wait a little, then try again.', missing: 'That isn’t there any more.',
  locked: '🔒 You aren’t invited to this room.', emoji: 'That reaction isn’t available.', room: 'That room couldn’t be saved.',
  off: 'Profiles online aren’t switched on yet. Your profile is kept on this device until then.', offline: 'You’re offline. Try again with the internet.',
  fail: 'Nexellant couldn’t reach its profiles. Try again in a moment.' };
export const why = e => WHY[e && e.code] || WHY.fail;
const err = code => Object.assign(new Error(WHY[code] || WHY.fail), { code });

// call one nx_* function; throws an Error with .code (one of WHY's keys)
export async function rpc(fn, args) {
  if (!navigator.onLine) throw err('offline');
  if (LOCAL) { let r; try { r = await fetch(ROOT + 'rest/v1/rpc/' + fn, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(args || {}) }) } catch (_) { throw err('fail') }
    const j = await r.json().catch(() => null); if (r.ok) return j; throw err(code(j, r.status)) }
  const c = await supa(); if (!c) throw err('off');
  const { data, error } = await c.rpc(fn, args || {}); if (error) throw err(code(error)); return data }
function code(e, status) { const m = String((e && e.message) || ''), k = m.match(/nx:([a-z]+)/);
  if (k) return k[1]; if (status === 404 || (e && (e.code === 'PGRST202' || e.code === '42883' || e.code === '42P01'))) return 'off'; return 'fail' }
// the same, as the profile on this device
export const me = () => { const p = A.prof; return p && p.key ? { p_code: p.code, p_key: p.key } : null };
export async function call(fn, args) { const m = me(); if (!m) throw err('auth'); return rpc(fn, { ...m, ...(args || {}) }) }

// is the database there? (cached for the page)
let upP = null;
export function up() { return upP || (upP = rpc('nx_gc_list', { p_game: 'Nexellant' }).then(() => true, e => { if (e.code !== 'off') upP = null; return false })) }

/* ---------- keep my profile in the database up to date ---------- */
let syncP = null, syncAgain = false;
export function sync() { if (syncP) { syncAgain = true; return syncP }
  syncP = (async () => { const p = A.prof; if (!p || !p.key) return null;
    const av = p.avatar && p.avatar.k === 'nx' ? { k: 'nx', id: p.avatar.id } : p.avatar ? { k: 'img' } : { k: 'nx', id: defaultAvatar() };
    const r = await call('nx_sync', { p_name: p.name, p_bio: p.bio || '', p_avatar: av, p_game: summary(), p_follows: p.follows.map(f => f.code) });
    const now = A.prof; if (r && r.pid && now && now.code === p.code && now.pid !== r.pid) A.store({ ...now, pid: r.pid });
    return r })().catch(e => { if (e.code === 'auth') A.note && A.note('⚠️ ' + WHY.auth); return null }).finally(() => { syncP = null; if (syncAgain) { syncAgain = false; sync() } });
  return syncP }
// the picture you have before choosing one: your JAMBOX character, if you made one
export function defaultAvatar() { try { const c = JSON.parse(localStorage.getItem('jambox-char') || 'null'); if (c && A.PICS[c.kind]) return 'pic:' + c.kind } catch (_) {} return 'icon:person' }

/* ---------- the small number on Profile in the menu: new comments on my profile ---------- */
let unreadT = 0;
export function watchUnread(cb) { clearInterval(unreadT); const tick = () => { if (document.hidden || !A.prof || !A.prof.key || !A.prof.pid) return;
    call('nx_unread').then(n => cb(+n || 0), () => {}) };
  tick(); unreadT = setInterval(tick, 90e3); document.addEventListener('visibilitychange', () => { if (!document.hidden) tick() }) }

/* ---------- save and send later: what you write offline waits on this device ---------- */
// Comments, reactions and game-page comments written with no internet are kept here, shown with ⏳, and sent as soon
// as the internet is back. Each item: {id, fn, args (without your key), show, at, who (your friend code)}.
// When one is sent, window gets an "nx-sent" event {detail: {item, result}}; "nx-outbox" when the list changes.
const OKEY = () => (window.NX && window.NX.pkey || 'nexellant-profile') + ':outbox';
const SKIP = new Set(['rude', 'tag', 'empty', 'friends', 'muted', 'missing', 'locked', 'emoji', 'name']);   // these would never go through
export function outbox() { const p = A.prof; let l = []; try { l = JSON.parse(localStorage.getItem(OKEY()) || '[]') } catch (_) {} return Array.isArray(l) ? l.filter(x => p && x.who === p.code) : [] }
function setOut(l) { try { localStorage.setItem(OKEY(), JSON.stringify(l.slice(-100))) } catch (_) {} dispatchEvent(new Event('nx-outbox')) }
export function later(fn, args, show) { const p = A.prof; if (!p) return null;
  let all = []; try { all = JSON.parse(localStorage.getItem(OKEY()) || '[]') } catch (_) {}
  const item = { id: 'o' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), fn, args: args || {}, show: show || null, at: Date.now(), who: p.code };
  all.push(item); setOut(all); return item }
// send now, or keep it for later when there's no internet. Resolves {sent: true, result} or {queued: item}; other errors throw.
export async function send(fn, args, show) {
  if (!navigator.onLine) return { queued: later(fn, args, show) };
  try { return { sent: true, result: await call(fn, args) } } catch (e) { if (e.code === 'offline') return { queued: later(fn, args, show) }; throw e } }
let flushing = false;
export async function flush() { if (flushing || !navigator.onLine || !A.prof || !A.prof.key) return; flushing = true;
  try { for (const item of outbox()) {
      let result; try { result = await call(item.fn, item.args) }
      catch (e) { if (SKIP.has(e.code)) { drop(item.id); A.note && A.note('⚠️ Something you wrote offline couldn’t be sent: ' + why(e)); continue } break }   // offline, slow or not set up yet: try again later
      drop(item.id); dispatchEvent(new CustomEvent('nx-sent', { detail: { item, result } })) } }
  finally { flushing = false } }
function drop(id) { let all = []; try { all = JSON.parse(localStorage.getItem(OKEY()) || '[]') } catch (_) {} setOut(all.filter(x => x.id !== id)) }
addEventListener('online', () => setTimeout(() => { sync(); flush() }, 1200));   // follows and profile changes made offline go up too
setTimeout(flush, 2500); setInterval(flush, 120e3);
