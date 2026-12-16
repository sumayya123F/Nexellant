// Nexellant nearby play: devices on the same Wi-Fi, or on one phone's hotspot, play together with no internet.
// They connect straight to each other (WebRTC data channels, no server). To pair, the guest scans the host's QR code
// and the host then scans the guest's. The host relays: guests only talk to the host, who passes messages on.
//
// const net = await NB.host({game, title, max, name, meta, onRoster, onMsg, onDrop})   // shows "add players" at once
// const net = await NB.join({game, title, name, meta, onRoster, onMsg, onDrop})        // null if cancelled
// net: {id, role, track(meta), send(ev, p), sendTo(id, ev, p), roster() → [{id, ...meta}], addPlayer(), leave()}
// sendTo: the host sends to one player only (say, their own cards); a guest's sendTo goes to the host only.
// Messages arrive as onMsg(ev, {...p, id: sender}). Same contract as the games' own local/online connections.
const ROOT = new URL('../', import.meta.url).href;
const uid = () => 'n' + Math.random().toString(36).slice(2, 10);
const PREFIX = 'NXN1:';
let jsqrP = null, qrP = null;
const loadScript = (src, test) => test() ? Promise.resolve() : new Promise((res, rej) => {
  const s = document.createElement('script'); s.src = ROOT + src; s.onload = () => res(); s.onerror = () => rej(new Error('load ' + src));
  document.head.appendChild(s) });
const loadQR = () => qrP || (qrP = loadScript('vendor/qrcode.js', () => !!window.qrcode));
const loadJsQR = () => jsqrP || (jsqrP = loadScript('vendor/jsqr.js', () => !!window.jsQR));

/* ---------- the code inside the QR: a trimmed connection offer/answer, packed small ---------- */
function trimSdp(sdp) {   // keep what's needed; drop TCP and IPv6 candidates (bigger codes, never needed on one Wi-Fi)
  return sdp.split(/\r?\n/).filter(l => l && !(l.startsWith('a=candidate') && (/ tcp /i.test(l) || /:[0-9a-f]*:/i.test(l.split(' ')[4] || '')))
    && !/^a=(extmap-allow-mixed|msid-semantic|ice-options)/.test(l)).join('\r\n') + '\r\n' }
async function pack(obj) {
  const bytes = new TextEncoder().encode(JSON.stringify(obj));
  let out = bytes;
  if (window.CompressionStream) { const s = new Blob([bytes]).stream().pipeThrough(new CompressionStream('deflate-raw'));
    out = new Uint8Array(await new Response(s).arrayBuffer()); }
  let bin = ''; for (const b of out) bin += String.fromCharCode(b);
  return PREFIX + (window.CompressionStream ? 'z' : 'j') + btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '') }
async function unpack(text) {
  text = String(text || '').trim(); if (!text.startsWith(PREFIX)) throw new Error('not ours');
  const kind = text[PREFIX.length], b64 = text.slice(PREFIX.length + 1).replace(/-/g, '+').replace(/_/g, '/');
  const bin = atob(b64), bytes = Uint8Array.from(bin, c => c.charCodeAt(0));
  let raw = bytes;
  if (kind === 'z') { const s = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw')); raw = new Uint8Array(await new Response(s).arrayBuffer()) }
  return JSON.parse(new TextDecoder().decode(raw)) }

/* ---------- WebRTC ---------- */
const RTC_CFG = { iceServers: [] };   // nothing outside: only the devices on this network
function gathered(pc, ms = 3000) { return new Promise(res => {
  if (pc.iceGatheringState === 'complete') return res();
  const t = setTimeout(res, ms); pc.addEventListener('icegatheringstatechange', () => { if (pc.iceGatheringState === 'complete') { clearTimeout(t); res() } }) }) }
// messages that arrive before the game is listening are kept and handed over once it is
function early(dc) { dc._early = []; dc.onmessage = e => dc._early.push(e); return dc }
function wire(dc, onData, onClose) {
  const take = e => { let m; try { m = JSON.parse(e.data) } catch (_) { return } onData(m) };
  dc.onmessage = take; dc.onclose = () => onClose();
  const q = dc._early || []; dc._early = null; q.forEach(take) }
const sendTo = (dc, m) => { try { if (dc && dc.readyState === 'open') dc.send(JSON.stringify(m)) } catch (_) {} };

/* ---------- the overlay: QR code, camera scanner, players ---------- */
const CSS = `.nb-ov{position:fixed;inset:0;z-index:2147483000;background:#050914e6;display:flex;align-items:center;justify-content:center;padding:14px;
  font:15px/1.4 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;color:#eef3ff}
.nb-pn{background:#131c30;border:1px solid #2c3d5e;border-radius:18px;max-width:440px;width:100%;max-height:100%;overflow:auto;padding:18px;box-shadow:0 20px 60px #0008;position:relative}
.nb-pn h2{margin:0 0 6px;font-size:20px}.nb-mut{color:#a9b6cf;margin:6px 0}.nb-ok{color:#5fe0a0}.nb-bad{color:#ff8d8d}
.nb-qr{display:block;margin:10px auto;background:#fff;border-radius:12px;max-width:100%;image-rendering:pixelated}
.nb-cam{position:relative;margin:10px auto;border-radius:12px;overflow:hidden;background:#000;aspect-ratio:1;max-width:320px}
.nb-cam video{width:100%;height:100%;object-fit:cover;display:block}.nb-cam i{position:absolute;inset:18%;border:3px solid #fff9;border-radius:14px}
.nb-row{display:flex;gap:8px;flex-wrap:wrap;margin-top:12px}.nb-b{flex:1 1 auto;min-height:44px;border:0;border-radius:12px;padding:10px 14px;font:inherit;font-weight:600;
  background:#24345a;color:#eef3ff;cursor:pointer}.nb-b.p{background:linear-gradient(135deg,#4f8cff,#7a5cff)}.nb-b:disabled{opacity:.5}
.nb-x{position:absolute;top:10px;right:10px;width:38px;height:38px;border-radius:50%;border:0;background:#24345a;color:#fff;font-size:16px;cursor:pointer}
.nb-pl{display:flex;align-items:center;gap:8px;padding:8px 10px;background:#1b2742;border-radius:10px;margin:6px 0}.nb-pl b{flex:1}
.nb-step{display:inline-block;width:24px;height:24px;border-radius:50%;background:#4f8cff;text-align:center;line-height:24px;font-weight:700;margin-right:6px}
.nb-file{display:none}`;
let cssDone = false;
function overlay() {
  if (!cssDone) { const s = document.createElement('style'); s.textContent = CSS; document.head.appendChild(s); cssDone = true }
  const ov = document.createElement('div'); ov.className = 'nb-ov'; ov.innerHTML = '<div class="nb-pn" role="dialog" aria-modal="true"></div>';
  document.body.appendChild(ov); return { ov, pn: ov.firstChild, close() { ov.remove() } } }
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

async function drawQR(text, px = 300) {
  await loadQR(); const q = window.qrcode(0, 'L'); q.addData(text, 'Byte'); q.make();
  const n = q.getModuleCount(), quiet = 4, cells = n + quiet * 2, k = Math.max(2, Math.floor(px / cells)), cv = document.createElement('canvas');
  cv.width = cv.height = cells * k; cv.className = 'nb-qr'; cv.style.width = Math.min(px, cells * k) + 'px';
  const x = cv.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, cv.width, cv.height); x.fillStyle = '#000';
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) x.fillRect((c + quiet) * k, (r + quiet) * k, k, k);
  cv.dataset.code = text; return cv }

// the camera scanner (or a photo of the code if the camera can't be used). Resolves with the text, or null.
function scanner(box, onText) {
  let stream = null, stop = false, timer = 0, det = null;
  if ('BarcodeDetector' in window) try { det = new window.BarcodeDetector({ formats: ['qr_code'] }) } catch (_) { det = null }
  const cv = document.createElement('canvas'), cx = cv.getContext('2d', { willReadFrequently: true });
  async function read(src, w, h) {
    if (det) { try { const r = await det.detect(src); if (r && r[0] && r[0].rawValue) return r[0].rawValue } catch (_) {} }
    await loadJsQR(); const s = Math.min(1, 640 / Math.max(w, h)); cv.width = Math.round(w * s); cv.height = Math.round(h * s);
    cx.drawImage(src, 0, 0, cv.width, cv.height); const img = cx.getImageData(0, 0, cv.width, cv.height);
    const r = window.jsQR(img.data, img.width, img.height, { inversionAttempts: 'attemptBoth' }); return r && r.data }
  box.innerHTML = `<div class="nb-cam"><video playsinline muted></video><i></i></div><p class="nb-mut nb-camnote">Point the camera at the code on the other screen.</p>
    <div class="nb-row"><label class="nb-b" style="text-align:center">📷 Use a photo of the code<input class="nb-file" type="file" accept="image/*" capture="environment"></label></div>`;
  const v = box.querySelector('video'), note = box.querySelector('.nb-camnote');
  box.querySelector('.nb-file').onchange = async e => { const f = e.target.files[0]; if (!f) return;
    const img = new Image(); img.src = URL.createObjectURL(f); await img.decode().catch(() => {});
    const t = await read(img, img.naturalWidth, img.naturalHeight); if (t) done(t); else note.innerHTML = '<span class="nb-bad">No code found in that photo. Try again, closer and straight on.</span>' };
  function done(t) { if (stop) return; stop = true; clearTimeout(timer); if (stream) stream.getTracks().forEach(t => t.stop()); onText(t) }
  async function tick() { if (stop) return;
    if (v.readyState >= 2 && v.videoWidth) { const t = await read(v, v.videoWidth, v.videoHeight).catch(() => null); if (t && t.startsWith(PREFIX)) return done(t) }
    timer = setTimeout(tick, 180) }
  (async () => {
    try { stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' }, audio: false });
      if (stop) { stream.getTracks().forEach(t => t.stop()); return } v.srcObject = stream; await v.play().catch(() => {}); tick() }
    catch (_) { box.querySelector('.nb-cam').remove(); note.innerHTML = 'The camera isn’t available here. Take a photo of the code instead:' } })();
  return { stop() { stop = true; clearTimeout(timer); if (stream) stream.getTracks().forEach(t => t.stop()) }, feed: done } }

// ask for the camera before making a code: with camera permission the browser puts the device's real network
// address in the code, which connects more reliably than the hidden (.local) one
async function warmCamera() { try { const s = await navigator.mediaDevices.getUserMedia({ video: true, audio: false }); s.getTracks().forEach(t => t.stop()); return true } catch (_) { return false } }

const HELP = 'Both devices must be on the same Wi-Fi, or one phone’s hotspot (mobile data can be off).';
const TEST = { code: null, scan: null };   // test hooks: the code on screen, and a way to "scan" without a camera
export const __test = { code: () => TEST.code, scan: t => TEST.scan && TEST.scan(t) };

/* ---------- host ---------- */
export async function host(o) {
  const id = uid(), peers = new Map(); let meta = { ...(o.meta || {}), name: o.name }, alive = true;
  const max = o.max || 8, h = o;
  const roster = () => [{ ...meta, id }, ...[...peers.values()].filter(p => p.meta).map(p => ({ ...p.meta, id: p.id }))];
  const shareRoster = () => { const list = roster(); for (const p of peers.values()) sendTo(p.dc, { t: 'r', list }); h.onRoster && h.onRoster() };
  function onData(p, m) {
    if (m.t === 'meta') { p.meta = m.meta || {}; shareRoster() }
    else if (m.t === 'm' || m.t === 'h') { const pay = { ...(m.p || {}), id: p.id }; h.onMsg && h.onMsg(m.ev, pay);
      if (m.t === 'm') for (const q of peers.values()) if (q !== p) sendTo(q.dc, { t: 'm', ev: m.ev, p: pay }) } }
  function drop(p) { if (!peers.has(p.id)) return; peers.delete(p.id); try { p.pc.close() } catch (_) {} if (alive) shareRoster() }
  const net = { id, role: 'host', nearby: true,
    track(m) { meta = { ...m, name: (m && m.name) || meta.name }; shareRoster() },
    send(ev, p) { const pay = { ...(p || {}), id }; for (const q of peers.values()) sendTo(q.dc, { t: 'm', ev, p: pay }) },
    sendTo(to, ev, p) { const q = peers.get(to); if (q) sendTo(q.dc, { t: 'm', ev, p: { ...(p || {}), id } }) },   // only that player gets it
    roster, addPlayer: () => addPlayer(),
    async leave() { alive = false; for (const p of [...peers.values()]) { sendTo(p.dc, { t: 'bye' }); try { p.pc.close() } catch (_) {} } peers.clear() } };

  let ui = null;
  async function addPlayer() {
    if (ui) return; ui = overlay(); const { pn } = ui;
    const players = () => roster().map((p, i) => `<div class="nb-pl"><span>${i ? '🎮' : '👑'}</span><b>${esc(p.name || 'Player')}</b><span class="nb-mut">${i ? 'joined' : 'host (you)'}</span></div>`).join('');
    const closeUI = () => { if (sc) sc.stop(); if (ui) ui.close(); ui = null; TEST.scan = null; TEST.code = null };
    let sc = null;
    async function round() {
      if (!ui) return; if (sc) { sc.stop(); sc = null }
      const full = peers.size + 1 >= max;
      pn.innerHTML = `<button class="nb-x" aria-label="Close">✕</button><h2>📶 ${esc(o.title || 'Nearby game')}</h2>
        <p class="nb-mut">Play with devices right next to you, with no internet. ${HELP}</p><div class="nb-list">${players()}</div>
        ${full ? `<p class="nb-mut">The game is full (${max} players).</p>` : '<div class="nb-add"><p class="nb-mut">Getting a code ready…</p></div>'}
        <div class="nb-row"><button class="nb-b ${peers.size ? 'p' : ''} nb-done">${peers.size ? 'Done — start playing' : 'Close'}</button></div>`;
      pn.querySelector('.nb-x').onclick = pn.querySelector('.nb-done').onclick = closeUI;
      if (full) return;
      const box = pn.querySelector('.nb-add');
      await warmCamera();
      const pc = new RTCPeerConnection(RTC_CFG), dc = early(pc.createDataChannel('nx', { ordered: true })), p = { id: uid(), pc, dc, meta: null };
      await pc.setLocalDescription(await pc.createOffer()); await gathered(pc);
      if (!ui) { pc.close(); return }
      const code = await pack({ k: 'o', g: o.game, h: meta.name || 'Host', s: trimSdp(pc.localDescription.sdp) });
      TEST.code = code;
      box.innerHTML = `<p><span class="nb-step">1</span>On the other device, open <b>${esc(o.title || 'the game')}</b> → <b>Join nearby</b>, and scan this:</p>`;
      box.appendChild(await drawQR(code, Math.min(300, innerWidth - 80)));
      const b2 = document.createElement('div'); b2.innerHTML = `<p><span class="nb-step">2</span>When their screen shows a code, scan it here.</p>
        <div class="nb-row"><button class="nb-b p nb-scan">📷 Scan their code</button></div><div class="nb-scanbox"></div>`; box.appendChild(b2);
      const accept = async text => {
        let a; try { a = await unpack(text) } catch (_) { return say('That isn’t a Nexellant nearby code.') }
        if (a.k !== 'a' || a.g !== o.game) return say('That code is for a different game. Scan the code the other player’s screen shows now.');
        b2.innerHTML = '<p class="nb-mut">Connecting…</p>';
        try { await pc.setRemoteDescription({ type: 'answer', sdp: a.s }) } catch (_) { return say('That code is out of date. Start again with ➕.') }
        const ok = await new Promise(res => { if (dc.readyState === 'open') return res(true); const t = setTimeout(() => res(false), 20000);
          dc.onopen = () => { clearTimeout(t); res(true) }; pc.onconnectionstatechange = () => { if (pc.connectionState === 'failed') { clearTimeout(t); res(false) } } });
        if (!ok) { pc.close(); return say('Couldn’t connect. ' + HELP, true) }
        if (typeof a.i === 'string' && /^n[0-9a-z]{4,12}$/.test(a.i) && a.i !== id && !peers.has(a.i)) p.id = a.i;   // the guest's own id
        peers.set(p.id, p); p.meta = { name: a.n || 'Player' };
        wire(dc, m => onData(p, m), () => drop(p));
        pc.onconnectionstatechange = () => { if (['failed', 'closed'].includes(pc.connectionState)) drop(p) };
        shareRoster(); round() };
      const say = (t, again) => { b2.innerHTML = `<p class="nb-bad">${esc(t)}</p><div class="nb-row"><button class="nb-b p nb-again">${again ? 'Try again' : 'Scan again'}</button></div>`;
        b2.querySelector('.nb-again').onclick = () => again ? round() : startScan() };
      const startScan = () => { const sb = b2.querySelector('.nb-scanbox') || (() => { const d = document.createElement('div'); d.className = 'nb-scanbox'; b2.innerHTML = ''; b2.appendChild(d); return d })();
        b2.querySelectorAll('.nb-row').forEach(r => r.remove()); sc = scanner(sb, accept) };
      b2.querySelector('.nb-scan').onclick = startScan;
      TEST.scan = accept }
    round() }
  addPlayer();
  return net }

/* ---------- guest ---------- */
export function join(o) {
  return new Promise(resolve => {
    const id = uid(); let meta = { ...(o.meta || {}), name: o.name }, list = [], dc = null, pc = null, alive = true, sc = null, settled = false;
    const h = o, ui = overlay(), { pn } = ui;
    const finish = net => { if (settled) return; settled = true; if (sc) sc.stop(); ui.close(); TEST.scan = null; TEST.code = null; resolve(net) };
    const net = { id, role: 'guest', nearby: true,
      track(m) { meta = { ...m, name: (m && m.name) || meta.name }; sendTo(dc, { t: 'meta', meta }) },
      send(ev, p) { sendTo(dc, { t: 'm', ev, p: p || {} }) },
      sendTo(to, ev, p) { sendTo(dc, { t: 'h', ev, p: p || {} }) },   // to the host only (guests only reach the host)
      roster: () => list.length ? list : [{ ...meta, id }], addPlayer() {},
      async leave() { alive = false; sendTo(dc, { t: 'bye' }); try { pc && pc.close() } catch (_) {} } };
    function step1() {
      pn.innerHTML = `<button class="nb-x" aria-label="Close">✕</button><h2>📶 Join nearby</h2>
        <p class="nb-mut">On the host’s device, choose <b>Host nearby</b>. ${HELP}</p><p><span class="nb-step">1</span>Scan the host’s code:</p><div class="nb-scanbox"></div>`;
      pn.querySelector('.nb-x').onclick = () => { alive = false; finish(null) };
      sc = scanner(pn.querySelector('.nb-scanbox'), got); TEST.scan = got }
    async function got(text) {
      let off; try { off = await unpack(text) } catch (_) { return bad('That isn’t a Nexellant nearby code.') }
      if (off.k !== 'o') return bad('That’s a player’s code, not the host’s. Scan the host’s screen.');
      if (off.g !== o.game) return bad('That code is for a different game.');
      pn.querySelector('.nb-scanbox').innerHTML = '<p class="nb-mut">Getting your code ready…</p>';
      await warmCamera();
      pc = new RTCPeerConnection(RTC_CFG);
      pc.ondatachannel = e => { dc = early(e.channel);
        wire(dc, m => { if (m.t === 'r') { list = m.list || []; h.onRoster && h.onRoster() } else if (m.t === 'm') h.onMsg && h.onMsg(m.ev, m.p || {})
          else if (m.t === 'bye') { if (alive) { alive = false; h.onDrop && h.onDrop() } } },
          () => { if (alive) { alive = false; h.onDrop && h.onDrop() } });
        const opened = () => { sendTo(dc, { t: 'meta', meta }); finish(net) };
        if (dc.readyState === 'open') opened(); else dc.onopen = opened };
      pc.onconnectionstatechange = () => { if (['failed', 'closed'].includes(pc.connectionState) && settled && alive) { alive = false; h.onDrop && h.onDrop() } };
      try { await pc.setRemoteDescription({ type: 'offer', sdp: off.s }); await pc.setLocalDescription(await pc.createAnswer()); await gathered(pc) }
      catch (_) { return bad('That code is out of date. Ask the host to make a new one.') }
      const code = await pack({ k: 'a', g: o.game, n: meta.name || 'Player', i: id, s: trimSdp(pc.localDescription.sdp) });
      TEST.code = code; TEST.scan = null;
      pn.innerHTML = `<button class="nb-x" aria-label="Close">✕</button><h2>📶 Joining ${esc(off.h || 'the host')}</h2>
        <p><span class="nb-step">2</span>Now the host taps <b>Scan their code</b> and scans this:</p><div class="nb-qrbox"></div>
        <p class="nb-mut nb-wait">Waiting for the host…</p>`;
      pn.querySelector('.nb-x').onclick = () => { alive = false; try { pc.close() } catch (_) {} finish(null) };
      pn.querySelector('.nb-qrbox').appendChild(await drawQR(code, Math.min(300, innerWidth - 80)));
      setTimeout(() => { if (!settled) { const w = pn.querySelector('.nb-wait'); if (w) w.innerHTML = `Still waiting. ${HELP}` } }, 45000) }
    function bad(t) { if (sc) sc.stop(); pn.querySelector('.nb-scanbox').innerHTML = `<p class="nb-bad">${esc(t)}</p><div class="nb-row"><button class="nb-b p">Scan again</button></div>`;
      pn.querySelector('.nb-scanbox .nb-b').onclick = step1 }
    step1() }) }

export const offline = () => !navigator.onLine;
