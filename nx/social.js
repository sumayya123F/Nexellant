// Nexellant profile, sign-in, friends, invites and the room bar (Invite · Call). Loaded on demand by nx/nx.js.
// Quick profile: lives on this device, moved with a sign-in code. Email account: Supabase Auth; the profile (name,
// friend code, who you follow) is kept in the account's user metadata, so no database tables are needed.
// Friends: everyone has a channel "nx-u-<friend code>"; you show up there while a Nexellant page is open, and people
// who follow you (they know your code) watch it to see you online and to send you invites.
import { channel, supa, LOCAL } from './bus.js';
const ROOT = window.NX_ROOT, NX = window.NX, PKEY = NX.pkey || 'nexellant-profile', TAB = 't' + Math.random().toString(36).slice(2, 10);
const PICS = { person: '🧑', cat: '🐱', robot: '🤖', fox: '🦊', bear: '🐻', bunny: '🐰', owl: '🦉', alien: '👽', monster: '👾' };
const BAD = ['fuck', 'shit', 'bitch', 'cunt', 'dick', 'pussy', 'nigg', 'fag', 'slut', 'whore', 'bastard', 'asshole', 'cock', 'penis',
  'vagina', 'porn', 'rape', 'nazi', 'hitler', 'retard', 'wank', 'twat', 'boob'];
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const rude = s => { const t = String(s).toLowerCase().replace(/[^a-z]/g, ''); return BAD.some(w => t.includes(w)) };
const CODE_RE = /^NX-[2-9A-HJ-NP-Z]{4}-[2-9A-HJ-NP-Z]{2}$/;
const normCode = s => { const t = String(s || '').toUpperCase().replace(/[^0-9A-Z]/g, '').replace(/^NX/, ''); return t.length === 6 ? `NX-${t.slice(0, 4)}-${t.slice(4)}` : '' };
function newCode() { const A = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ', r = crypto.getRandomValues(new Uint8Array(6)); let s = ''; for (const x of r) s += A[x % A.length]; return `NX-${s.slice(0, 4)}-${s.slice(4)}` }
function cleanName(n) { n = String(n || '').replace(/\s+/g, ' ').replace(/[^\p{L}\p{N} _'.-]/gu, '').trim().slice(0, 20); return n }
function nameProblem(n) { if (!n) return 'Pick a name first.'; if (n.length < 2) return 'Your name needs at least 2 letters.'; if (rude(n)) return 'Please pick a friendlier name.'; return '' }
function myPic() { return '👤' }
const GAME = (() => { const p = location.pathname; return /gridlock/i.test(p) ? 'GRIDLOCK' : /uno/i.test(p) ? 'UNO' : '' })();

/* ---------- the profile ---------- */
function load() { try { const p = JSON.parse(localStorage.getItem(PKEY) || 'null'); if (!p || !CODE_RE.test(p.code)) return null;
  p.name = cleanName(p.name) || 'Player'; p.follows = (Array.isArray(p.follows) ? p.follows : []).filter(f => f && CODE_RE.test(f.code) && f.code !== p.code).slice(0, 50)
    .map(f => ({ code: f.code, name: cleanName(f.name) || f.code, fl: +f.fl || 0, fr: +f.fr || 0 })); p.acct = p.acct && p.acct.email ? { email: String(p.acct.email) } : null; p.allow = ['all', 'follows', 'none'].includes(p.allow) ? p.allow : 'all';
    p.followers = cleanFollowers(p.followers); p.rooms = Array.isArray(p.rooms) ? p.rooms.slice(0, 4) : []; p.voice = cleanVoice(p.voice); return withKey(cleanMore(p)) } catch (_) { return null } }
// the profile page: bio, avatar ({k:'nx', id} a Nexellant picture, or {k:'img', cam} an uploaded or camera picture kept online),
// the public id used in profile links, and the secret key that proves to the profile database that this is your profile
const KEY_RE = /^[A-Za-z0-9]{24,48}$/;
function newKey() { const A = 'abcdefghijkmnopqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789', r = crypto.getRandomValues(new Uint8Array(32)); let s = ''; for (const x of r) s += A[x % A.length]; return s }
const cleanBio = b => String(b || '').replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 150);
const cleanAvatar = a => a && a.k === 'nx' && /^[a-z]+:[A-Za-z0-9_ .-]{1,40}$/.test(a.id || '') ? { k: 'nx', id: a.id } : a && a.k === 'img' ? { k: 'img', cam: !!a.cam } : null;
function cleanMore(p) { p.bio = cleanBio(p.bio); p.avatar = cleanAvatar(p.avatar); p.pid = /^[0-9a-z]{12}$/.test(p.pid || '') ? p.pid : ''; p.key = KEY_RE.test(p.key || '') ? p.key : ''; return p }
function withKey(p) { if (p && !p.key) { p.key = newKey(); try { localStorage.setItem(PKEY, JSON.stringify(p)) } catch (_) {} } return p }
// followers: you only learn a follower's name and a number that's different for every pair of people (never their code),
// so the people who follow you can't find each other's codes
// the AI voice chosen for Meeting Room calls: {id, name}; 'own' is your own voice, by choice
const cleanVoice = v => v && /^([A-Za-z0-9]{10,40}|own)$/.test(v.id || '') ? { id: v.id, name: cleanName(v.name) || 'Voice' } : null;
function cleanFollowers(a) { return (Array.isArray(a) ? a : []).filter(f => f && /^[0-9a-z]{4,12}$/.test(f.id || '')).slice(0, 300).map(f => ({ id: f.id, name: cleanName(f.name) || 'Someone', at: +f.at || 0 })) }
// a short hash: pairs of codes (follower ids, and who-may-invite-me checks) without giving the codes away
export function h32(s) { let h = 2166136261; for (const ch of String(s)) h = Math.imul(h ^ ch.charCodeAt(0), 16777619); return (h >>> 0).toString(36) }
let prof = load();
function store(p) { if (p) { cleanMore(p); if (!p.key) p.key = newKey() } prof = p; if (p) localStorage.setItem(PKEY, JSON.stringify(p)); else localStorage.removeItem(PKEY); NX.profileChanged && NX.profileChanged(p) }
const publicData = p => ({ code: p.code, name: p.name, follows: p.follows, allow: p.allow || 'all', followers: p.followers || [], rooms: p.rooms || [], voice: p.voice || null,
  key: p.key || '', bio: p.bio || '', avatar: p.avatar || null, pid: p.pid || '' });
let pushT = 0;
function save(p) { store(p); if (p && p.acct) { clearTimeout(pushT); pushT = setTimeout(pushAccount, 700) } restart() }
// copy the profile to the profile database (nx/db.js), a moment after it changes
let dbT = 0;
export function dbSync(now) { clearTimeout(dbT); if (!prof) return; dbT = setTimeout(() => import(ROOT + 'nx/db.js').then(m => m.sync()).catch(() => {}), now ? 0 : 1500) }
export function profile() { return prof }

/* ---------- email accounts (Supabase Auth; a stand-in on this device with ?net=local, for tests) ---------- */
const fake = (() => { const U = () => JSON.parse(localStorage.getItem('nx-fake-users') || '{}'), setU = u => localStorage.setItem('nx-fake-users', JSON.stringify(u));
  const S = () => JSON.parse(localStorage.getItem('nx-fake-session') || 'null'); let cbs = [];
  const user = e => ({ id: 'u-' + e, email: e, user_metadata: (U()[e] || {}).meta || {} });
  const fire = (ev, s) => cbs.forEach(cb => cb(ev, s));
  return {
    async signUp({ email, password, options }) { const u = U(); if (u[email]) return { data: {}, error: { message: 'User already registered' } };
      u[email] = { pw: password, meta: (options && options.data) || {} }; setU(u); const s = { user: user(email) }; localStorage.setItem('nx-fake-session', JSON.stringify({ e: email })); fire('SIGNED_IN', s); return { data: { user: s.user, session: s }, error: null } },
    async signInWithPassword({ email, password }) { const u = U()[email]; if (!u || u.pw !== password) return { data: {}, error: { message: 'Invalid login credentials' } };
      localStorage.setItem('nx-fake-session', JSON.stringify({ e: email })); const s = { user: user(email) }; fire('SIGNED_IN', s); return { data: { user: s.user, session: s }, error: null } },
    async signInWithOtp({ email, options }) { const u = U(); if (!u[email] && !(options && options.shouldCreateUser)) return { data: {}, error: { message: 'Signups not allowed for otp' } };
      localStorage.setItem('nx-fake-otp', JSON.stringify({ e: email, code: '246810', meta: (options && options.data) || {} })); return { data: {}, error: null } },
    async verifyOtp({ email, token }) { const o = JSON.parse(localStorage.getItem('nx-fake-otp') || 'null'); if (!o || o.e !== email || o.code !== token) return { data: {}, error: { message: 'Token has expired or is invalid' } };
      const u = U(); if (!u[email]) u[email] = { meta: o.meta }; setU(u); localStorage.removeItem('nx-fake-otp'); localStorage.setItem('nx-fake-session', JSON.stringify({ e: email }));
      const s = { user: user(email) }; fire('SIGNED_IN', s); return { data: { user: s.user, session: s }, error: null } },
    async signOut() { localStorage.removeItem('nx-fake-session'); fire('SIGNED_OUT', null); return { error: null } },
    async getSession() { const s = S(); return { data: { session: s ? { user: user(s.e) } : null }, error: null } },
    async updateUser({ data, password }) { const s = S(); if (!s) return { error: { message: 'Not signed in' } }; const u = U(); if (data) u[s.e].meta = { ...u[s.e].meta, ...data }; if (password) u[s.e].pw = password; setU(u); return { data: { user: user(s.e) }, error: null } },
    async resetPasswordForEmail() { return { error: null } },
    onAuthStateChange(cb) { cbs.push(cb); const s = S(); setTimeout(() => cb('INITIAL_SESSION', s ? { user: user(s.e) } : null), 0); return { data: { subscription: { unsubscribe() { cbs = cbs.filter(x => x !== cb) } } } } } } })();
async function auth() { if (LOCAL) return fake; const c = await supa(); return c ? c.auth : null }
// Email accounts with a Nexellant code, no password (owner: "I want the code to be for Nexellant only, not using Apple or
// anything else"). Nexellant emails a 6-digit code; typing it in signs you up, or back in. The email's link works too.
const PEND = 'nx-email-code';
export const emailCode = {
  get pending() { try { const p = JSON.parse(sessionStorage.getItem(PEND) || 'null'); return p && Date.now() - p.at < 3600e3 ? p : null } catch (_) { return null } },
  clear() { sessionStorage.removeItem(PEND) },
  okEmail: e => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e),
  async send(email, signup, nx) { const A = await auth(); if (!A) return 'This isn\'t available right now — check your internet.';
    const { error } = await A.signInWithOtp({ email, options: { shouldCreateUser: !!signup, ...(signup ? { data: { nx } } : {}), emailRedirectTo: ROOT } });
    if (error) return /signups? not allowed|not found|no user/i.test(error.message) ? `There's no Nexellant account for ${email} yet. Tap Sign up to make one.`
      : /security purposes|rate limit|seconds|too many/i.test(error.message) ? 'Too many emails just now. Wait a minute, then try again.' : 'Couldn\'t send the code: ' + error.message;
    sessionStorage.setItem(PEND, JSON.stringify({ email, signup: !!signup, nx: signup ? nx : null, at: Date.now() })); return '' },
  async check(token) { const p = emailCode.pending; if (!p) return { error: 'Send yourself a new code first.' };
    const t = String(token || '').replace(/\D/g, ''); if (t.length < 6) return { error: 'Type the code from the email (6 numbers).' };
    const A = await auth(); if (!A) return { error: 'This isn\'t available right now — check your internet.' };
    let r = await A.verifyOtp({ email: p.email, token: t, type: 'email' });
    if (r.error && p.signup) {   // a brand-new account's code can be Supabase's sign-up kind
      const r2 = await A.verifyOtp({ email: p.email, token: t, type: 'signup' }); if (!r2.error) r = r2 }
    if (r.error) return { error: /expired|invalid/i.test(r.error.message) ? 'That code isn\'t right, or it has run out. Check it, or send a new one.' : 'Couldn\'t check the code: ' + r.error.message };
    emailCode.clear(); adopt(r.data.user); return { user: r.data.user, signup: p.signup } } };
async function pushAccount() { if (!prof || !prof.acct) return; const a = await auth(); if (!a) return;
  const { error } = await a.updateUser({ data: { nx: publicData(prof) } }); if (error) note('Couldn’t save your profile to your account — sign in again to keep it in sync.') }
function adopt(user) { const md = (user.user_metadata || {}).nx, local = prof;
  if (md && CODE_RE.test(md.code || '')) {
    const follows = [...(md.follows || [])]; for (const f of (local && local.code === md.code ? local.follows : [])) if (!follows.some(x => x.code === f.code)) follows.push(f);
    const same = local && local.code === md.code;
    store({ code: md.code, name: cleanName(md.name) || 'Player', follows: follows.slice(0, 50), acct: { email: user.email }, allow: ['all', 'follows', 'none'].includes(md.allow) ? md.allow : 'all',
      followers: cleanFollowers([...(md.followers || []), ...(same ? local.followers || [] : [])].filter((f, i, a) => a.findIndex(x => x && f && x.id === f.id) === i)),
      rooms: Array.isArray(md.rooms) && md.rooms.length ? md.rooms.slice(0, 4) : same ? local.rooms || [] : [], voice: cleanVoice(md.voice) || (same ? local.voice || null : null),
      key: KEY_RE.test(md.key || '') ? md.key : same ? local.key : '', bio: md.bio != null ? md.bio : same ? local.bio : '', avatar: cleanAvatar(md.avatar) || (same ? local.avatar : null), pid: md.pid || (same ? local.pid : '') });
    if (follows.length !== (md.follows || []).length || !KEY_RE.test(md.key || '') || (prof.pid && md.pid !== prof.pid)) pushAccount();
  } else { const p = local ? { ...local } : { code: newCode(), name: cleanName((user.email || '').split('@')[0]) || 'Player', follows: [], followers: [], rooms: [] };
    p.acct = { email: user.email }; store(p); pushAccount() }
  restart() }

/* ---------- styles and little UI helpers ---------- */
function css() { if (document.getElementById('nxCss')) return; const s = document.createElement('style'); s.id = 'nxCss'; s.textContent = `
.nx-ov{position:fixed;inset:0;z-index:2147483100;background:#05060ccc;display:flex;align-items:center;justify-content:center;padding:14px;font:15px/1.45 Inter,system-ui,-apple-system,Segoe UI,sans-serif;color:#f4f6ff}
.nx-pn{width:min(460px,100%);max-height:calc(100vh - 28px);overflow:auto;background:#121829;border:1px solid #ffffff1f;border-radius:22px;padding:18px 18px 16px;box-shadow:0 30px 80px #000a}
.nx-pn h2{margin:0 0 4px;font-size:20px}.nx-pn h3{margin:16px 0 8px;font-size:15px}.nx-mut{color:#9eabc6;font-size:13px}.nx-pn p{margin:6px 0}
.nx-pn input,.nx-pn select,.nx-pn textarea{width:100%;box-sizing:border-box;background:#0b1020;color:#f4f6ff;border:1px solid #ffffff26;border-radius:12px;padding:10px 12px;font:inherit;margin:4px 0}
.nx-pn textarea{min-height:70px;font-family:ui-monospace,monospace;font-size:12px}
.nx-b{font:inherit;font-weight:700;border:0;border-radius:12px;padding:9px 14px;min-height:40px;background:#223052;color:#f4f6ff;cursor:pointer}.nx-b:disabled{opacity:.45;cursor:default}
.nx-b.p{background:linear-gradient(135deg,#ff5d8f,#8b5cf6);color:#fff}.nx-b.s{padding:6px 10px;min-height:32px;font-size:13px}.nx-b.g{background:transparent;border:1px solid #ffffff26}
.nx-row{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin:8px 0}.nx-tabs{display:flex;gap:4px;background:#0b1020;border-radius:14px;padding:4px;margin:12px 0}
.nx-tabs button{flex:1;font:inherit;font-weight:700;font-size:13px;border:0;border-radius:10px;padding:8px 6px;background:transparent;color:#9eabc6;cursor:pointer}.nx-tabs button.on{background:#223052;color:#fff}
.nx-msg{min-height:20px;font-size:13px;color:#ffd27a;margin:6px 0}.nx-msg.ok{color:#5be3a1}
.nx-me{display:flex;gap:12px;align-items:center}.nx-av{width:46px;height:46px;border-radius:50%;display:grid;place-items:center;font-size:26px;background:#223052;flex:none}
.nx-code{font:800 18px ui-monospace,monospace;letter-spacing:.06em;color:#7cc4ff}
.nx-fr{display:flex;align-items:center;gap:10px;padding:8px 0;border-top:1px solid #ffffff12}.nx-fr .nx-av{width:36px;height:36px;font-size:20px}.nx-fr .nx-who{flex:1;min-width:0}
.nx-fr .nx-who b{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.nx-dot{display:inline-block;width:8px;height:8px;border-radius:50%;background:#5c6784;margin-right:5px}.nx-dot.on{background:#41d887}
.nx-x{float:right;font:inherit;font-size:20px;background:none;border:0;color:#9eabc6;cursor:pointer;padding:0 4px}
.nx-dock{position:fixed;z-index:2147483000;display:flex;gap:6px;align-items:center;font:600 14px/1.2 Inter,system-ui,sans-serif;color:#f4f6ff}
.nx-dock .nx-n{display:none}.nx-dock.mini .nx-t{display:none}.nx-dock.mini .nx-n{display:inline;font-size:12px;margin-left:3px}   /* games can add .mini (or style .nx-dock) to fit their screen */
@media(max-width:600px){.nx-dock .nx-t{display:none}.nx-dock .nx-n{display:inline;font-size:12px;margin-left:3px}.nx-dock .nx-b{min-height:38px;padding:6px 11px}}
.nx-dock.in{position:static;z-index:auto;font-size:13px}.nx-dock.in .nx-b{box-shadow:none;backdrop-filter:none;min-height:38px;padding:6px 12px}.nx-dock.mini .nx-b{min-height:36px;padding:5px 10px}
.nx-dock.bl{left:12px;bottom:calc(12px + env(safe-area-inset-bottom))}.nx-dock.br{right:12px;bottom:calc(12px + env(safe-area-inset-bottom))}.nx-dock.tr{right:12px;top:calc(12px + env(safe-area-inset-top))}.nx-dock.tl{left:12px;top:calc(12px + env(safe-area-inset-top))}
.nx-dock .nx-b{background:#121829ee;border:1px solid #ffffff2a;box-shadow:0 8px 24px #0007;backdrop-filter:blur(8px)}.nx-dock .nx-b.live{background:#1b8f5a;border-color:#41d887}
.nx-pop{position:fixed;z-index:2147483050;width:min(340px,calc(100vw - 24px));background:#121829;border:1px solid #ffffff26;border-radius:18px;padding:12px 14px;box-shadow:0 20px 60px #000a;font:14px/1.4 Inter,system-ui,sans-serif;color:#f4f6ff;max-height:70vh;overflow:auto}
.nx-pop input,.nx-pop select{background:#0b1020;color:#f4f6ff;border:1px solid #ffffff26;border-radius:10px;padding:7px 10px;font:inherit;font-size:13px;min-height:34px;box-sizing:border-box}
.nx-ask{position:fixed;inset:0;z-index:2147483200;background:#05060cb3;display:flex;align-items:center;justify-content:center;padding:16px;font:15px/1.45 Inter,system-ui,sans-serif;color:#f4f6ff;animation:nxFade .2s ease}
.nx-askc{width:min(380px,100%);background:#141d33;border:1px solid #7cc4ff66;border-radius:22px;padding:20px 18px 14px;box-shadow:0 30px 80px #000c;text-align:center;animation:nxIn .3s ease}
.nx-askc h2{margin:4px 0;font-size:19px}.nx-askc p{margin:6px 0}.nx-chk{display:flex;gap:8px;align-items:center;justify-content:center;font-size:14px;margin:8px 0;cursor:pointer}
.nx-chk input{width:18px;height:18px;margin:0}.nx-pn select{cursor:pointer}@keyframes nxFade{from{opacity:0}}
@keyframes nxIn{from{transform:translateY(-12px);opacity:0}}`; document.head.appendChild(s) }
const note = t => NX.note && NX.note(t);
function el(html) { const d = document.createElement('div'); d.innerHTML = html.trim(); return d.firstElementChild }
async function copy(text, okMsg) { try { await navigator.clipboard.writeText(text); note(okMsg || 'Copied.') } catch (_) { prompt('Copy this:', text) } }

/* ---------- the account panel ---------- */
let ov = null, tab = 'quick', msg = '', msgOk = false, emode = 'signup';
export function openAccount(t) { css(); if (t) tab = t; if (!ov) { ov = el('<div class="nx-ov" role="dialog" aria-modal="true" aria-label="Profile and friends"><div class="nx-pn"></div></div>');
    ov.addEventListener('click', e => { if (e.target === ov) closeAccount() }); document.body.appendChild(ov);
    document.addEventListener('keydown', escClose) } paint() }
function escClose(e) { if (e.key === 'Escape') closeAccount() }
function closeAccount() { recovering = false; if (ov) { ov.remove(); ov = null; document.removeEventListener('keydown', escClose) } msg = '' }
function say(t, ok) { msg = t; msgOk = !!ok; const m = ov && ov.querySelector('.nx-msg'); if (m) { m.textContent = t; m.className = 'nx-msg' + (ok ? ' ok' : '') } }
// repaint without losing what's being typed (a friend coming online repaints the panel)
function paint() { if (!ov || recovering) return; const keep = {}, f = document.activeElement && ov.contains(document.activeElement) ? document.activeElement.id : '';
  const mode = prof ? 'p' : tab; if (ov.dataset.mode === mode) ov.querySelectorAll('input[id],textarea[id]').forEach(i => { if (!i.readOnly) keep[i.id] = i.value });
  ov.dataset.mode = mode; paintPanel();
  for (const id in keep) { const i = ov.querySelector('#' + id); if (i && keep[id]) i.value = keep[id] } if (f) { const i = ov.querySelector('#' + f); if (i) i.focus() } }
const NOFILL = 'autocomplete="off" autocapitalize="none" autocorrect="off" spellcheck="false" data-1p-ignore data-lpignore="true"';
function emailPanel(off) { const pe = emailCode.pending, dis = off ? 'disabled' : '';
  if (pe) return `<p class="nx-mut">We emailed a Nexellant code to <b>${esc(pe.email)}</b>. Type it here to ${pe.signup ? 'finish signing up' : 'sign in'}. (No email? Look in your spam folder.)</p>
    <input id="nxOtp" inputmode="numeric" maxlength="10" placeholder="Type the code" ${NOFILL} style="font-family:ui-monospace,monospace;letter-spacing:.12em;font-size:18px">
    <div class="nx-row"><button class="nx-b p" data-a="otp" ${dis}>${pe.signup ? 'Finish signing up' : 'Sign in'}</button><button class="nx-b" data-a="resend" ${dis}>Send a new code</button><button class="nx-b g s" data-a="newemail">Use another email</button></div>`;
  const up = emode === 'signup';
  return `<p class="nx-mut">${up ? 'Sign up with your email. Nexellant sends you a code, so there\'s no password to remember.' : 'Welcome back! Nexellant emails you a code to sign in.'} Your profile follows you to every device.${off ? ' <b>You need the internet for this.</b>' : ''}</p>
    <input id="nxEmail" type="email" inputmode="email" placeholder="Email" ${NOFILL}>${up ? '<input id="nxName" maxlength="20" placeholder="Your name" autocomplete="off">' : ''}
    <div class="nx-row">${up ? `<button class="nx-b p" data-a="signup" ${dis}>Sign up</button><button class="nx-b g s" data-a="emode">I already have an account</button>`
      : `<button class="nx-b p" data-a="signin" ${dis}>Email me a code</button><button class="nx-b g s" data-a="emode">New here? Sign up</button>`}</div>` }
function paintPanel() { const pn = ov.querySelector('.nx-pn'), off = !navigator.onLine;
  if (!prof) { pn.innerHTML = `<button class="nx-x" data-a="close" aria-label="Close">✕</button><h2>👤 Sign up</h2>
    <p class="nx-mut">Sign up to follow friends, see when they're online and invite them to play. Your games and songs stay on this device either way.</p>
    <div class="nx-tabs">${[['quick', 'Quick profile'], ['email', 'Email'], ['code', 'Other device']].map(([k, n]) => `<button data-tab="${k}" class="${tab === k ? 'on' : ''}">${n}</button>`).join('')}</div>
    ${tab === 'quick' ? `<p class="nx-mut">No password: your profile lives on this device. You can move it to another device later.</p>
      <input id="nxName" maxlength="20" placeholder="Your name" autocomplete="nickname"><div class="nx-row"><button class="nx-b p" data-a="quick">Create my profile</button></div>`
    : tab === 'email' ? emailPanel(off)
    : `<p class="nx-mut">Paste the sign-in code from your other device (Profile → Move to another device).</p><textarea id="nxPaste" placeholder="NXP-…"></textarea>
      <div class="nx-row"><button class="nx-b p" data-a="paste">Sign in</button></div>`}
    <div class="nx-msg${msgOk ? ' ok' : ''}">${esc(msg)}</div>`; return }
  const fr = prof.follows.map(f => { const s = friends.get(f.code) || {}, on = s.online, room = s.r && s.u;
    return `<div class="nx-fr"><div class="nx-av">${esc(s.p || '👤')}</div><div class="nx-who"><b>${esc(s.n || f.name)}</b><span class="nx-mut"><span class="nx-dot ${on ? 'on' : ''}"></span>${off ? 'Offline here' : on ? (s.g ? `Playing ${esc(s.g)}${room ? ` · room ${esc(s.r)}` : ''}` : 'Online') : 'Offline'} · ${esc(f.code)}</span></div>
      ${on && room ? `<button class="nx-b s p" data-join="${esc(f.code)}">Join</button>` : ''}${on && cur ? (([t, dis]) => `<button class="nx-b s" data-inv="${esc(f.code)}" ${dis ? 'disabled' : ''}>${esc(t)}</button>`)(invLabel(f.code)) : ''}
      <button class="nx-b s g" data-unf="${esc(f.code)}" aria-label="Unfollow ${esc(f.name)}">✕</button></div>` }).join('');
  pn.innerHTML = `<button class="nx-x" data-a="close" aria-label="Close">✕</button>
    <div class="nx-me"><div class="nx-av">${esc(myPic())}</div><div><h2>${esc(prof.name)}</h2><div class="nx-mut">${prof.acct ? 'Signed in as ' + esc(prof.acct.email) : 'Quick profile on this device'}</div></div></div>
    <h3>Your friend code</h3><div class="nx-row"><span class="nx-code">${prof.code}</span><button class="nx-b s" data-a="copycode">Copy</button></div>
    <p class="nx-mut">Give it to friends so they can follow you. Only people with your code can see when you're online.</p>
    <h3>Friends you follow (${prof.follows.length})</h3>
    <div class="nx-row"><input id="nxFollow" placeholder="Friend code, like NX-7Q4K-M2" style="flex:1;min-width:160px" autocomplete="off"><button class="nx-b p" data-a="follow">Follow</button></div>
    ${fr || '<p class="nx-mut">No friends yet. Ask a friend for their code and follow them.</p>'}
    <div class="nx-msg${msgOk ? ' ok' : ''}">${esc(msg)}</div>
    <h3>Who can invite me</h3><select id="nxAllow" aria-label="Who can invite me">${Object.entries(ALLOW).map(([k, n]) => `<option value="${k}" ${allowOf() === k ? 'selected' : ''}>${n}</option>`).join('')}</select>
    <p class="nx-mut">Every invite asks you first: you choose Accept or Decline.</p>
    <h3>Profile</h3><div class="nx-row"><input id="nxName" maxlength="20" value="${esc(prof.name)}" style="flex:1;min-width:140px"><button class="nx-b" data-a="rename">Save name</button></div>
    <div class="nx-row">${prof.acct ? '' : '<button class="nx-b" data-a="move">Move to another device</button>'}<button class="nx-b g" data-a="signout">Sign out</button></div>
    <div id="nxMove"></div>` }
async function act(a, t) { const v = id => (ov.querySelector('#' + id) || {}).value || '';
  if (a === 'close') return closeAccount();
  if (a === 'quick') { const n = cleanName(v('nxName')), p = nameProblem(n); if (p) return say(p); store({ code: newCode(), name: n, follows: [], acct: null }); msg = ''; restart(); paint(); return note(`👋 Hi ${n}! Your friend code is ${prof.code}.`) }
  if (a === 'emode') { emode = emode === 'signup' ? 'signin' : 'signup'; msg = ''; return paint() }
  if (a === 'newemail') { emailCode.clear(); msg = ''; return paint() }
  if (a === 'signin' || a === 'signup' || a === 'resend') { const pe = emailCode.pending, up = a === 'resend' ? !!(pe && pe.signup) : a === 'signup', email = a === 'resend' ? (pe ? pe.email : '') : v('nxEmail').trim();
    if (!emailCode.okEmail(email)) return say('Type your email address.');
    let nx = a === 'resend' && pe ? pe.nx : null; if (up && !nx) { const n = cleanName(v('nxName')) || (prof && prof.name) || '', np = nameProblem(n); if (np) return say(np);
      nx = publicData({ ...(prof || { code: newCode(), follows: [] }), name: n }) }
    say('Sending your code…', true); const err = await emailCode.send(email, up, nx); if (err) return say(err);
    msg = ''; paint(); return say(`Code sent to ${email}. It works for one hour.`, true) }
  if (a === 'otp') { say('Checking…', true); const r = await emailCode.check(v('nxOtp')); if (r.error) return say(r.error);
    msg = ''; paint(); return note(r.signup ? '✅ You\'re signed up! Your profile is on your Nexellant account now.' : '✅ Signed in.') }
  if (a === 'paste') { const p = readMove(v('nxPaste')); if (!p) return say('That code doesn’t look right — copy all of it again.'); store(p); msg = ''; restart(); paint(); return note(`👋 Welcome back, ${p.name}.`) }
  if (a === 'copycode') return copy(prof.code, 'Friend code copied.');
  if (a === 'follow') { const c = normCode(v('nxFollow')); if (!c) return say('A friend code looks like NX-7Q4K-M2.'); if (c === prof.code) return say('That’s your own code!');
    if (prof.follows.some(f => f.code === c)) return say('You already follow them.'); if (prof.follows.length >= 50) return say('You can follow up to 50 friends.');
    save({ ...prof, follows: [...prof.follows, { code: c, name: c }] }); msg = ''; ov.querySelector('#nxFollow').value = ''; paint(); return say('Following! You’ll see them here when they’re online.', true) }
  if (a === 'rename') { const n = cleanName(v('nxName')), p = nameProblem(n); if (p) return say(p); save({ ...prof, name: n }); msg = ''; paint(); return say('Name saved.', true) }
  if (a === 'move') { const code = 'NXP-' + btoa(unescape(encodeURIComponent(JSON.stringify(moveData(prof))))).replace(/=+$/, '');
    ov.querySelector('#nxMove').innerHTML = `<p class="nx-mut">On your other device, open Nexellant → 👤 → Other device, and paste this. Keep it private: it is your profile.</p><textarea readonly>${code}</textarea><div class="nx-row"><button class="nx-b s" data-a="copymove">Copy</button></div>`;
    ov.querySelector('#nxMove').dataset.code = code; return }
  if (a === 'copymove') return copy(ov.querySelector('#nxMove').dataset.code, 'Move code copied.');
  if (a === 'signout') { if (!confirm(prof.acct ? 'Sign out? Your profile stays on your account.' : 'Sign out? Your quick profile will be removed from this device — copy its sign-in code first (Move to another device) if you want it back.')) return;
    if (prof.acct) { const A = await auth(); if (A) await A.signOut() } store(null); stop(); tab = 'quick'; msg = ''; paint(); return note('Signed out.') } }
// what a sign-in code carries: code, name, follows, and the profile's key, bio and Nexellant picture
function moveData(p) { return { c: p.code, n: p.name, f: p.follows.map(f => [f.code, f.name]), k: p.key, b: p.bio || '', a: p.avatar && p.avatar.k === 'nx' ? p.avatar.id : p.avatar ? 'img' : '', i: p.pid || '' } }
function readMove(s) { try { const t = String(s).trim().replace(/^NXP-/, ''), o = JSON.parse(decodeURIComponent(escape(atob(t.replace(/-/g, '+').replace(/_/g, '/')))));
    if (!CODE_RE.test(o.c)) return null; const n = cleanName(o.n); if (nameProblem(n)) return null;
    return { code: o.c, name: n, follows: (o.f || []).filter(x => Array.isArray(x) && CODE_RE.test(x[0])).slice(0, 50).map(x => ({ code: x[0], name: cleanName(x[1]) || x[0] })), acct: null,
      key: KEY_RE.test(o.k || '') ? o.k : '', bio: cleanBio(o.b), avatar: o.a === 'img' ? { k: 'img' } : o.a ? cleanAvatar({ k: 'nx', id: o.a }) : null, pid: o.i || '' } } catch (_) { return null } }
document.addEventListener('click', e => { if (!ov || !ov.contains(e.target)) return; const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.tab) { tab = b.dataset.tab; msg = ''; return paint() } if (b.dataset.a) return act(b.dataset.a);
  if (b.dataset.unf) { save({ ...prof, follows: prof.follows.filter(f => f.code !== b.dataset.unf) }); return paint() }
  if (b.dataset.join) { const s = friends.get(b.dataset.join); if (s && safeUrl(s.u)) location.href = s.u; return }
  if (b.dataset.inv) return invite(b.dataset.inv) });
document.addEventListener('change', e => { if (!ov || !prof || e.target.id !== 'nxAllow') return; save({ ...prof, allow: e.target.value }); say(e.target.value === 'none' ? 'Invites are off.' : 'Saved.', true) });
document.addEventListener('keydown', e => { if (!ov || e.key !== 'Enter') return; const id = e.target && e.target.id;
  if (id === 'nxFollow') act('follow'); else if (id === 'nxOtp') act('otp'); else if (id === 'nxEmail') act(emode === 'signup' ? 'signup' : 'signin');
  else if (id === 'nxName' && !prof) act(tab === 'email' ? 'signup' : 'quick') });

/* ---------- presence: you on your own channel, your friends on theirs ---------- */
const friends = new Map(), watch = new Map(); let mine = null, cur = null, started = false;
const safeUrl = u => { try { const x = new URL(u, location.href); return x.origin === location.origin && x.href.startsWith(ROOT) ? x.href : '' } catch (_) { return '' } };
function myMeta() { const allow = allowOf();
  return { n: prof.name, p: myPic(), g: GAME, r: cur ? cur.room : '', u: cur ? cur.url : '', at: Date.now(), fl: prof.follows.length, fr: (prof.followers || []).length, inv: allow,
    ih: allow === 'follows' ? prof.follows.map(f => h32(prof.code + ':' + f.code)) : undefined } }
function start() { if (!prof || !navigator.onLine || started) return; started = true;
  mine = channel('nx-u-' + prof.code, { key: TAB, onPresence: gotWatchers, onMsg: (ev, d) => { if (ev === 'invite') gotInvite(d); else if (ev === 'reply') gotReply(d); else if (ev === 'unfollow') lostFollower(d) } }); mine.track(myMeta());
  for (const f of prof.follows) watchFriend(f.code) }
function watchFriend(code) { if (watch.has(code)) return;
  // you also show up on their channel as a follower: your name and a number only they and you can match (never your code)
  const c = channel('nx-u-' + code, { key: 'f-' + h32(code + '>' + prof.code), onPresence(list) { const m = list.filter(x => !x.f).sort((a, b) => (b.at || 0) - (a.at || 0))[0];
    friends.set(code, m ? { online: true, n: cleanName(m.n), p: PICS_OK(m.p), g: String(m.g || '').slice(0, 20), r: String(m.r || '').slice(0, 8), u: safeUrl(m.u),
      fl: +m.fl || 0, fr: +m.fr || 0, inv: ['all', 'follows', 'none'].includes(m.inv) ? m.inv : 'all', ih: Array.isArray(m.ih) ? m.ih.slice(0, 50).map(String) : [] } : { online: false });
    const f = prof && prof.follows.find(x => x.code === code);
    if (m && f && ((f.name !== cleanName(m.n) && cleanName(m.n)) || f.fl !== (+m.fl || 0) || f.fr !== (+m.fr || 0))) { f.name = cleanName(m.n) || f.name; f.fl = +m.fl || 0; f.fr = +m.fr || 0; store(prof) }
    paint(); paintPop(); NX.friendsChanged && NX.friendsChanged(onlineCount()); NX.socialChanged && NX.socialChanged() } });
  c.track({ f: 1, n: prof.name, p: myPic() }); watch.set(code, c) }
// someone who follows you is on your channel: remember them (name and pair number), count them
function gotWatchers(list) { if (!prof) return; const fs = [...(prof.followers || [])]; let changed = false;
  for (const m of list) { if (!m.f || !/^f-[0-9a-z]{4,12}$/.test(m.key || '')) continue; const id = m.key.slice(2), name = cleanName(m.n) || 'Someone', i = fs.findIndex(x => x.id === id);
    if (i < 0) { fs.unshift({ id, name, at: Date.now() }); changed = true } else if (fs[i].name !== name) { fs[i] = { ...fs[i], name }; changed = true } }
  if (changed) { save({ ...prof, followers: fs.slice(0, 300) }); NX.socialChanged && NX.socialChanged() } }
function lostFollower(d) { if (!prof || !d || typeof d.id !== 'string') return; const fs = (prof.followers || []).filter(x => x.id !== d.id);
  if (fs.length !== (prof.followers || []).length) { save({ ...prof, followers: fs }); NX.socialChanged && NX.socialChanged() } }
// can I invite them? Their own setting decides, and it's checked before anything is sent
export function canInvite(code) { const s = friends.get(code) || {}; if (!prof) return [false, 'Create a profile first'];
  if (!s.online) return [false, 'Offline']; if (s.inv === 'none') return [false, 'Not taking invites'];
  if (s.inv === 'follows' && !(s.ih || []).includes(h32(code + ':' + prof.code))) return [false, 'Only takes invites from people they follow'];
  return [true, ''] }
const PICS_OK = p => Object.values(PICS).includes(p) ? p : '👤';
function stop() { started = false; if (mine) mine.close(); mine = null; for (const c of watch.values()) c.close(); watch.clear(); friends.clear() }
function restart() { if (!prof) return stop(); dbSync(); if (!started) return start(); mine.track(myMeta());
  for (const [code, c] of watch) if (!prof.follows.some(f => f.code === code)) { c.send('unfollow', { id: h32(code + '>' + prof.code) }); setTimeout(() => c.close(), 400); watch.delete(code); friends.delete(code) }
  for (const f of prof.follows) watchFriend(f.code) }
export function onlineCount() { let n = 0; for (const s of friends.values()) if (s.online) n++; return n }
addEventListener('online', () => { stop(); start(); paint(); paintPop() }); addEventListener('offline', () => { paint(); paintPop() });
addEventListener('scroll', () => placePop(), true); addEventListener('resize', () => placePop());

/* ---------- invites: a question to the friend ("Ben invites you … Accept?"), and their answer back ---------- */
// sent: friend code → {id, state: 'wait' | 'yes' | 'no' | 'off' | 'none', at}; the Invite buttons show it
const lastInv = new Map(), sent = new Map(), INV_WAIT = 60000;
const fname = code => ((prof && prof.follows.find(f => f.code === code)) || {}).name || code;
export function invite(code, target) { target = target || cur; if (!target || !prof) return; const c = watch.get(code); if (!c) return; const s0 = sent.get(code);
  const [ok, why] = canInvite(code); if (!ok) { note(`${fname(code)}: ${why.toLowerCase()} — nothing was sent.`); return }
  if (s0 && s0.state === 'wait' && Date.now() - s0.at < INV_WAIT) return;
  const id = Math.random().toString(36).slice(2, 10); sent.set(code, { id, state: 'wait', at: Date.now() });
  c.send('invite', { id, from: { code: prof.code, name: prof.name, p: myPic() }, g: target.game || GAME, r: target.room || '', rn: target.name || '', u: target.url });
  setTimeout(() => { const x = sent.get(code); if (x && x.id === id && x.state === 'wait') { x.state = 'none'; paint(); paintPop(); NX.socialChanged && NX.socialChanged() } }, INV_WAIT + 2000);
  note(`📨 Invite sent to ${fname(code)} — waiting for an answer.`); paint(); paintPop(); NX.socialChanged && NX.socialChanged() }
export function invLabel(code) { const [ok, why] = canInvite(code), x = sent.get(code); if (!ok && !(x && x.state === 'wait')) return [why === 'Offline' ? 'Invite' : why, true]; if (!x) return ['Invite', false];
  return { wait: ['Waiting…', true], yes: ['Accepted ✓', true], no: ['Declined · retry', false], off: ['Invites off · retry', false], none: ['No answer · retry', false] }[x.state] || ['Invite', false] }
function gotReply(d) { if (!d || !d.from || !CODE_RE.test(d.from.code || '')) return; const x = sent.get(d.from.code); if (!x || x.id !== d.id) return;
  x.state = d.ok ? 'yes' : d.why === 'off' ? 'off' : 'no'; const n = cleanName(d.from.name) || fname(d.from.code);
  note(d.ok ? `✅ ${n} accepted your invite — they're on the way!` : d.why === 'off' ? `${n} isn't taking invites right now.` : `${n} said no thanks this time.`); paint(); paintPop(); NX.socialChanged && NX.socialChanged() }
// answer on the inviter's own channel (watched already if you follow them, otherwise just for this message)
async function reply(d, ok, why) { if (!prof) return; const msg = { id: d.id, ok: !!ok, why: why || '', from: { code: prof.code, name: prof.name } };
  const w = watch.get(d.from.code); if (w) { await w.ready; return w.send('reply', msg) }
  const c = channel('nx-u-' + d.from.code, {}); if (await c.ready === 'ok') c.send('reply', msg); setTimeout(() => c.close(), 1500) }
const ALLOW = { all: 'Anyone with my friend code', follows: 'Only people I follow', none: 'Nobody (invites off)' };
const allowOf = () => (prof && ALLOW[prof.allow]) ? prof.allow : 'all';
let asking = null; const queue = [];
function gotInvite(d) { if (!d || !d.from || !CODE_RE.test(d.from.code || '') || typeof d.id !== 'string') return; const url = safeUrl(d.u); if (!url) return;
  const now = Date.now(); if (now - (lastInv.get(d.from.code) || 0) < 15000) return; lastInv.set(d.from.code, now);
  const following = !!prof && prof.follows.some(f => f.code === d.from.code), allow = allowOf();
  if (allow === 'none' || (allow === 'follows' && !following)) return reply(d, false, 'off');   // asked not to be invited: say so, quietly
  d.url = url; d.at = now; if (asking) { if (!queue.some(x => x.from.code === d.from.code)) queue.push(d); return } ask(d) }
function ask(d) { css(); const name = cleanName(d.from.name) || d.from.code, following = !!prof && prof.follows.some(f => f.code === d.from.code);
  const box = el(`<div class="nx-ask" role="alertdialog" aria-modal="true" aria-labelledby="nxAskT"><div class="nx-askc">
    <div class="nx-av" style="margin:0 auto 8px">${esc(PICS_OK(d.from.p))}</div>
    <h2 id="nxAskT">${esc(name)} invites you ${d.rn ? `to the room ${esc(cleanName(d.rn))}` : `to play ${esc(String(d.g || 'a game').slice(0, 20))}`}</h2>
    <p class="nx-mut">${d.r && !d.rn ? `Room ${esc(String(d.r).slice(0, 8))} · ` : ''}${esc(d.from.code)}${following ? '' : ' · you don’t follow them'}</p>
    <p><b>Do you want to join?</b></p>
    ${following ? '' : '<label class="nx-chk"><input type="checkbox" data-fb> Follow them back</label>'}
    <div class="nx-row" style="justify-content:center"><button class="nx-b p" data-yes>✅ Accept</button><button class="nx-b" data-no>Decline</button></div>
    <p class="nx-mut nx-left"></p></div></div>`);
  asking = { d, box }; document.body.appendChild(box); box.querySelector('[data-yes]').focus();
  const left = box.querySelector('.nx-left'), tick = setInterval(() => { const s = Math.ceil((d.at + INV_WAIT - Date.now()) / 1000);
    if (s <= 0) return done(false, 'none'); left.textContent = `This invite ends in ${s}s.` }, 500);
  const done = async (ok, why) => { if (!asking || asking.d !== d) return; clearInterval(tick); const fb = box.querySelector('[data-fb]');
    if (fb && fb.checked && prof && !prof.follows.some(f => f.code === d.from.code) && prof.follows.length < 50) save({ ...prof, follows: [...prof.follows, { code: d.from.code, name }] });
    box.remove(); asking = null; document.removeEventListener('keydown', key);
    if (why !== 'none') await reply(d, ok); if (ok) { note(`On the way to ${name}…`); setTimeout(() => location.href = d.url, 250); return }
    const nx = queue.shift(); if (nx && Date.now() - nx.at < INV_WAIT) ask(nx) };
  const key = e => { if (e.key === 'Escape') done(false) }; document.addEventListener('keydown', key);
  box.onclick = e => { if (e.target.closest('[data-yes]')) done(true); else if (e.target.closest('[data-no]')) done(false) } }

/* ---------- the room bar: 📨 Invite · 📞 Call, shown while you're in a private game room ---------- */
let dock = null, pop = null, callCh = null, callH = null, callMod = null, inCall = [];
export function roomEnter(info) { css(); const room = String(info.room || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8); if (!room) return;
  if (cur && cur.room === room && cur.game === (info.game || GAME)) return; roomLeave();
  cur = { game: info.game || GAME, room, url: safeUrl(info.url || location.href), name: info.name || '', corner: info.dock || 'bl', dock: info.dock || 'bl' }; if (started) mine.track(myMeta()); else start();
  dock = el(`<div class="nx-dock">${prof ? '<button class="nx-b" data-d="inv" title="Invite friends to this room" aria-label="Invite friends">📨<span class="nx-t"> Invite</span></button>' : ''}<button class="nx-b" data-d="call" title="Voice or video call with this room" aria-label="Call">📞<span class="nx-t"> Call</span></button></div>`);
  roomPlace(info.slot, info.mini); dock.onclick = e => { const b = e.target.closest('[data-d]'); if (b) b.dataset.d === 'inv' ? togglePop('inv') : callMod && callMod.active() ? callMod.toggle() : togglePop('call') };
  callH = { onPresence: l => { inCall = l; paintDock(); if (callMod) callMod.presence(l) }, onMsg: (ev, d) => { if (callMod) callMod.msg(ev, d) } };
  callCh = channel(`nx-call-${cur.game.toLowerCase()}-${room}`, { key: TAB, ...callH, onPresence: l => callH.onPresence(l), onMsg: (ev, d) => callH.onMsg(ev, d) }) }
// where the bar sits: inside an element of the game (a selector or the element), or in its corner; mini = icons only
export function roomPlace(slot, mini) { if (!dock) return; const s = typeof slot === 'string' ? document.querySelector(slot) : slot;
  cur.dock = s ? 'in' : cur.corner; dock.className = `nx-dock ${cur.dock}${mini ? ' mini' : ''}`; (s || document.body).appendChild(dock); closePop(); if (callMod && callMod.active()) callMod.refresh() }
export function roomLeave() { if (callMod && callMod.active()) callMod.leave(); if (callCh) callCh.close(); callCh = null; inCall = [];
  if (dock) dock.remove(); dock = null; closePop(); cur = null; if (started) mine.track(myMeta()) }
function paintDock() { if (!dock) return; const b = dock.querySelector('[data-d=call]'), n = inCall.length, me = callMod && callMod.active();
  b.innerHTML = '📞<span class="nx-t">' + (me ? ` In call · ${n}` : n ? ` Join call · ${n}` : ' Call') + '</span>' + (n ? `<span class="nx-n">${n}</span>` : ''); b.classList.toggle('live', !!me || n > 0) }
function closePop() { if (pop) pop.remove(); pop = null }
function placePop() { if (!pop || !dock) return; const r = dock.getBoundingClientRect(), up = r.top > innerHeight / 2;
  pop.style.left = Math.max(12, Math.min(innerWidth - pop.offsetWidth - 12, r.left)) + 'px'; pop.style.top = up ? '' : (r.bottom + 8) + 'px'; pop.style.bottom = up ? (innerHeight - r.top + 8) + 'px' : '' }
function togglePop(kind) { if (pop && pop.dataset.k === kind) return closePop(); closePop(); pop = el(`<div class="nx-pop" data-k="${kind}"></div>`); document.body.appendChild(pop);
  pop.onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.inv) invite(b.dataset.inv);
    else if (b.dataset.a === 'signin') { closePop(); openAccount() } else if (b.dataset.a === 'link') copy(cur.url, 'Invite link copied — send it to a friend.');
    else if (b.dataset.a === 'close') closePop(); else if (b.dataset.v) { closePop(); joinCall(b.dataset.v === 'video') } }; paintPop() }
function paintPop() { if (!pop || !cur) return; const k = pop.dataset.k, off = !navigator.onLine;
  if (k === 'inv') pop.innerHTML = `<button class="nx-x" data-a="close" aria-label="Close">✕</button><b>Invite friends to room ${esc(cur.room)}</b>
    ${!prof ? '<p class="nx-mut">Sign in to invite the friends you follow.</p><div class="nx-row"><button class="nx-b p s" data-a="signin">👤 Sign in</button></div>'
    : !prof.follows.length ? '<p class="nx-mut">You don’t follow anyone yet — add friends by their code in 👤 Profile.</p><div class="nx-row"><button class="nx-b s" data-a="signin">👤 Profile</button></div>'
    : prof.follows.map(f => { const s = friends.get(f.code) || {}; return `<div class="nx-fr"><div class="nx-av">${esc(s.p || '👤')}</div><div class="nx-who"><b>${esc(s.n || f.name)}</b><span class="nx-mut"><span class="nx-dot ${s.online ? 'on' : ''}"></span>${s.online ? (s.g ? 'Playing ' + esc(s.g) : 'Online') : 'Offline'}</span></div>
      ${(([t, dis]) => `<button class="nx-b s p" data-inv="${esc(f.code)}" ${s.online && !off && !dis ? '' : 'disabled'}>${esc(t)}</button>`)(invLabel(f.code))}</div>` }).join('')}
    ${prof ? '<div class="nx-row"><button class="nx-b s" data-a="link">🔗 Copy invite link</button></div>' : ''}`;
  else pop.innerHTML = `<button class="nx-x" data-a="close" aria-label="Close">✕</button><b>📞 Call with room ${esc(cur.room)}</b>
    <p class="nx-mut">${inCall.length ? `${inCall.map(x => esc(x.n || 'Someone')).join(', ')} ${inCall.length > 1 ? 'are' : 'is'} in the call.` : 'Start a voice call with everyone in this room.'}
    Calls go straight between players (up to 8) and need the internet; some school or work networks block them.</p>
    ${off ? '<p class="nx-mut"><b>You’re offline.</b></p>' : inCall.length >= 8 ? '<p class="nx-mut"><b>The call is full (8 people).</b></p>'
    : '<div class="nx-row"><button class="nx-b p" data-v="voice">📞 Join the call</button></div><p class="nx-mut" style="margin:6px 0 0">In the call you can share your game screen. Cameras are never used.</p>'}`;
  placePop() }
async function joinCall(video) { if (!cur || !callCh) return; if (!callMod) callMod = await import(ROOT + 'nx/call.js');
  const r = await callCh.ready; if (r !== 'ok') return note('Couldn’t reach the call service — check your internet.');
  callMod.join(callCh, { me: TAB, name: (prof && prof.name) || cur.name || 'Player', pic: myPic(), video, root: ROOT, onChange: paintDock });
  callMod.presence(inCall) }

export function boot() { if (prof) { start(); dbSync() } const hash0 = location.hash;
  // coming back from an email link: finish signing in, or choose a new password
  if (/access_token=|type=recovery|error_description=/.test(location.hash)) (async () => { const A = await auth(); if (!A) return;
    let done = false;   // the library may report the link's session as SIGNED_IN / PASSWORD_RECOVERY, or as INITIAL_SESSION if it read it first
    A.onAuthStateChange((ev, s) => { if (done || !s || !s.user) return;
      if (ev === 'PASSWORD_RECOVERY' || (ev === 'INITIAL_SESSION' && /type=recovery/.test(hash0))) { done = true; adopt(s.user); openAccount(); recover() }
      else if ((ev === 'SIGNED_IN' || ev === 'INITIAL_SESSION') && !(prof && prof.acct && prof.acct.email === s.user.email)) { done = true; adopt(s.user); note('✅ Your email is confirmed — you’re signed in.') } });
    if (/error_description=/.test(location.hash)) note('That email link has expired — ask for a new one.') })()
  else if (prof && prof.acct && !LOCAL && navigator.onLine) (async () => { const A = await auth(); if (!A) return; const { data } = await A.getSession(); if (data && data.session) adopt(data.session.user) })() }
let recovering = false;   // the new-password form stays up until it's saved or closed
function recover() { recovering = true; const pn = ov.querySelector('.nx-pn'); pn.innerHTML = `<h2>🔑 Choose a new password</h2><input id="nxNew" type="password" placeholder="New password (6 or more letters)" autocomplete="new-password">
  <div class="nx-row"><button class="nx-b p" id="nxSetPw">Save password</button></div><div class="nx-msg"></div>`;
  pn.querySelector('#nxSetPw').onclick = async () => { const pw = pn.querySelector('#nxNew').value; if (pw.length < 6) return say('The password needs 6 or more letters.');
    const A = await auth(); const { data, error } = await A.updateUser({ password: pw }); if (error) return say('Couldn’t save it: ' + error.message);
    recovering = false; adopt(data.user); history.replaceState(null, '', location.pathname + location.search); paint(); note('✅ New password saved.') } }

/* ---------- for the website's own pages (nx/views.js) and My Rooms (nx/rooms.js) ---------- */
export const api = { get prof() { return prof }, emailCode, friends, save, store, newCode, cleanName, nameProblem, myPic, normCode, CODE_RE, PICS, esc, note, copy, auth, adopt,
  rude, readMove, moveData, publicData, allowOf, dbSync, cleanBio, cleanAvatar, ALLOW, invite, invLabel, canInvite, safeUrl, h32, restart, stop, TAB, ROOT, LOCAL, channel, onlineCount,
  get started() { return started }, myCode: () => prof && prof.code };
export async function view(el, name, arg) { const m = await import(ROOT + 'nx/views.js'); return m.view(el, name, arg) }
