// The website's own pages for the social features: Profile, Friends, Invite Friends and the privacy rows in Settings.
// They use the same profile and friends as every game (nx/social.js); My Rooms lives in nx/rooms.js.
import { api as A } from './social.js';
import * as PF from './profile.js';
const esc = A.esc, NX = window.NX, ROOT = A.ROOT;
let cur = null, tab = 'quick', msg = '', msgOk = false, emode = 'signup';   // emode: the Email tab signs you up, or back in

export async function view(el, name, arg) {
  if (name === 'room' && arg && arg.startsWith('view/')) return PF.roomView(el, arg.slice(5));
  if (name === 'rooms' || name === 'room' || name === 'meet') { const m = await import(ROOT + 'nx/rooms.js'); return m.view(el, name, arg) }
  cur = { el, name, arg }; if (name !== 'settings') msg = ''; if (name === 'profile') PF.enter(arg || ''); draw() }
// a friend came online, someone followed you…: draw again, keeping what's being typed
NX.socialChanged = () => { if (cur && document.body.contains(cur.el)) draw(true); if (window.NX_roomsChanged) window.NX_roomsChanged() };
function draw(keepInputs) { const { el, name } = cur, keep = {}, f = document.activeElement && el.contains(document.activeElement) ? document.activeElement.id : '';
  if (keepInputs) el.querySelectorAll('input[id],textarea[id]').forEach(i => { if (!i.readOnly) keep[i.id] = i.value });
  el.innerHTML = name === 'settings' ? settings() : name === 'profile' ? profile() : name === 'friends' ? friends() : name === 'invite' ? invite() : '';
  for (const id in keep) { const i = el.querySelector('#' + id); if (i && keep[id]) i.value = keep[id] } if (f) { const i = el.querySelector('#' + f); if (i) i.focus() }
  if (!el.dataset.wired) { el.dataset.wired = '1'; el.addEventListener('click', click); el.addEventListener('input', e => { if (cur.name === 'profile') PF.input(e) }); el.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.dataset.enter) { e.preventDefault(); act(e.target.dataset.enter) } }) } }
const say = (t, ok) => { msg = t; msgOk = !!ok; const m = cur && cur.el.querySelector('[data-msg]'); if (m) { m.textContent = t; m.style.color = ok ? 'var(--good)' : 'var(--danger)' } };
const msgBox = () => `<p data-msg role="status" style="min-height:20px;margin:10px 0 0;font-size:14px;color:${msgOk ? 'var(--good)' : 'var(--danger)'}">${esc(msg)}</p>`;
const P = () => A.prof;
const PERSON = '<svg viewBox="0 0 24 24" style="width:30px;height:30px;fill:none;stroke:currentColor;stroke-width:1.7"><circle cx="12" cy="8.5" r="3.7"/><path d="M4.5 20c1.2-3.8 4-5.6 7.5-5.6s6.3 1.8 7.5 5.6"/></svg>';
const avatar = (big) => `<div style="width:${big ? 64 : 42}px;height:${big ? 64 : 42}px;border-radius:50%;display:grid;place-items:center;background:var(--raise);border:1px solid var(--line);color:var(--accent);flex:none">${PERSON}</div>`;
const pic = p => `<div style="width:42px;height:42px;border-radius:50%;display:grid;place-items:center;background:var(--raise);border:1px solid var(--line);font-size:22px;flex:none">${esc(p || '👤')}</div>`;
const stats = (items) => `<div style="display:flex;gap:22px;flex-wrap:wrap;margin-top:10px">${items.map(([n, t, go]) => `<${go ? `button data-go="${go}" style="border:0;background:none;padding:0;text-align:left"` : 'div'}><b style="font-size:20px;display:block">${n}</b><small class="muted">${t}</small></${go ? 'button' : 'div'}>`).join('')}</div>`;
const guestCard = (what) => `<div class="card" style="text-align:center;padding:34px 20px">${avatar(true).replace('display:grid', 'display:grid;margin:0 auto 12px')}
  <h2>You're playing as a guest</h2><p class="muted" style="max-width:460px;margin:8px auto 18px">${what} Guests can play every game, and can't be found by name. A profile is free and optional.</p>
  <button class="btn p" data-go="profile">Create a profile</button></div>`;

/* ---------- Settings → Privacy and invites ---------- */
function settings() { const p = P();
  if (!p) return `<div class="row"><div class="t"><b>Playing as a guest</b><small>Nobody can find you by name, and nobody can invite you. Create a profile to follow friends, join rooms and choose who can invite you.</small></div><button class="btn s" data-go="profile">Profile</button></div>`;
  return `<div class="row"><div class="t"><b>Who can invite me</b><small>Every invite asks you first. People who can't invite you see it on their Invite button, and nothing is sent.</small></div></div>
    <div class="seg" role="group" aria-label="Who can invite me" style="flex-wrap:wrap;margin-bottom:6px">${[['all', 'Anyone with my code'], ['follows', 'People I follow'], ['none', 'Nobody']].map(([k, t]) => `<button data-allow="${k}" aria-pressed="${A.allowOf() === k}">${t}</button>`).join('')}</div>
    <div class="row"><div class="t"><b>Who can see me online</b><small>Only people who know your friend code. Give it only to friends.</small></div></div>` }

/* ---------- Profile ---------- */
function profile() { const p = P();
  if (!p && cur.arg) return `<h1>Profile</h1>${guestCard('Seeing other players\' profiles needs a profile of your own.')}`;
  if (!p) { const off = !navigator.onLine;
    return `<h1>Profile</h1><p class="lead">You're playing as a guest: every game works, and nobody can find you by name. A profile gives you a friend code so you can follow friends, join rooms and receive invites.</p>
    <div class="cols"><div class="card"><div style="display:flex;gap:14px;align-items:center;margin-bottom:14px">${avatar(true)}<div><h2>Guest</h2><small class="muted">Your games, coins and favorites are kept on this device.</small></div></div>
      <div class="seg" role="tablist" aria-label="How to sign in" style="width:100%;display:flex">${[['quick', 'Quick profile'], ['email', 'Email'], ['code', 'Other device']].map(([k, t]) => `<button style="flex:1" data-tab="${k}" aria-pressed="${tab === k}">${t}</button>`).join('')}</div>
      <div style="margin-top:14px">${tab === 'quick' ? `<p class="muted" style="margin:0 0 10px">Just a name, no password. It lives on this device, and you can move it to another one later.</p>
        <input class="f" id="vName" maxlength="20" placeholder="Your name" autocomplete="nickname" data-enter="quick"><div style="margin-top:12px"><button class="btn p" data-act="quick">Create my profile</button></div>`
      : tab === 'email' ? emailTab(off)
      : `<p class="muted" style="margin:0 0 10px">Paste the sign-in code from your other device (Profile → Move to another device).</p><textarea class="f" id="vPaste" rows="3" placeholder="NXP-…" style="font-family:ui-monospace,monospace;font-size:12px"></textarea>
        <div style="margin-top:12px"><button class="btn p" data-act="paste">Sign in</button></div>`}${msgBox()}</div></div>
      <div class="card" id="voiceCard"><h3>My call voice</h3><p class="muted" style="margin:0 0 12px;font-size:14px">In calls with friends you talk with push-to-talk, in a voice you choose. Calls need a profile, so the voice list appears here as soon as you create one: type a name above and tap <b>Create my profile</b>.</p>
        <button class="btn s" data-act="voiceprof">Create a profile to choose a voice</button></div>
      ${helpCard()}</div>` }
  return PF.html(cur.el, () => draw(true), cur.arg || '', `<div class="card"><h3>Friend code and account</h3>
    <div class="row" style="border-top:0"><div class="t"><b>Your friend code</b><small>Give it to friends so they can follow you. It isn't shown on your profile.</small></div><span style="font:800 17px ui-monospace,monospace;letter-spacing:.05em;color:var(--accent)">${esc(p.code)}</span><button class="btn s" data-act="copycode">Copy</button></div>
    <div class="row"><div class="t"><b>${p.acct ? 'Your account' : 'Move to another device'}</b><small>${p.acct ? 'Signed in as ' + esc(p.acct.email) + '. Your profile follows you to every device you sign in on.' : 'Get a sign-in code to paste on your other device.'}</small></div>${p.acct ? '' : '<button class="btn s" data-act="move">Get the code</button>'}</div>
    <div id="vMove"></div>
    <div class="row"><div class="t"><b>Sign out</b><small>${p.acct ? 'Your profile stays on your account.' : 'Your quick profile is removed from this device. Copy its sign-in code first to keep it.'}</small></div><button class="btn s" data-act="signout">Sign out</button></div>
    ${msgBox()}</div>
  ${voiceCard(p)}
  ${helpCard()}`) }
// the AI voice you speak with in Meeting Room calls (ElevenLabs, through the site's /api/voice); nothing is chosen for you
let VO = null;   // null: not asked yet; [] : none available; [{id,name}]
let VOK = false;
function voiceCard(p) { if (VO === null) { VO = 'loading'; fetch(ROOT + 'api/voice', { cache: 'no-store' }).then(r => r.ok ? r.json() : null).catch(() => null)
    .then(j => { VO = j && Array.isArray(j.voices) ? j.voices : []; VOK = !!(j && j.ok); if (cur && cur.name === 'profile') draw(true) }) }
  const v = p.voice, list = Array.isArray(VO) ? VO : [];
  return `<div class="card" id="voiceCard"><h3>My call voice</h3><p class="muted" style="margin:0 0 12px;font-size:14px">In Meeting Room calls you talk with push-to-talk, and the room hears you in this voice.</p>
    <p style="margin:0 0 10px"><b>${v ? (v.id === 'own' ? 'Your own voice' : esc(v.name)) : 'Not chosen yet'}</b></p>
    ${VO === 'loading' ? '<p class="muted">Loading the voices…</p>' : `<div style="display:flex;gap:8px;flex-wrap:wrap"><select class="f" id="vVoice" style="flex:1;min-width:180px"><option value="">Choose a voice…</option>${list.map(x => `<option value="${esc(x.id)}" ${v && v.id === x.id ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}<option value="own" ${v && v.id === 'own' ? 'selected' : ''}>My own voice (no AI)</option></select>
      <button class="btn s" data-act="hearvoice">▶ Hear it</button><button class="btn s p" data-act="savevoice">Save</button></div>
      ${!list.length ? '<p class="muted" style="font-size:13px;margin:8px 0 0">The AI voices couldn\'t load (you may be offline). You can still choose your own voice.</p>' : VOK ? '' : '<p class="muted" style="font-size:13px;margin:8px 0 0">You can choose and save a voice now. It starts speaking in calls as soon as Nexellant\'s AI voice service is switched on; until then the room hears your own voice.</p>'}`}</div>` }
const helpCard = () => `<div class="card"><h3>Help</h3><p class="muted" style="margin:0 0 12px">How to use Nexellant, and an assistant that answers your questions about it.</p>
  <div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn" data-go="help">Open Help</button><button class="btn g" data-go="settings">Settings</button></div></div>`;

/* ---------- Friends ---------- */
// the public ids of the people you follow, to open their profiles (from the profile database)
let pids = null, pidsAt = 0, pidsT = 0;
function loadPids() { const p = P(), all = pids && p.follows.every(f => pids[f.code]); const wait = (all ? 60e3 : 4e3) - (Date.now() - pidsAt);
  if (wait > 0) { if (!all) { clearTimeout(pidsT); pidsT = setTimeout(() => { if (cur && cur.name === 'friends') draw(true) }, wait + 50) } return } pidsAt = Date.now();
  import(ROOT + 'nx/db.js').then(m => m.call('nx_follows')).then(list => { pids = {}; for (const x of list || []) pids[x.code] = x.pid; if (cur && cur.name === 'friends') draw(true) }, () => {}) }
function friends() { if (P()) loadPids(); const p = P(), want = cur.arg && cur.arg.startsWith('follow/') ? A.normCode(cur.arg.slice(7)) : '';
  if (!p) return `<h1>Friends</h1><p class="lead">Follow friends to see when they're online and what they're playing, and join their rooms.</p>
    ${want ? `<div class="card" style="margin-bottom:18px"><b>A friend shared their code with you: <span style="color:var(--accent);font-family:ui-monospace,monospace">${esc(want)}</span></b><p class="muted" style="margin:6px 0 0">Create a profile, then come back here to follow them.</p></div>` : ''}${guestCard('Friends need a profile.')}`;
  const already = want && p.follows.some(f => f.code === want);
  const list = p.follows.map(f => { const s = A.friends.get(f.code) || {}, on = !!s.online, room = s.r && s.u;
    return `<div class="row">${pic(s.p)}<div class="t"><b>${esc(s.n || f.name)}</b><small><span style="display:inline-block;width:8px;height:8px;border-radius:50%;margin-right:6px;background:${on ? 'var(--good)' : 'var(--muted)'};opacity:${on ? 1 : .5}"></span>${!navigator.onLine ? 'Offline here' : on ? (s.g ? `Playing ${esc(s.g)}` : 'Online') : 'Offline'} · Following ${on ? s.fl : f.fl || 0} · Followers ${on ? s.fr : f.fr || 0}</small></div>
      ${on && room ? `<button class="btn s p" data-join="${esc(f.code)}">Join</button>` : ''}${pids && pids[f.code] ? `<button class="btn s" data-go="profile/${esc(pids[f.code])}">Profile</button>` : ''}<button class="btn s g" data-unf="${esc(f.code)}" aria-label="Unfollow ${esc(f.name)}">Unfollow</button></div>` }).join('');
  const fol = (p.followers || []).map(f => `<div class="row">${pic('👤')}<div class="t"><b>${esc(f.name)}</b><small>Follows you${f.at ? ' · since ' + new Date(f.at).toLocaleDateString() : ''}</small></div></div>`).join('');
  return `<h1>Friends</h1><p class="lead">See who's online and what they're playing. To invite friends, open <b>Invite Friends</b> or one of your rooms.</p>
  ${stats([[p.follows.length, 'Following'], [(p.followers || []).length, 'Followers'], [A.onlineCount(), 'Online now']])}
  ${want && want !== p.code && !already ? `<div class="card" style="margin-top:18px;border-color:color-mix(in srgb,var(--accent) 50%,var(--line))"><b>Follow <span style="color:var(--accent);font-family:ui-monospace,monospace">${esc(want)}</span>?</b><p class="muted" style="margin:6px 0 12px">A friend shared their code with you. Following them shows you when they're online.</p><button class="btn p" data-followcode="${esc(want)}">Follow</button></div>` : ''}
  <div class="cols" style="margin-top:22px"><div class="card"><h3>Follow a friend</h3><p class="muted" style="margin:0 0 10px;font-size:14px">Type their friend code. You can follow up to 50 friends.</p>
    <div style="display:flex;gap:8px"><input class="f" id="vFollow" placeholder="NX-7Q4K-M2" autocomplete="off" data-enter="follow" style="font-family:ui-monospace,monospace"><button class="btn p" data-act="follow">Follow</button></div>${msgBox()}
    <h3 style="margin-top:18px">Following (${p.follows.length})</h3><div class="list">${list || '<div class="empty">You don\'t follow anyone yet.</div>'}</div></div>
  <div class="card"><h3>Followers (${(p.followers || []).length})</h3><p class="muted" style="margin:0 0 6px;font-size:14px">People who follow you appear here when you're both online. You see their name, never their code.</p>
    <div class="list">${fol || '<div class="empty">No followers yet. Share your friend code from Invite Friends.</div>'}</div></div></div>` }

/* ---------- Invite Friends ---------- */
function invite() { const p = P();
  if (!p) return `<h1>Invite Friends</h1><p class="lead">Bring your friends to Nexellant and into your rooms.</p>${guestCard('Inviting friends needs a profile.')}`;
  const link = ROOT + '#/friends/follow/' + p.code, rooms = p.rooms || [];
  return `<h1>Invite Friends</h1><p class="lead">Share your friend code so friends can follow you, or invite them into one of your rooms.</p>
  <div class="cols"><div class="card"><h3>Your friend code</h3><div style="font:800 26px ui-monospace,monospace;letter-spacing:.06em;color:var(--accent);margin:6px 0 12px">${esc(p.code)}</div>
    <div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn p" data-act="share">Share a link</button><button class="btn" data-act="copycode">Copy code</button><button class="btn g" data-act="copylink">Copy link</button></div>
    <p class="muted" style="margin:12px 0 0;font-size:14px">The link opens Nexellant with your code ready to follow. Only share it with people you know.</p></div>
  <div class="card"><h3>Invite into a room</h3><p class="muted" style="margin:0 0 10px;font-size:14px">Open a room and tap <b>Invite</b> next to a friend who's online. They're asked first, and only people who allow your invites can be invited.</p>
    <div class="list">${rooms.length ? rooms.map(r => `<div class="row"><div style="font-size:26px;width:42px;text-align:center">${esc(r.icon || '🎮')}</div><div class="t"><b>${esc(r.name)}</b><small>${(r.members || []).length} of ${r.size || 10} members</small></div><button class="btn s" data-go="room/${esc(r.id)}">Open</button></div>`).join('')
      : '<div class="empty" style="padding:16px">No rooms yet.<div style="margin-top:10px"><button class="btn s" data-go="rooms">Create a room</button></div></div>'}</div></div>
  <div class="card"><h3>How invites work</h3><ul class="muted" style="margin:0;padding-left:18px;line-height:1.8;font-size:14px"><li>An invite is a question: your friend chooses Accept or Decline.</li><li>Friends choose who may invite them: anyone with their code, only people they follow, or nobody. Your Invite button shows it before anything is sent.</li><li>Guests can't be invited or found.</li></ul></div></div>` }

/* ---------- what the buttons do ---------- */
function click(e) { const b = e.target.closest('button'); if (!b) return;
  if (cur.name === 'profile' && b.closest('[data-pf],[data-pfav],[data-pfdel],[data-pfrx],[data-pfmod],[data-pfroom],[data-pflock]')) return PF.click(e);
  if (b.dataset.tab) { tab = b.dataset.tab; msg = ''; return draw() }
  if (b.dataset.act) return act(b.dataset.act);
  if (b.dataset.allow) { A.save({ ...P(), allow: b.dataset.allow }); NX.note(b.dataset.allow === 'none' ? 'Invites are off.' : 'Saved.'); return draw() }
  if (b.dataset.unf) { const f = P().follows.find(x => x.code === b.dataset.unf); if (!confirm(`Unfollow ${f ? f.name : 'them'}?`)) return; A.save({ ...P(), follows: P().follows.filter(x => x.code !== b.dataset.unf) }); return draw() }
  if (b.dataset.join) { const s = A.friends.get(b.dataset.join); if (s && A.safeUrl(s.u)) location.href = s.u; return }
  if (b.dataset.followcode) return follow(b.dataset.followcode) }
function follow(raw) { const p = P(), c = A.normCode(raw); if (!c) return say('A friend code looks like NX-7Q4K-M2.'); if (c === p.code) return say('That\'s your own code!');
  if (p.follows.some(f => f.code === c)) return say('You already follow them.'); if (p.follows.length >= 50) return say('You can follow up to 50 friends.');
  A.save({ ...p, follows: [...p.follows, { code: c, name: c, fl: 0, fr: 0 }] }); msg = 'Following! You\'ll see them here when they\'re online.'; msgOk = true;
  if (cur.arg) { history.replaceState(null, '', '#/friends'); cur.arg = '' } draw(); const i = cur.el.querySelector('#vFollow'); if (i) i.value = '' }
// Email: sign up (or back in) with a code Nexellant emails you. No password, so no phone or browser password manager.
const NOFILL = 'autocomplete="off" autocapitalize="none" autocorrect="off" spellcheck="false" data-1p-ignore data-lpignore="true"';
function emailTab(off) { const pe = A.emailCode.pending, dis = off ? 'disabled' : '';
  if (pe) return `<p class="muted" style="margin:0 0 10px">We emailed a Nexellant code to <b>${A.esc(pe.email)}</b>. Type it here to ${pe.signup ? 'finish signing up' : 'sign in'}. (No email? Look in your spam folder.)</p>
    <input class="f" id="vOtp" inputmode="numeric" maxlength="10" placeholder="Type the code" ${NOFILL} data-enter="otp" style="font-family:ui-monospace,monospace;letter-spacing:.12em;font-size:18px">
    <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px"><button class="btn p" data-act="otp" ${dis}>${pe.signup ? 'Finish signing up' : 'Sign in'}</button><button class="btn" data-act="resend" ${dis}>Send a new code</button><button class="btn g s" data-act="newemail">Use another email</button></div>`;
  const up = emode === 'signup';
  return `<p class="muted" style="margin:0 0 10px">${up ? 'Sign up with your email. Nexellant sends you a code, so there\'s no password to remember.' : 'Welcome back! Nexellant emails you a code to sign in.'} Your profile is kept on your account, so it follows you to every device.${off ? ' <b>You need the internet for this.</b>' : ''}</p>
    <div style="display:grid;gap:8px"><input class="f" id="vEmail" type="email" inputmode="email" placeholder="Email" ${NOFILL} data-enter="${up ? 'signup' : 'signin'}">${up ? '<input class="f" id="vName" maxlength="20" placeholder="Your name" autocomplete="off" data-enter="signup">' : ''}</div>
    <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px;align-items:center">${up ? `<button class="btn p" data-act="signup" ${dis}>Sign up</button><button class="btn g s" data-act="emode">I already have an account</button>`
      : `<button class="btn p" data-act="signin" ${dis}>Email me a code</button><button class="btn g s" data-act="emode">New here? Sign up</button>`}</div>` }
async function act(a) { const v = id => (cur.el.querySelector('#' + id) || {}).value || '', p = P();
  if (a === 'pfsave') { const b = cur.el.querySelector('[data-pf="save"]'); if (b) b.click(); return }
  if (a === 'quick') { const n = A.cleanName(v('vName')), pr = A.nameProblem(n); if (pr) return say(pr);
    A.store({ code: A.newCode(), name: n, follows: [], followers: [], rooms: [], acct: null }); A.restart(); msg = ''; draw(); return NX.note(`👋 Hi ${n}! Your friend code is ${P().code}.`) }
  if (a === 'emode') { emode = emode === 'signup' ? 'signin' : 'signup'; msg = ''; return draw() }
  if (a === 'newemail') { A.emailCode.clear(); msg = ''; return draw() }
  if (a === 'signin' || a === 'signup' || a === 'resend') { const pe = A.emailCode.pending, up = a === 'resend' ? !!(pe && pe.signup) : a === 'signup', email = a === 'resend' ? (pe ? pe.email : '') : v('vEmail').trim();
    if (!A.emailCode.okEmail(email)) return say('Type your email address.');
    let nx = a === 'resend' && pe ? pe.nx : null; if (up && !nx) { const n = A.cleanName(v('vName')) || (p && p.name) || '', np = A.nameProblem(n); if (np) return say(np);
      nx = A.publicData({ ...(p || { code: A.newCode(), follows: [], followers: [], rooms: [] }), name: n }) }
    say('Sending your code…', true); const err = await A.emailCode.send(email, up, nx); if (err) return say(err);
    msg = ''; draw(); return say(`Code sent to ${email}. It works for one hour.`, true) }
  if (a === 'otp') { say('Checking…', true); const r = await A.emailCode.check(v('vOtp')); if (r.error) return say(r.error);
    msg = ''; draw(); return NX.note(r.signup ? '✅ You\'re signed up! Your profile is on your Nexellant account now.' : '✅ Signed in.') }
  if (a === 'paste') { const pr = A.readMove(v('vPaste')); if (!pr) return say('That code doesn\'t look right — copy all of it again.'); A.store({ followers: [], rooms: [], ...pr }); A.restart(); msg = ''; draw(); return NX.note(`👋 Welcome back, ${pr.name}.`) }
  if (a === 'copycode') return A.copy(p.code, 'Friend code copied.');
  if (a === 'copylink') return A.copy(ROOT + '#/friends/follow/' + p.code, 'Link copied — send it to a friend.');
  if (a === 'share') { const url = ROOT + '#/friends/follow/' + p.code; if (navigator.share) { try { await navigator.share({ title: 'Follow me on Nexellant', text: `Follow me on Nexellant: my friend code is ${p.code}.`, url }) } catch (_) {} return } return A.copy(url, 'Link copied — send it to a friend.') }
  if (a === 'follow') return follow(v('vFollow'));
  if (a === 'voiceprof') { tab = 'quick'; draw(true); setTimeout(() => { const n = cur.el.querySelector('#vName'); if (n) { n.scrollIntoView({ block: 'center' }); n.focus() } }, 30); return }
  if (a === 'savevoice' || a === 'hearvoice') { const sel = cur.el.querySelector('#vVoice'), id = sel && sel.value; if (!id) return NX.note('Choose a voice first.', true);
    const name = id === 'own' ? 'My own voice' : (Array.isArray(VO) && (VO.find(x => x.id === id) || {}).name) || 'Voice';
    if (a === 'savevoice') { A.save({ ...P(), voice: { id, name } }); draw(true); return NX.note(`🗣️ Your call voice: ${id === 'own' ? 'your own voice' : name}.`) }
    if (id === 'own') return NX.note('That\'s your own voice — no AI.');
    try { const r = await fetch(ROOT + 'api/voice', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text: `Hi, it's ${P().name}. This is my Nexellant voice.`, voice: id }) });
      if (!r.ok) throw new Error((await r.json().catch(() => ({}))).error || 'The voice didn\'t answer.'); new Audio(URL.createObjectURL(await r.blob())).play() } catch (e) { NX.note(e.message || 'The voice didn\'t answer.', true) } return }
  if (a === 'rename') { const n = A.cleanName(v('vName')), pr = A.nameProblem(n); if (pr) return say(pr); A.save({ ...p, name: n }); msg = 'Name saved.'; msgOk = true; return draw() }
  if (a === 'move') { const code = 'NXP-' + btoa(unescape(encodeURIComponent(JSON.stringify(A.moveData(p))))).replace(/=+$/, '');
    cur.el.querySelector('#vMove').innerHTML = `<p class="muted" style="font-size:14px">On your other device, open Nexellant → Profile → Other device, and paste this. Keep it private: it is your profile.</p><textarea class="f" readonly rows="3" style="font-family:ui-monospace,monospace;font-size:12px">${code}</textarea><div style="margin-top:8px"><button class="btn s" data-act="copymove">Copy</button></div>`;
    cur.el.querySelector('#vMove').dataset.code = code; return }
  if (a === 'copymove') return A.copy(cur.el.querySelector('#vMove').dataset.code, 'Move code copied.');
  if (a === 'signout') { if (!confirm(p.acct ? 'Sign out? Your profile stays on your account.' : 'Sign out? Your quick profile will be removed from this device — copy its sign-in code first if you want it back.')) return;
    if (p.acct) { const Au = await A.auth(); if (Au) await Au.signOut() } A.store(null); A.stop(); PF.reset(); tab = 'quick'; msg = ''; draw(); return NX.note('Signed out.') } }
