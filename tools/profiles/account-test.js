// Accounts like Duolingo's: a name, any email (even made up) and a password you make up; no emails, no codes. On the
// Profile page and in the pop-up panel. Uses the site's local stand-in for Supabase (?net=local).
// Needs the site on 8765 (python3 -m http.server 8765). Run: NODE_PATH=$(npm root -g) node tools/profiles/account-test.js
const { chromium, devices } = require('playwright');
const BASE = process.env.BASE || 'http://127.0.0.1:8765', SHOTS = process.env.SHOTS || require('os').tmpdir(), path = require('path');
let ok = 0, bad = 0; const t = (c, m) => { c ? ok++ : bad++; console.log((c ? 'PASS ' : 'FAIL ') + m) };
const W = ms => new Promise(r => setTimeout(r, ms));
(async () => { const b = await chromium.launch(); const ctx = await b.newContext({ ...devices['iPhone 13'], serviceWorkers: 'block' });
  await ctx.route(/supabase|cdnjs/, r => r.abort()); const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  p.on('dialog', d => d.accept());
  const msg = () => p.evaluate(() => (document.querySelector('[data-msg]') || {}).textContent || ''), prof = () => p.evaluate(() => JSON.parse(localStorage.getItem(NX.pkey) || 'null'));
  const signout = async () => { await p.evaluate(() => { const b = document.querySelector('[data-act=signout]'); b && b.click() }); await W(600) };
  await p.goto(BASE + '/index.html?net=local#/profile'); await W(800);
  const tabs = await p.$$eval('[data-tab]', x => x.map(b => b.textContent.trim()));
  t(tabs.join('|') === 'Sign up|Sign in|Other device', 'the tabs are Sign up, Sign in, Other device (' + tabs.join(', ') + ')');
  t(!/Quick profile/.test(await p.innerText('body')), 'there is no Quick profile any more');
  t(await p.isVisible('#vName') && await p.isVisible('#vEmail') && await p.isVisible('#vPw') && await p.isVisible('#vPw2'), 'Sign up asks for name, email, password and the password again');
  t(/doesn't have to be real|made-up/.test(await p.innerText('body')) && /can't send it to you/.test(await p.innerText('body')), 'it says the email can be made up, and to remember the password');
  t(await p.getAttribute('#vPw', 'autocomplete') === 'off', 'the password box asks the phone not to fill it in');
  await p.waitForSelector('#intro.out', { state: 'attached', timeout: 8000 }).catch(() => {}); await W(600); await p.screenshot({ path: path.join(SHOTS, 'account-signup.png') });
  // mistakes
  await p.fill('#vEmail', 'ann@made.up'); await p.fill('#vPw', 'tiger7'); await p.fill('#vPw2', 'tiger7'); await p.click('[data-act=signup]'); await W(300);
  t(/name/i.test(await msg()) && !(await prof()), 'no name: asks for a name (' + (await msg()) + ')');
  await p.fill('#vName', 'Ann'); await p.fill('#vEmail', 'ann'); await p.click('[data-act=signup]'); await W(300);
  t(/yourname@mail\.com/.test(await msg()), 'not an email: says what one looks like');
  await p.fill('#vEmail', 'ann@made.up'); await p.fill('#vPw', 'abc'); await p.fill('#vPw2', 'abc'); await p.click('[data-act=signup]'); await W(300);
  t(/6 or more/.test(await msg()) && !(await prof()), 'a short password is refused');
  await p.fill('#vPw', 'tiger7'); await p.fill('#vPw2', 'tiger8'); await p.click('[data-act=signup]'); await W(300);
  t(/aren't the same/.test(await msg()) && !(await prof()), 'two different passwords are refused');
  // "Confirm email" still on in Supabase: a plain-words note, no half-made profile
  await p.evaluate(() => localStorage.setItem('nx-fake-confirm', '1')); await p.fill('#vEmail', 'zed@made.up'); await p.fill('#vPw2', 'tiger7'); await p.click('[data-act=signup]'); await W(500);
  t(/Confirm email/.test(await msg()) && !(await prof()), 'with "Confirm email" still on, sign-up says so (' + (await msg()).slice(0, 60) + ')');
  await p.evaluate(() => localStorage.removeItem('nx-fake-confirm'));
  // sign up
  await p.fill('#vEmail', 'ann@made.up'); await p.fill('#vPw', 'tiger7'); await p.fill('#vPw2', 'tiger7'); await p.press('#vPw2', 'Enter'); await W(800);
  let pr = await prof(); t(pr && pr.name === 'Ann' && pr.acct && pr.acct.email === 'ann@made.up' && /^NX-/.test(pr.code), 'a made-up email and own password sign Ann up, with a friend code');
  const code = pr && pr.code;
  t(/signed up/i.test(await p.evaluate(() => document.body.innerText)), 'a note says you\'re signed up');
  t(await p.isVisible('#vNewPw') && /Signed in as ann@made\.up/.test(await p.innerText('body')), 'her Profile page shows the account and Change password');
  await p.fill('#vNewPw', 'lion99'); await p.click('[data-act=newpw]'); await W(400); t(/New password saved/.test(await msg()), 'Change password works');
  // sign out, then back in
  await signout(); t(!(await prof()), 'signed out');
  t(await p.isVisible('[data-act=signin]') && !(await p.isVisible('#vName')) && !(await p.isVisible('#vPw2')), 'after signing out, Sign in shows just email and password');
  await p.fill('#vEmail', 'ann@made.up'); await p.fill('#vPw', 'tiger7'); await p.click('[data-act=signin]'); await W(400);
  t(/isn't right/.test(await msg()) && !(await prof()), 'the old password no longer works');
  await p.fill('#vPw', 'lion99'); await p.click('[data-act=signin]'); await W(800);
  pr = await prof(); t(pr && pr.code === code && pr.name === 'Ann', 'signed back in with the new password: the same profile and friend code');
  await signout(); await p.click('[data-tab=signup]'); await W(200);
  await p.fill('#vName', 'Ann2'); await p.fill('#vEmail', 'ann@made.up'); await p.fill('#vPw', 'tiger7'); await p.fill('#vPw2', 'tiger7'); await p.click('[data-act=signup]'); await W(400);
  t(/already has a Nexellant account/.test(await msg()), 'signing up again with the same email says to sign in');
  // an older quick profile turns into an account
  await p.evaluate(() => { localStorage.setItem(NX.pkey, JSON.stringify({ code: 'NX-7Q4K-M2', name: 'Olly', follows: [{ code: 'NX-8R5T-W3', name: 'Pal' }], acct: null })) });
  await p.reload(); await W(900);
  t(await p.isVisible('[data-act=signup]') && /Turn it into an account/.test(await p.innerText('body')), 'an older quick profile is offered Turn it into an account');
  await p.fill('#vEmail', 'olly@made.up'); await p.fill('#vPw', 'otter5'); await p.fill('#vPw2', 'otter5'); await p.click('[data-act=signup]'); await W(800);
  pr = await prof(); t(pr && pr.code === 'NX-7Q4K-M2' && pr.name === 'Olly' && pr.acct && pr.acct.email === 'olly@made.up' && pr.follows.length === 1, 'it becomes an account with the same name, friend code and friends');
  // the pop-up panel
  await signout();
  await p.goto(BASE + '/index.html?net=local#/game/GRIDLOCK'); await W(800); await p.evaluate(() => NX.openAccount()); await W(800);
  const ptabs = await p.$$eval('.nx-pn [data-tab]', x => x.map(b => b.textContent.trim()));
  t(ptabs.join('|') === 'Sign up|Sign in|Other device' && await p.isVisible('#nxPw2'), 'the pop-up panel: Sign up · Sign in · Other device, with password boxes');
  await p.fill('#nxName', 'Ben'); await p.fill('#nxEmail', 'ben@made.up'); await p.fill('#nxPw', 'bear42'); await p.fill('#nxPw2', 'bear42'); await p.click('.nx-pn [data-a=signup]'); await W(800);
  pr = await prof(); t(pr && pr.name === 'Ben' && pr.acct && pr.acct.email === 'ben@made.up', 'Ben signs up from the pop-up panel');
  await p.screenshot({ path: path.join(SHOTS, 'account-panel.png') });
  await p.evaluate(() => { const b = document.querySelector('.nx-pn [data-a=signout]'); b && b.click() }); await W(600);
  t(!(await prof()) && await p.isVisible('.nx-pn [data-a=signin]'), 'signing out in the panel shows Sign in');
  await p.fill('#nxEmail', 'ann@made.up'); await p.fill('#nxPw', 'lion99'); await p.press('#nxPw', 'Enter'); await W(800);
  pr = await prof(); t(pr && pr.name === 'Ann' && pr.code === code, 'Ann signs in from the panel with Enter');
  t(!errs.length, 'no page errors ' + errs.join(' | ').slice(0, 200));
  console.log(bad ? bad + ' FAILED, ' + ok + ' passed' : 'ALL ' + ok + ' PASS'); await b.close(); process.exit(bad ? 1 : 0) })();
