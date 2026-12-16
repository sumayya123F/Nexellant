// Sign up with email: Nexellant emails a code (no password, so no phone or browser password manager), on the Profile page
// and in the pop-up panel. Uses the site's local stand-in (?net=local), where the emailed code is always 246810.
// Needs the site on 8765 (python3 -m http.server 8765). Run: NODE_PATH=$(npm root -g) node tools/profiles/email-code-test.js
const { chromium, devices } = require('playwright');
const BASE = process.env.BASE || 'http://127.0.0.1:8765', SHOTS = process.env.SHOTS || require('os').tmpdir(), path = require('path');
let ok = 0, bad = 0; const t = (c, m) => { c ? ok++ : bad++; console.log((c ? 'PASS ' : 'FAIL ') + m) };
const W = ms => new Promise(r => setTimeout(r, ms));
(async () => { const b = await chromium.launch(); const ctx = await b.newContext({ ...devices['iPhone 13'], serviceWorkers: 'block' });
  await ctx.route(/supabase|cdnjs/, r => r.abort()); const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  p.on('dialog', d => d.accept());
  const msg = () => p.evaluate(() => (document.querySelector('[data-msg]') || {}).textContent || ''), prof = () => p.evaluate(() => JSON.parse(localStorage.getItem(NX.pkey) || 'null'));
  await p.goto(BASE + '/index.html?net=local#/profile'); await W(800);
  await p.click('[data-tab=email]'); await W(300);
  t(await p.isVisible('[data-act=signup].p') && /Sign up/.test(await p.textContent('[data-act=signup]')), 'the Email tab starts with Sign up as the main button');
  t((await p.$$('input[type=password]')).length === 0, 'there is no password box, so the phone has no password to offer');
  t(await p.getAttribute('#vEmail', 'autocomplete') === 'off', 'the email box asks the phone not to fill it in');
  await p.screenshot({ path: path.join(SHOTS, 'email-signup.png') });
  // sign up
  await p.fill('#vEmail', 'ann@example.com'); await p.click('[data-act=signup]'); await W(300);
  t(/name/i.test(await msg()), 'Sign up asks for a name first (' + (await msg()) + ')');
  await p.fill('#vName', 'Ann'); await p.click('[data-act=signup]'); await W(500);
  t(await p.isVisible('#vOtp') && /emailed a Nexellant code to ann@example.com/.test(await p.innerText('main') .catch(() => p.innerText('body'))), 'after Sign up: "We emailed a Nexellant code to ann@example.com" and a box for it');
  t((await p.$$('input[type=password]')).length === 0 && await p.getAttribute('#vOtp', 'autocomplete') === 'off', 'the code box is a plain Nexellant box (no password, no autofill)');
  await p.screenshot({ path: path.join(SHOTS, 'email-code.png') });
  await p.fill('#vOtp', '111111'); await p.click('[data-act=otp]'); await W(400);
  t(/isn't right/.test(await msg()) && !(await prof()), 'a wrong code is refused');
  await p.reload(); await W(800); await p.click('[data-tab=email]').catch(() => {}); await W(300);
  t(await p.isVisible('#vOtp'), 'after a reload the code box is still waiting');
  await p.fill('#vOtp', '246 810'); await p.click('[data-act=otp]'); await W(800);
  let pr = await prof(); t(pr && pr.name === 'Ann' && pr.acct && pr.acct.email === 'ann@example.com', 'the right code signs Ann up, with her name and email');
  const code = pr && pr.code;
  t(/signed up/i.test(await p.evaluate(() => document.body.innerText)), 'a note says you\'re signed up');
  // sign out, then back in with a new code
  await p.evaluate(() => { const b = document.querySelector('[data-act=signout]'); b && b.click() }); await W(600);
  t(!(await prof()), 'signed out');
  await p.click('[data-tab=email]'); await W(300); await p.click('[data-act=emode]'); await W(300);
  t(await p.isVisible('[data-act=signin]') && !(await p.isVisible('#vName')), '"I already have an account" shows just the email and "Email me a code"');
  await p.fill('#vEmail', 'nobody@example.com'); await p.click('[data-act=signin]'); await W(400);
  t(/no Nexellant account/.test(await msg()) && !(await p.isVisible('#vOtp')), 'an email with no account is told to sign up');
  await p.fill('#vEmail', 'ann@example.com'); await p.click('[data-act=signin]'); await W(500);
  t(await p.isVisible('#vOtp') && /Sign in/.test(await p.textContent('[data-act=otp]')), 'a code is sent to sign back in');
  await p.click('[data-act=resend]'); await W(400); t(/Code sent/.test(await msg()) && await p.isVisible('#vOtp'), 'Send a new code works');
  await p.fill('#vOtp', '246810'); await p.press('#vOtp', 'Enter'); await W(800);
  pr = await prof(); t(pr && pr.code === code && pr.name === 'Ann', 'signed back in: the same profile and friend code');
  // the pop-up panel
  await p.evaluate(() => { const b = document.querySelector('[data-act=signout]'); b && b.click() }); await W(600);
  await p.goto(BASE + '/index.html?net=local#/game/GRIDLOCK'); await W(800); await p.evaluate(() => NX.openAccount()); await W(800);
  t(/Sign up/.test(await p.textContent('.nx-pn h2')), 'the pop-up panel says Sign up');
  await p.click('.nx-pn [data-tab=email]'); await W(300);
  t(await p.isVisible('.nx-pn [data-a=signup].p') && (await p.$$('.nx-pn input[type=password]')).length === 0, 'its Email tab: Sign up first, no password box');
  await p.fill('#nxEmail', 'ben@example.com'); await p.fill('#nxName', 'Ben'); await p.click('.nx-pn [data-a=signup]'); await W(500);
  t(await p.isVisible('#nxOtp'), 'Sign up there shows the code box');
  await p.fill('#nxOtp', '246810'); await p.click('.nx-pn [data-a=otp]'); await W(800);
  pr = await prof(); t(pr && pr.name === 'Ben' && pr.acct && pr.acct.email === 'ben@example.com', 'the code signs Ben up from the pop-up panel');
  t(!errs.length, 'no page errors ' + errs.join(' | ').slice(0, 200));
  console.log(bad ? bad + ' FAILED, ' + ok + ' passed' : 'ALL ' + ok + ' PASS'); await b.close(); process.exit(bad ? 1 : 0) })();
