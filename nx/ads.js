// Nexellant's own ads: they only ever show Nexellant's games and features — no other companies, no tracking, and they
// work offline. Short, clearly labelled, and never in the way (the owner's correction, December 2026):
//   banner(el)        one ad on the home page (no rotating)
//   slot(el)          a small strip in a game's menu (never during play), one per visit
//   between()         a small card in the corner after a round now and then; it never covers the game and goes by itself
//   hint(el, give)    in puzzle games: a short Nexellant ad for a free hint, a few times a day
//   reward()          retired: no more ads for bonus coins (kept so older pages don't break)
const NX = window.NX, ROOT = window.NX_ROOT;
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const HERE = (() => { const p = location.pathname; return /jambox/i.test(p) ? 'JAMBOX' : /nonotune/i.test(p) ? 'NONOTUNE' : /gridlock/i.test(p) ? 'GRIDLOCK' : /mind-vault/i.test(p) ? 'MINDVAULT' : /petalpop/i.test(p) ? 'PETALPOP' : /vyro/i.test(p) ? 'VYRO' : /uno/i.test(p) ? 'UNO' : /boat/i.test(p) ? 'BOAT' : 'HOME' })();
const standalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;

// the ads: [id, emoji, title, line, button, where it goes (a page, or an action), colours]
const ADS = [
  { id: 'JAMBOX', e: '🎤', t: 'JAMBOX', l: 'Make a song in minutes. Add an AI singer and turn it into a music video.', b: 'Make a song', u: 'games/jambox/index.html', c: ['#ff5d8f', '#8b5cf6'] },
  { id: 'NONOTUNE', e: '🎼', t: 'NONOTUNE', l: 'Picture puzzles that play a tune when you solve them. Race your friends.', b: 'Solve a tune', u: 'games/nonotune/index.html', c: ['#f2b544', '#d9577c'] },
  { id: 'GRIDLOCK', e: '🔵', t: 'GRIDLOCK', l: 'Roll a glossy ball through 3D mazes — or race up to 8 friends.', b: 'Roll in', u: 'games/gridlock/index.html', c: ['#38bdf8', '#4f46e5'] },
  { id: 'MINDVAULT', e: '🔐', t: 'MIND VAULT', l: 'Solve riddles, crack codes and open the vaults. Every mystery has a key.', b: 'Enter the vault', u: 'games/mind-vault/index.html', c: ['#21c7b6', '#6a5cff'] },
  { id: 'PETALPOP', e: '🌸', t: 'PetalPop', l: 'Match glossy flowers on hexagon, circle, diamond and cross boards. Grow a Pink Lotus.', b: 'Start matching', u: 'games/petalpop/index.html', c: ['#ff7eb0', '#7c3aed'] },
  { id: 'VYRO', e: '🌊', t: 'VYRO', l: 'Roll down a beach track, dodge the waves — or grab a board and surf them.', b: 'Start rolling', u: 'games/vyro/index.html', c: ['#ff8a5b', '#14a3b4'] },
  { id: 'UNO', e: '🃏', t: 'UNO', l: 'The classic card game: match colours and numbers, then shout UNO!', b: 'Deal me in', u: 'games/uno.html', c: ['#ef4444', '#f59e0b'] },
  { id: 'BOAT', e: '⛵', t: 'Boat Simulation', l: 'Take the wheel, sail the open water and explore.', b: 'Set sail', u: 'games/boat-simulation/index.html', c: ['#22c55e', '#0e7490'] },
  { id: 'FRIENDS', e: '👥', t: 'Play with friends', l: 'Get your friend code, follow friends, invite them to rooms and call while you play.', b: 'Get my code', a: 'friends', c: ['#a855f7', '#2563eb'] },
  { id: 'INSTALL', e: '📲', t: 'Nexellant works offline', l: 'Install it like an app: every game keeps working with no internet.', b: 'Install', a: 'install', c: ['#14b8a6', '#1e3a8a'] },
  { id: 'SOON', e: '✨', t: 'Coming soon to Nexellant', l: 'Chess, Ping Pong, Solitaire, The Kingdom of Shadows and more.', b: 'See all games', u: '', c: ['#64748b', '#312e81'] },
];
const pool = () => ADS.filter(a => a.id !== HERE && !(a.id === 'INSTALL' && standalone()) && !(a.id === 'FRIENDS' && NX.hasProfile && NX.hasProfile()));
let order = null, turn = 0;
function next() { const p = pool(); if (!order || order.length !== p.length) { order = p.slice().sort(() => Math.random() - .5); turn = 0 } return order[turn++ % order.length] }

function css() { if (document.getElementById('nxAdCss')) return; const s = document.createElement('style'); s.id = 'nxAdCss'; s.textContent = `
.nx-ad{--a:#ff5d8f;--b:#8b5cf6;position:relative;display:flex;align-items:center;gap:14px;border-radius:22px;padding:18px 18px 16px;color:#fff;
  background:radial-gradient(120% 140% at 0% 0%,var(--a),transparent 60%),linear-gradient(135deg,var(--a),var(--b));box-shadow:0 14px 40px #0005;
  font:15px/1.4 Inter,system-ui,-apple-system,Segoe UI,sans-serif;overflow:hidden;text-align:left;transition:background .5s}
.nx-ad .nx-ae{font-size:46px;line-height:1;flex:none;filter:drop-shadow(0 4px 10px #0004)}.nx-ad .nx-ab{flex:1;min-width:0}
.nx-ad b.nx-at{display:block;font-size:20px;font-weight:800;letter-spacing:.01em}.nx-ad .nx-al{display:block;opacity:.95;margin-top:2px}
.nx-ad .nx-ago{font:inherit;font-weight:700;border:1.5px solid #fffc;border-radius:12px;padding:9px 14px;background:#ffffff1f;color:#fff;cursor:pointer;white-space:nowrap;flex:none}
.nx-tag{position:absolute;right:10px;top:8px;font:800 10px/1 Inter,system-ui,sans-serif;letter-spacing:.06em;text-transform:uppercase;padding:3px 6px;border-radius:6px;background:#0005;color:#fff}
.nx-dots{position:absolute;left:0;right:0;bottom:6px;display:flex;justify-content:center;gap:5px}.nx-dots i{width:6px;height:6px;border-radius:50%;background:#fff6}.nx-dots i.on{background:#fff}
.nx-ad.sm{padding:10px 12px;gap:10px;border-radius:16px;font-size:13px}.nx-ad.sm .nx-ae{font-size:28px}.nx-ad.sm b.nx-at{font-size:15px}.nx-ad.sm .nx-ago{padding:7px 12px}
.nx-ad.sm .nx-tag{top:6px;right:10px;font-size:9px}
@media(max-width:520px){.nx-ad:not(.sm){flex-wrap:wrap;padding-bottom:22px}.nx-ad:not(.sm) .nx-ab{flex:1 1 calc(100% - 70px)}.nx-ad:not(.sm) .nx-ago{margin-left:60px}.nx-ad .nx-ae{font-size:38px}.nx-ad.sm .nx-al{display:none}}
.nx-adov .nx-ad .nx-ab{flex:none!important}.nx-adov .nx-ad .nx-ago{margin-left:0!important}.nx-adov .nx-ad .nx-ae{font-size:72px!important}
.nx-adov{position:fixed;inset:0;z-index:2147483150;background:#05060ce6;display:flex;align-items:center;justify-content:center;padding:16px;animation:nxAdIn .25s ease}
.nx-adov .nx-ad{flex-direction:column;text-align:center;width:min(420px,100%);padding:34px 22px 22px;gap:10px}.nx-adov .nx-ad .nx-ae{font-size:72px}
.nx-adov .nx-ad b.nx-at{font-size:26px}.nx-adov .nx-ad .nx-ago{margin:6px 0 0}
.nx-skip{position:absolute;right:14px;top:calc(14px + env(safe-area-inset-top));font:700 14px Inter,system-ui,sans-serif;color:#fff;background:#ffffff22;border:1px solid #ffffff44;border-radius:999px;padding:8px 14px;cursor:pointer}
.nx-skip:disabled{opacity:.6;cursor:default}
.nx-rw{display:flex;align-items:center;gap:10px;flex-wrap:wrap;font:600 14px Inter,system-ui,sans-serif}
.nx-rw button{font:inherit;font-weight:800;border:0;border-radius:999px;padding:9px 14px;background:linear-gradient(135deg,#ffd166,#f59e0b);color:#2a1a00;cursor:pointer}
.nx-rw button:disabled{opacity:.5;cursor:default}.nx-rw small{opacity:.75}
@keyframes nxAdIn{from{opacity:0}}
.nx-adc{position:fixed;right:max(12px,env(safe-area-inset-right));bottom:max(12px,env(safe-area-inset-bottom));z-index:2147483000;width:min(360px,calc(100vw - 24px));animation:nxAdUp .35s ease;transition:opacity .3s,transform .3s}
.nx-adc.out{opacity:0;transform:translateY(12px)}.nx-adc .nx-ad{padding:24px 40px 12px 12px}.nx-adc .nx-ad .nx-tag{right:40px;top:7px}
.nx-adx{position:absolute;right:8px;top:6px;width:24px;height:24px;border-radius:50%;border:0;background:#0006;color:#fff;font:700 12px/24px Inter,system-ui,sans-serif;cursor:pointer;z-index:1}
@keyframes nxAdUp{from{opacity:0;transform:translateY(14px)}}
.nx-hint{display:inline-flex;align-items:center;gap:8px;flex-wrap:wrap;font:600 13px Inter,system-ui,sans-serif}
.nx-hint button{font:inherit;font-weight:700;border:1px dashed #ffd166;border-radius:10px;padding:7px 11px;background:#ffd16614;color:inherit;cursor:pointer}
.nx-hint button:disabled{opacity:.5;cursor:default}.nx-hint small{opacity:.7}`; document.head.appendChild(s) }

function card(ad, small, tagText) { return `<div class="nx-ad${small ? ' sm' : ''}" style="--a:${ad.c[0]};--b:${ad.c[1]}" data-ad="${ad.id}"><span class="nx-tag">${tagText || 'Ad · Nexellant'}</span>
  <span class="nx-ae" aria-hidden="true">${ad.e}</span><span class="nx-ab"><b class="nx-at">${esc(ad.t)}</b><span class="nx-al">${esc(ad.l)}</span></span>
  <button class="nx-ago" data-go="${ad.id}">${esc(ad.b)}</button></div>` }

let installEvt = null;
addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEvt = e });
if (NX.installEvt) installEvt = NX.installEvt;
async function go(id) { const ad = ADS.find(a => a.id === id); if (!ad) return; count('click', id);
  if (ad.a === 'friends') return NX.openAccount && NX.openAccount();
  if (ad.a === 'install') { const ev = installEvt || NX.installEvt; if (ev) { ev.prompt(); try { await ev.userChoice } catch (_) {} installEvt = NX.installEvt = null; return }
    return alert('To install Nexellant: open your browser menu and choose "Install app" or "Add to Home Screen" (on iPhone: the Share button → Add to Home Screen).') }
  location.href = ROOT + (ad.u || '') }
// a tiny tally kept on this device only (nothing is sent anywhere): which ads were seen and tapped
function count(kind, id) { try { const k = 'nexellant-ads', o = JSON.parse(localStorage.getItem(k) || '{}'); o[kind] = o[kind] || {}; o[kind][id] = (o[kind][id] || 0) + 1; localStorage.setItem(k, JSON.stringify(o)) } catch (_) {} }
document.addEventListener('click', e => { const b = e.target.closest('.nx-ad [data-go]'); if (b) { e.preventDefault(); const ov = b.closest('.nx-adov'); if (ov) ov.remove(); go(b.dataset.go) } });

/* ---------- banner: one ad per visit to the page; it doesn't rotate or move ---------- */
export function banner(el) { if (!el || el.dataset.nxAd) return; el.dataset.nxAd = 'banner'; el.style.position = 'relative'; css();
  const ad = next(); count('seen', ad.id); el.innerHTML = card(ad, false) }

/* ---------- slot: a small strip in a menu; one ad, a new one only when the menu is drawn again ---------- */
export function slot(el) { if (!el) return; css(); const ad = next(); count('seen', ad.id); el.innerHTML = card(ad, true) }

/* ---------- between rounds: a card you can skip after 3 seconds; at most every 3rd round and 3 minutes apart ---------- */
export function between(opt) { opt = opt || {}; const k = 'nx-ad-between', now = Date.now(); let s;
  try { s = JSON.parse(sessionStorage.getItem(k) || 'null') } catch (_) {} s = s || { n: 0, last: 0, start: now };
  s.n++; const due = opt.force || (s.n % 4 === 0 && now - s.last > 300000 && now - s.start > 120000);
  if (due) s.last = now; sessionStorage.setItem(k, JSON.stringify(s)); if (!due || document.querySelector('.nx-adc')) return false;
  css(); const ad = next(); count('seen', ad.id);
  const c = document.createElement('div'); c.className = 'nx-adc'; c.setAttribute('role', 'complementary'); c.setAttribute('aria-label', 'Nexellant ad');
  c.innerHTML = card(ad, true) + '<button class="nx-adx" aria-label="Close the ad">✕</button>'; document.body.appendChild(c);
  const bye = () => { c.classList.add('out'); setTimeout(() => c.remove(), 300) }; c.querySelector('.nx-adx').onclick = bye; setTimeout(bye, 8000);
  return true }
function overlay(wait, onEnd) { css(); const ad = next(); count('seen', ad.id);
  const ov = document.createElement('div'); ov.className = 'nx-adov'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-label', 'Nexellant ad');
  ov.innerHTML = `<button class="nx-skip" disabled>${onEnd ? 'Wait' : 'Skip in'} ${wait}s</button>${card(ad, false)}${onEnd ? '<button class="nx-skip nx-no" style="top:auto;bottom:calc(18px + env(safe-area-inset-bottom));right:50%;transform:translateX(50%)">No thanks</button>' : ''}`;
  document.body.appendChild(ov); const no = ov.querySelector('.nx-no'); if (no) no.onclick = () => { clearInterval(t); ov.remove() };
  const skip = ov.querySelector('.nx-skip'); let left = wait;
  const t = setInterval(() => { left--; if (left > 0) { skip.textContent = `${onEnd ? 'Wait' : 'Skip in'} ${left}s`; return } clearInterval(t);
    if (onEnd) { skip.remove(); if (no) no.remove(); onEnd(ov) } else { skip.disabled = false; skip.textContent = 'Skip ✕' } }, 1000);
  skip.onclick = () => { if (!skip.disabled) ov.remove() };
  const key = e => { if (e.key === 'Escape' && !skip.disabled && skip.isConnected) { ov.remove(); removeEventListener('keydown', key) } }; addEventListener('keydown', key);
  return ov }

/* ---------- hint: a 4-second Nexellant ad for a free hint, in puzzle games, 3 times a day ---------- */
const HW = { perDay: 3, secs: 4 }, hwKey = 'nexellant-adhint';
const today = () => new Date().toISOString().slice(0, 10);
function hwLeft() { try { const o = JSON.parse(localStorage.getItem(hwKey) || '{}'); return o.d === today() ? Math.max(0, HW.perDay - (o.n || 0)) : HW.perDay } catch (_) { return HW.perDay } }
function hwUse() { localStorage.setItem(hwKey, JSON.stringify({ d: today(), n: HW.perDay - hwLeft() + 1 })) }
export function hint(el, give) { if (!el) return; css(); el.classList.add('nx-hint'); const n = hwLeft();
  el.innerHTML = n ? `<button>💡 Free hint</button><small>after a ${HW.secs}-second Nexellant ad · ${n} left today</small>` : '<small>No free hints left today.</small>';
  el.onclick = e => { if (!e.target.closest('button') || !hwLeft()) return;
    overlay(HW.secs, ov => { const b = document.createElement('button'); b.className = 'nx-skip'; b.textContent = 'Show my hint 💡'; ov.appendChild(b); b.focus();
      b.onclick = () => { ov.remove(); if (!hwLeft()) return hint(el, give); hwUse(); hint(el, give); if (give) give() } }) } }
// retired (owner: no ads for bonus coins); games still call it, so it just clears its spot
export function reward(el) { if (el) { el.innerHTML = ''; el.style.display = 'none' } }
