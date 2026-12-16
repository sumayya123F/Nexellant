// Meeting Room calls happen only while playing (in a game page). The Chairman starts a voice or video call from the room
// button in the game; every member gets Accept / Decline (declining changes nothing else: the chat and your game go on).
// - Voice is push-to-talk, like a walkie-talkie: one speaker at a time, whose avatar glows. You hold the button and speak;
//   when you let go, what you said is re-spoken in the AI voice you chose in your profile (ElevenLabs, /api/voice?sts=…)
//   and played to everyone in the call. Nobody is given a voice they didn't choose.
// - Video calls show game screens only, never cameras: your own game stays the main screen, and the other players' games
//   appear in small screens at the side (WebRTC, everyone to everyone; signalling over the call's Realtime channel).
// - "The call has ended." when the Chairman ends it. Leaving a call never takes you out of the room.
import { api as A } from './social.js';
import * as R from './rooms.js';
const esc = A.esc, NX = window.NX, ROOT = A.ROOT, ICE = [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun1.l.google.com:19302'] }];
const TALK = 10, DECL = 'nx-call-declined', JOIN = 'nx-call';
let C = null;   // the call I'm in: {id, cid, video, key, ch, list, peers, floor, share, mic, rec, busy, playing, clips}
const declined = () => { try { return JSON.parse(sessionStorage.getItem(DECL) || '[]') } catch (_) { return [] } };
const gameUrl = g => (R.PLAY.find(p => p[0] === g) || R.PLAY[0])[1];
const barRoom = () => R.activeRoom() || (R.mine()[0] || {}).id || '';

/* ---------- the room's messages: a call starts (ring) or ends ---------- */
let ringBox = null;
export function roomMsg(id, ev, d) { const r = R.get(id); if (!r || !d || !/^[av][0-9a-z]{7}$/.test(d.cid || '')) return;
  if (ev === 'ring') { if (d.by !== r.boss || d.by === R.myCode()) return; if (C && C.cid === d.cid) return; if (declined().includes(d.cid)) return;
    if (C) return NX.note(`📞 ${R.memberName(r, d.by)} started a call in ${r.name}. You're in another call.`);
    return ring(r, d) }
  if (ev === 'callend') { if (d.by !== r.boss) return; if (ringBox && ringBox.dataset.cid === d.cid) { ringBox.remove(); ringBox = null }
    if (C && C.cid === d.cid) { leave(true); NX.note('The call has ended.', true) } } }
function ring(r, d) { css(); if (ringBox) ringBox.remove(); const bn = R.memberName(r, d.by), inGame = !!R.GAME, video = d.cid[0] === 'v';
  ringBox = document.createElement('div'); ringBox.className = 'nx-ring'; ringBox.dataset.cid = d.cid; ringBox.setAttribute('role', 'alertdialog'); ringBox.setAttribute('aria-label', 'Incoming group call');
  const paintRing = () => { const v = R.myVoice();
    ringBox.innerHTML = `<div class="nx-ringc"><div class="nx-ringi">${esc(r.icon)}</div><b>${v ? `📞 ${esc(bn)} called the group!` : '📞 Incoming group call'}</b>
      <small>${esc(r.name)} · ${video ? 'Video call: you\'ll see each other\'s game screens at the side' : 'Voice call'} · push-to-talk</small>
      ${v ? '' : `<div class="nx-vpick"><b>${esc(bn)} called the group! Select a voice.</b><select data-voice><option value="">Loading voices…</option></select><button data-savev>Use this voice</button></div>`}
      ${inGame ? '' : `<small>Calls happen while you play: Accept opens ${esc(d.g || 'the game')} with the room.</small>`}
      <div class="nx-rowb"><button class="nx-acc" data-acc>✅ Accept</button><button data-dec>Decline</button></div></div>`;
    if (!v) voices().then(list => { const s = ringBox && ringBox.querySelector('[data-voice]'); if (!s) return;
      s.innerHTML = `<option value="">Choose a voice…</option>${list.map(x => `<option value="${esc(x.id)}">${esc(x.name)}</option>`).join('')}<option value="own">My own voice (no AI)</option>` }) };
  paintRing(); document.body.appendChild(ringBox);
  const t = setTimeout(() => { if (ringBox && ringBox.dataset.cid === d.cid) { ringBox.remove(); ringBox = null } }, 45000);
  ringBox.onclick = e => { const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.savev != null) { const s = ringBox.querySelector('[data-voice]'); if (!s.value) return NX.note('Choose a voice first.', true); saveVoice(s.value, s.options[s.selectedIndex].text); return paintRing() }
    clearTimeout(t); ringBox.remove(); ringBox = null;
    if (b.dataset.dec != null) { sessionStorage.setItem(DECL, JSON.stringify([...declined(), d.cid].slice(-20))); return NX.note('You declined the call. The room chat is still open.') }
    if (b.dataset.acc != null) { R.setActive(r.id); if (inGame) return join(r.id, d.cid);
      sessionStorage.setItem(JOIN, JSON.stringify({ id: r.id, cid: d.cid })); location.href = ROOT + gameUrl(d.g) } } }
let VO = null;
const voices = () => VO || (VO = fetch(ROOT + 'api/voice', { cache: 'no-store' }).then(r => r.ok ? r.json() : null).then(j => j && Array.isArray(j.voices) ? j.voices : []).catch(() => []));
function saveVoice(id, name) { const p = A.prof; if (!p) return; A.save({ ...p, voice: { id, name: id === 'own' ? 'My own voice' : String(name).slice(0, 20) } }); NX.note(`🗣️ Your call voice: ${id === 'own' ? 'your own voice' : name}.`) }

/* ---------- starting, joining, leaving ---------- */
function startCall(id, video) { const r = R.get(id); if (!r || !R.GAME) return NX.note('Calls start from inside a game.', true);
  if (r.boss !== R.myCode()) return NX.note('Only the Chairman starts calls.', true); if (C) return;
  const cid = (video ? 'v' : 'a') + R.rand(7); join(id, cid); R.send(id, 'ring', { cid, by: R.myCode(), g: R.GAME, at: Date.now() }) }
function join(id, cid) { if (C || !R.GAME) return; const r = R.get(id); if (!r) return; R.setActive(id);
  C = { id, cid, video: cid[0] === 'v', key: 'k' + R.rand(9), list: [], peers: new Map(), floor: null, share: null, clips: [], queue: [], playing: '' };
  const c = C; c.ch = A.channel('nx-call-' + id + '-' + cid, { key: c.key, onPresence: l => { if (C !== c) return; c.list = l.filter(x => r.members.some(m => m.c === x.c)); mesh(); paint() }, onMsg: (ev, d) => { if (C === c) callMsg(ev, d) } });
  track(); R.setMeta({ call: cid }); sessionStorage.setItem(JOIN, JSON.stringify({ id, cid }));
  c.ch.ready.then(ok => { if (ok !== 'ok' && C === c) { leave(true); NX.note('Couldn\'t reach the call — check your internet.', true) } });
  if (c.video) shareGame(false); barOpen = true; paint() }
function track() { if (C) C.ch.track({ c: R.myCode(), n: A.prof.name, p: A.myPic(), g: R.GAME, v: C.share ? 1 : 0, at: Date.now() }) }
function leave(quiet) { if (!C) return; const c = C; C = null; talkCancel(c);
  for (const p of c.peers.values()) try { p.pc.close() } catch (_) {} if (c.share) c.share.getTracks().forEach(t => t.stop()); if (c.mic) c.mic.getTracks().forEach(t => t.stop());
  c.ch.close(); R.setMeta({ call: '' }); sessionStorage.removeItem(JOIN); duck(false); paintScreens(); paint();
  if (!quiet) NX.note('You left the call. The room chat is still open.') }
function endForAll() { if (!C) return; const r = R.get(C.id); if (!r || r.boss !== R.myCode()) return; R.send(C.id, 'callend', { cid: C.cid, by: R.myCode() }); leave(true); NX.note('The call has ended.', true) }
const people = () => { const m = new Map(); if (!C) return []; for (const x of C.list) { const o = m.get(x.c); if (!o || (x.at || 0) > (o.at || 0)) m.set(x.c, x) } return [...m.values()] };

/* ---------- push-to-talk: one speaker at a time ---------- */
const floorHolder = () => C && C.floor && Date.now() - C.floor.at < (TALK + 3) * 1000 ? C.floor.c : '';
function callMsg(ev, d) { if (!d) return;
  if (ev === 'talk') { if (!A.CODE_RE.test(d.c || '') || !people().some(p => p.c === d.c)) return;
    if (d.on) { const h = floorHolder();
      if (h && h !== d.c) { const mineWins = C.floor.at < d.at || (C.floor.at === d.at && h < d.c); if (mineWins) return; if (h === R.myCode()) { talkCancel(C); NX.note(`${R.memberName(R.get(C.id), d.c)} started talking first.`) } }
      C.floor = { c: d.c, at: +d.at || Date.now() } } else if (C.floor && C.floor.c === d.c) C.floor = null;
    return paint() }
  if (ev === 'clip') { const r = R.get(C.id); if (!r || d.c === R.myCode() || !people().some(p => p.c === d.c) || typeof d.b64 !== 'string' || d.b64.length > 300000 || !/^audio\/[a-z0-9.;=+ -]+$/i.test(d.mime || '')) return;
    let bytes; try { bytes = Uint8Array.from(atob(d.b64), ch => ch.charCodeAt(0)) } catch (_) { return }
    const clip = { c: d.c, n: R.memberName(r, d.c), at: Date.now(), len: Math.min(TALK, +d.len || 1), url: URL.createObjectURL(new Blob([bytes], { type: d.mime })) };
    C.clips = [...C.clips, clip].slice(-8); if (R.settings().autoplay) { C.queue.push(clip); playNext() } return paint() }
  if (ev === 'sig') return signal(d) }
async function talkStart(btn) { if (!C || C.rec || C.busy) return; const h = floorHolder();
  if (h && h !== R.myCode()) return NX.note(`${R.memberName(R.get(C.id), h)} is talking — wait until they let go.`);
  if (!R.myVoice()) { barVoice = true; paint(); return NX.note('Choose your call voice first.', true) }
  if (!window.MediaRecorder) return NX.note('This browser can\'t record a voice message.', true);
  try { if (!C.mic) C.mic = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } }) }
  catch (_) { return NX.note('🎙️ Allow the microphone to talk in the call.', true) }
  if (!C || !btn.isConnected) return;
  const mime = ['audio/webm;codecs=opus', 'audio/ogg;codecs=opus', 'audio/mp4'].find(m => MediaRecorder.isTypeSupported(m)) || '';
  const mr = new MediaRecorder(C.mic, { ...(mime ? { mimeType: mime } : {}), audioBitsPerSecond: 32000 }), parts = [], at = Date.now();
  C.rec = { mr, at, parts, cut: setTimeout(talkStop, TALK * 1000) }; C.floor = { c: R.myCode(), at };
  C.ch.send('talk', { c: R.myCode(), on: 1, at });
  mr.ondataavailable = e => { if (e.data.size) parts.push(e.data) };
  mr.onstop = () => { if (mr.cancelled) return; sendClip(new Blob(parts, { type: mr.mimeType || mime || 'audio/webm' }), (Date.now() - at) / 1000) };
  mr.start(); paint() }
function talkStop() { if (!C || !C.rec) return; const { mr, cut } = C.rec; clearTimeout(cut); C.rec = null; if (mr.state === 'recording') mr.stop();
  if (C.floor && C.floor.c === R.myCode()) C.floor = null; C.ch.send('talk', { c: R.myCode(), on: 0 }); paint() }
function talkCancel(c) { if (!c || !c.rec) return; const { mr, cut } = c.rec; clearTimeout(cut); c.rec = null; mr.cancelled = true; if (mr.state === 'recording') mr.stop(); c.ch.send('talk', { c: R.myCode(), on: 0 }) }
async function sendClip(blob, len) { const c = C; if (!c) return; if (len < .4) return NX.note('Hold the button while you talk.');
  const v = R.myVoice(); c.busy = true; paint();
  try { let out = blob;
    if (v.id !== 'own') { const r = await fetch(ROOT + 'api/voice?sts=' + encodeURIComponent(v.id), { method: 'POST', headers: { 'Content-Type': blob.type.split(';')[0] || 'audio/webm' }, body: blob });
      if (r.status === 503) { if (!sendClip.told) { sendClip.told = 1; NX.note('The AI voices aren\'t switched on yet, so your own voice was sent.') } }   // not set up: your own voice
      else if (!r.ok) throw new Error((await r.json().catch(() => ({}))).error || 'The AI voice didn\'t answer.'); else out = await r.blob() }
    const b64 = await new Promise(res => { const fr = new FileReader(); fr.onload = () => res(String(fr.result).split(',')[1] || ''); fr.readAsDataURL(out) });
    if (b64.length > 300000) throw new Error('That was too long to send.');
    if (C !== c) return; c.ch.send('clip', { c: R.myCode(), mime: out.type || 'audio/mpeg', b64, len: Math.round(len) });
    c.clips = [...c.clips, { c: R.myCode(), n: 'You', at: Date.now(), len: Math.round(len), url: URL.createObjectURL(out), mine: true }].slice(-8) }
  catch (e) { NX.note(`Your message wasn't sent: ${e.message || 'the AI voice didn\'t answer'}`, true) }
  c.busy = false; paint() }
// voice messages play one after another; the speaker glows while theirs plays
function playNext() { if (!C || C.playing || !C.queue.length) return; const clip = C.queue.shift(); C.playing = clip.c; duck(true); paint();
  const a = new Audio(clip.url); a.dataset.nx = '1'; a.volume = R.settings().vol;
  const done = () => { if (C) { C.playing = ''; paint() } duck(false); setTimeout(playNext, 250) };
  a.onended = a.onerror = done; a.play().catch(() => { clip.blocked = true; done() }) }
function playClip(i) { if (!C || !C.clips[i]) return; C.queue.push(C.clips[i]); playNext() }
// "Game music while someone talks: Pause" (room settings): the game's sound waits while a voice message plays
let ducked = [];
function duck(on) { if (on && R.settings().music !== 'pause') return;
  if (on) { for (const ref of (NX.audioContexts || [])) { const ac = ref.deref ? ref.deref() : ref; if (ac && ac.state === 'running') { ac.suspend().catch(() => {}); ducked.push(ac) } }
    document.querySelectorAll('audio,video').forEach(m => { if (!m.dataset.nx && !m.paused && !m.closest('.nx-ms')) { m.pause(); ducked.push(m) } }) }
  else { for (const x of ducked) { if (x.resume) x.resume().catch(() => {}); else x.play().catch(() => {}) } ducked = [] } }

/* ---------- video: your game screen goes to the others; theirs come back as small screens at the side ---------- */
function gameCanvas() { let best = null, area = 0; for (const cv of document.querySelectorAll('canvas')) { if (cv.closest('.nx-ms')) continue; const r = cv.getBoundingClientRect(), a = r.width * r.height; if (a > area && cv.captureStream) { best = cv; area = a } } return area > 30000 ? best : null }
async function shareGame(ask) { if (!C || !C.video || C.share) return; const cv = gameCanvas(); let st = null;
  try { if (cv) st = cv.captureStream(12); else if (ask && navigator.mediaDevices && navigator.mediaDevices.getDisplayMedia) st = await navigator.mediaDevices.getDisplayMedia({ video: { frameRate: 12 }, audio: false, preferCurrentTab: true, selfBrowserSurface: 'include' });
    else { C.noShare = !(navigator.mediaDevices && navigator.mediaDevices.getDisplayMedia) ? 'This game\'s screen can\'t be shared from this device.' : ''; return paint() } }
  catch (_) { return NX.note('Your game screen wasn\'t shared.', true) }
  if (!C || !st) return; const t = st.getVideoTracks()[0]; if (!t) return; C.share = st; t.onended = () => stopShare();
  for (const p of C.peers.values()) if (p.tr) { p.tr.sender.replaceTrack(t).catch(() => {}); limit(p) } track(); paint() }
function stopShare() { if (!C || !C.share) return; C.share.getTracks().forEach(t => t.stop()); C.share = null; for (const p of C.peers.values()) if (p.tr) p.tr.sender.replaceTrack(null).catch(() => {}); track(); paint() }
function limit(p) { try { const s = p.tr.sender, prm = s.getParameters(), t = C.share && C.share.getVideoTracks()[0]; if (!prm.encodings || !prm.encodings.length || !t) return;
  const w = (t.getSettings().width || 640); prm.encodings[0].maxBitrate = people().length > 4 ? 160000 : 300000; prm.encodings[0].scaleResolutionDownBy = Math.max(1, w / 480); s.setParameters(prm).catch(() => {}) } catch (_) {} }
function mesh() { if (!C || !C.video) return; const keys = new Set(C.list.map(x => x.key));
  for (const x of C.list) if (x.key !== C.key && C.key < x.key && !C.peers.has(x.key)) peer(x.key, true);
  for (const [k, p] of [...C.peers]) if (!keys.has(k) && Date.now() - p.born > 6000) { try { p.pc.close() } catch (_) {} C.peers.delete(k) }
  paintScreens() }
function peer(key, offer) { let p = C.peers.get(key); if (p) return p; const pc = new RTCPeerConnection({ iceServers: ICE });
  p = { key, pc, born: Date.now(), stream: null, tr: null, chain: Promise.resolve(), early: [] }; C.peers.set(key, p);
  if (offer) { p.tr = pc.addTransceiver('video', { direction: 'sendrecv' }); if (C.share) p.tr.sender.replaceTrack(C.share.getVideoTracks()[0]).catch(() => {}) }
  pc.onnegotiationneeded = async () => { if (!offer) return; try { await pc.setLocalDescription(await pc.createOffer()); sig(key, { d: { type: pc.localDescription.type, sdp: pc.localDescription.sdp } }) } catch (_) {} };
  pc.onicecandidate = e => { if (e.candidate) sig(key, { c: e.candidate.toJSON() }) };
  pc.ontrack = e => { p.stream = new MediaStream([e.track]); e.track.onunmute = paintScreens; paintScreens() };
  pc.onconnectionstatechange = () => { if (pc.connectionState === 'connected' && C && C.share) limit(p); if (pc.connectionState === 'failed' && offer) pc.restartIce(); paintScreens() };
  return p }
const sig = (to, x) => C && C.ch.send('sig', { to, from: C.key, ...x });
function signal(d) { if (!C || !C.video || d.to !== C.key || typeof d.from !== 'string') return; const p = peer(d.from, C.key < d.from); const pc = p.pc;
  p.chain = p.chain.then(async () => { try {
    if (d.d) { await pc.setRemoteDescription(d.d);
      if (d.d.type === 'offer') { p.tr = pc.getTransceivers()[0]; if (p.tr) { p.tr.direction = 'sendrecv'; if (C && C.share) await p.tr.sender.replaceTrack(C.share.getVideoTracks()[0]) }
        await pc.setLocalDescription(await pc.createAnswer()); sig(d.from, { d: { type: pc.localDescription.type, sdp: pc.localDescription.sdp } }) }
      for (const c of p.early.splice(0)) await pc.addIceCandidate(c).catch(() => {}) }
    else if (d.c) { if (!pc.remoteDescription) p.early.push(d.c); else await pc.addIceCandidate(d.c).catch(() => {}) } } catch (e) { console.warn('call', e) } }) }

/* ---------- the small screens along the side ---------- */
// They start on the left (most games keep their map at the top right) and move down below anything of the game's in
// that corner (coins, a map, buttons), so they never cover it. ⇄ moves them to the other side, which is remembered.
let ms = null, msSide = localStorage.getItem('nx-ms-side') === 'right' ? 'right' : 'left', msMin = false, msTimer = 0;
const MS_SKIP = '.nx-ms,.nx-rbar,.nx-ring,.nx-note,.nx-toast';   // ours; the open room menu (.nx-rp) is kept clear too
function roomOn(side) {   // where the small screens can go on this side: {top, bottom}
  ms.dataset.side = side; const W = innerWidth, H = innerHeight, mine = ms.getBoundingClientRect(), x0 = mine.left - 6, x1 = mine.right + 6;
  const boxes = [];   // the game's own things on this side: small, visible, not one of ours
  for (const e of document.querySelectorAll('[data-nx-avoid],button,canvas,.pill,.hud>*,[class*=mini],[id*=map],[id*=Map],.nx-rp')) {
    if (!e.classList.contains('nx-rp') && e.closest(MS_SKIP)) continue; const r = e.getBoundingClientRect();
    if (!r.width || !r.height || r.width > W * .45 || r.height > H * .5 || r.right < x0 || r.left > x1 || r.bottom < 0 || r.top > H) continue;
    const st = getComputedStyle(e); if (st.visibility === 'hidden' || +st.opacity === 0) continue; boxes.push(r) }
  boxes.sort((a, b) => a.top - b.top);
  const need = Math.min(Math.max(ms.scrollHeight, 70), 150);
  let top = W <= 600 ? 56 : 64, bottom = H - 12;
  for (const r of boxes) { if (r.bottom <= top - 4) continue; if (r.top >= top + need) { bottom = r.top - 8; break } top = Math.max(top, r.bottom + 8) }
  return { top, bottom: Math.min(bottom, H - 12) } }
function placeScreens() { if (!ms) return; ms.classList.remove('nofit'); ms.style.maxHeight = '';
  let side = msSide, at = roomOn(side);
  if (at.bottom - at.top < 70) { const other = side === 'left' ? 'right' : 'left', o = roomOn(other);   // no room here: the other side for now
    if (o.bottom - o.top >= 70) { side = other; at = o } else { side = msSide; at = roomOn(side); ms.classList.add('nofit') } }   // no room anywhere: only the small buttons
  ms.dataset.side = side; ms.style.top = Math.round(Math.min(at.top, innerHeight - 40)) + 'px'; ms.style.maxHeight = Math.max(32, Math.round(at.bottom - at.top)) + 'px' }
addEventListener('resize', () => placeScreens());
function paintScreens() { const show = C && C.video; if (!show) { clearInterval(msTimer); msTimer = 0; if (ms) { ms.classList.add('out'); const m = ms; ms = null; setTimeout(() => m.remove(), 300) } return } css();
  if (!msTimer) msTimer = setInterval(placeScreens, 1000);
  if (!ms) { ms = document.createElement('div'); ms.className = 'nx-ms'; ms.setAttribute('aria-label', 'Other players\' game screens'); document.body.appendChild(ms);
    ms.onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.m === 'side') { msSide = msSide === 'right' ? 'left' : 'right'; localStorage.setItem('nx-ms-side', msSide) } else if (b.dataset.m === 'min') msMin = !msMin; paintScreens() } }
  ms.dataset.side = msSide; ms.classList.toggle('min', msMin);
  const others = people().filter(x => x.c !== R.myCode()), keep = new Map([...ms.querySelectorAll('video[data-k]')].map(v => [v.dataset.k, v])), talker = floorHolder() || C.playing;
  const head = `<div class="nx-msh"><button data-m="min" aria-label="${msMin ? 'Show' : 'Hide'} the screens">${msMin ? '▣' : '–'}</button><button data-m="side" aria-label="Move to the other side">⇄</button></div>`;
  ms.innerHTML = head + (msMin ? '' : others.map(x => `<div class="nx-mst${x.c === talker ? ' talk' : ''}" data-key="${esc(x.key)}"><span>${x.c === talker ? '🔊 ' : ''}${esc(x.n || 'Player')}${x.g ? ' · ' + esc(x.g) : ''}</span>${x.v ? '' : '<em>Not sharing yet</em>'}</div>`).join('') || '<div class="nx-mst empty"><em>Waiting for the others to join…</em></div>');
  placeScreens(); if (msMin) return;
  for (const t of ms.querySelectorAll('.nx-mst[data-key]')) { const k = t.dataset.key, p = C.peers.get(k), x = others.find(o => o.key === k); if (!p || !p.stream || !x || !x.v) continue;
    const v = keep.get(k) || Object.assign(document.createElement('video'), { autoplay: true, playsInline: true, muted: true }); v.dataset.k = k; v.muted = true; if (v.srcObject !== p.stream) v.srcObject = p.stream; t.prepend(v); v.play().catch(() => {}) } }

/* ---------- the room button in games ---------- */
let bar = null, barOpen = false, barVoice = false;
export function paint() { paintScreens(); setTimeout(placeScreens, 0); if (!R.GAME) return; const id = barRoom(), r = id && R.get(id);
  if (!r) { if (bar) { bar.remove(); bar = null } return } css();
  if (!bar) { bar = document.createElement('div'); bar.className = 'nx-rbar'; document.body.appendChild(bar); wireBar() }
  if (C && C.rec) return paintTalk();    // don't rebuild the button under a finger that's holding it
  const boss = r.boss === R.myCode(), on = R.onlineCodes(r.id).filter(c => c !== R.myCode()).length, cid = R.callActive(r.id), inCall = C && C.id === r.id;
  const talker = floorHolder() || (C && C.playing), tName = talker ? (talker === R.myCode() ? 'You' : R.memberName(r, talker)) : '', L = R.live.get(r.id), v = R.myVoice();
  const tab = `<button class="nx-rb${talker ? ' talk' : ''}" data-b="tog" aria-expanded="${barOpen}" aria-label="Room ${esc(r.name)}" title="${esc(r.name)}">${esc(r.icon)}${L && L.unread ? `<i>${L.unread}</i>` : on ? `<i class="on">${on}</i>` : ''}</button>`;
  const quick = inCall && !barOpen ? `<button class="nx-rt sm" data-talk>${talkLabel(r)}</button>${talker ? `<span class="nx-spk">🔊 ${esc(tName)}</span>` : ''}` : '';
  let callHtml;
  if (inCall) { const ps = people();
    callHtml = `<div class="nx-av">${ps.map(x => `<span class="${x.c === talker ? 'talk' : ''}" title="${esc(x.n)}">${esc(x.p || '👤')}<small>${esc(x.c === R.myCode() ? 'You' : x.n)}</small></span>`).join('')}</div>
      <button class="nx-rt" data-talk>${talkLabel(r)}</button>
      ${v ? '' : `<div class="nx-vpick"><b>${esc(R.memberName(r, r.boss))} called the group! Select a voice.</b><select data-voice><option value="">Loading voices…</option></select><button data-savev>Use this voice</button></div>`}
      ${C.clips.length && !R.settings().autoplay ? `<div class="nx-clips">${C.clips.map((c, i) => `<button data-clip="${i}">▶ ${esc(c.n)} · ${c.len}s</button>`).reverse().join('')}</div>` : ''}
      <div class="nx-rowb">${C.video ? (C.share ? '<button data-b="unshare">⏹ Stop sharing</button>' : `<button data-b="share">🎮 Share my game</button>`) : ''}<button data-b="leave">Leave call</button>${boss ? '<button data-b="end" class="nx-end">End call</button>' : ''}</div>
      ${C.noShare ? `<small>${esc(C.noShare)}</small>` : ''}` }
  else if (cid) callHtml = `<div class="nx-rowb"><span class="nx-live">Call in progress</span><button class="nx-acc" data-b="join" data-cid="${esc(cid)}">Join</button></div>`;
  else if (C) callHtml = '<small>You\'re in another room\'s call.</small>';
  else callHtml = boss ? `<div class="nx-rowb"><button class="nx-acc" data-b="call">📞 Voice call</button><button class="nx-acc" data-b="vcall">🎮 Video call</button></div><small>Everyone in the room is asked; video calls show game screens, never cameras.</small>`
    : `<small>👑 ${esc(R.memberName(r, r.boss))}, the Chairman, starts calls.</small>`;
  const msgs = R.chat(r.id).slice(-3);
  const others = R.mine().filter(x => x.id !== r.id);
  bar.innerHTML = tab + quick + (barOpen ? `<div class="nx-rp"><div class="nx-rh"><b>${esc(r.name)}</b><small>${on} online · 👑 ${esc(R.memberName(r, r.boss))}</small>${others.length ? `<select data-room aria-label="Room">${R.mine().map(x => `<option value="${x.id}" ${x.id === r.id ? 'selected' : ''}>${esc(x.icon)} ${esc(x.name)}</option>`).join('')}</select>` : ''}</div>
    ${callHtml}
    <div class="nx-mc">${msgs.map(m => `<div><b>${esc(m.c === R.myCode() ? 'You' : R.memberName(r, m.c))}:</b> ${esc(m.t)}</div>`).join('') || '<small>No messages yet.</small>'}</div>
    <form class="nx-rowb" data-b="say"><input data-say maxlength="300" placeholder="Message the room" autocomplete="off"><button>Send</button></form>
    <div class="nx-rowb"><button data-b="pc" title="A quick random game: the winner becomes the Chairman">🎲 Play Check</button><button data-b="room">Open room</button><button data-b="hide">✕</button></div></div>` : '');
  if (L && barOpen) L.unread = 0;
  if (barOpen && !v && inCall) voices().then(list => { const s = bar && bar.querySelector('[data-voice]'); if (s && s.options.length < 2) s.innerHTML = `<option value="">Choose a voice…</option>${list.map(x => `<option value="${esc(x.id)}">${esc(x.name)}</option>`).join('')}<option value="own">My own voice (no AI)</option>` }) }
function talkLabel(r) { const h = floorHolder(); if (C && C.busy) return '⏳ Sending…'; if (C && C.rec) return '🔴 Talking… let go to send';
  if (h && h !== R.myCode()) return `🔊 ${esc(R.memberName(r, h))} is talking`; return R.myVoice() ? '🎙️ Hold to talk' : '🎙️ Choose a voice to talk' }
function paintTalk() { for (const b of bar.querySelectorAll('[data-talk]')) b.classList.toggle('on', !!(C && C.rec)), b.innerHTML = talkLabel(R.get(C.id) || { members: [] }) }
function wireBar() {
  bar.addEventListener('submit', e => { e.preventDefault(); const i = bar.querySelector('[data-say]'); if (i && R.post(barRoom(), i.value)) i.value = '' });
  bar.addEventListener('change', e => { if (e.target.dataset.room != null) { R.setActive(e.target.value); paint() } });
  bar.addEventListener('click', e => { const b = e.target.closest('button'); if (!b || b.dataset.talk != null) return; const id = barRoom(), a = b.dataset.b;
    if (b.dataset.clip != null) return playClip(+b.dataset.clip);
    if (b.dataset.savev != null) { const s = bar.querySelector('[data-voice]'); if (!s || !s.value) return NX.note('Choose a voice first.', true); saveVoice(s.value, s.options[s.selectedIndex].text); return paint() }
    if (a === 'tog') { barOpen = !barOpen; return paint() } if (a === 'hide') { barOpen = false; return paint() }
    if (a === 'call' || a === 'vcall') return startCall(id, a === 'vcall'); if (a === 'join') return join(id, b.dataset.cid);
    if (a === 'leave') return leave(); if (a === 'end') return endForAll(); if (a === 'share') return shareGame(true); if (a === 'unshare') return stopShare();
    if (a === 'pc') return R.startPlayCheck(id); if (a === 'room') { location.href = ROOT + '#/room/' + id } });
  // hold to talk: mouse, touch, or Space/Enter while the button has focus
  bar.addEventListener('pointerdown', e => { const b = e.target.closest('[data-talk]'); if (!b) return; e.preventDefault(); try { b.setPointerCapture(e.pointerId) } catch (_) {} talkStart(b) });
  for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) bar.addEventListener(ev, e => { if (e.target.closest && e.target.closest('[data-talk]')) talkStop() });
  bar.addEventListener('keydown', e => { const b = e.target.closest && e.target.closest('[data-talk]'); if (b && (e.key === ' ' || e.key === 'Enter')) { e.preventDefault(); e.stopPropagation(); if (!e.repeat) talkStart(b) } }, true);
  bar.addEventListener('keyup', e => { if (e.target.closest && e.target.closest('[data-talk]') && (e.key === ' ' || e.key === 'Enter')) { e.preventDefault(); talkStop() } }, true) }

function css() { if (document.getElementById('nxMcCss')) return; const s = document.createElement('style'); s.id = 'nxMcCss'; s.textContent = `
.nx-rbar,.nx-ring,.nx-ms{font:600 14px/1.35 Inter,system-ui,-apple-system,Segoe UI,sans-serif;color:#f4f7ff}
.nx-rbar{position:fixed;left:max(8px,env(safe-area-inset-left));top:30%;z-index:2147482900;display:flex;align-items:flex-start;gap:8px}
.nx-rbar button,.nx-ring button,.nx-ms button{font:inherit;cursor:pointer}
.nx-rb{position:relative;width:46px;height:46px;flex:none;border-radius:16px;border:1px solid #ffffff2e;background:#0b1530e6;backdrop-filter:blur(8px);font-size:24px;box-shadow:0 8px 24px #0007;transition:box-shadow .2s}
.nx-rb i{position:absolute;right:-5px;top:-5px;min-width:18px;height:18px;border-radius:9px;background:#8cb8ff;color:#071028;font:800 11px/18px Inter,system-ui,sans-serif;font-style:normal;padding:0 4px}.nx-rb i.on{background:#4fe0a0;color:#04220f}
.nx-rb.talk,.nx-av span.talk,.nx-mst.talk{box-shadow:0 0 0 2px #4fe0a0,0 0 22px #4fe0a0aa;animation:nxGlow 1s ease-in-out infinite alternate}
@keyframes nxGlow{to{box-shadow:0 0 0 3px #4fe0a0,0 0 34px #4fe0a0}}
.nx-spk{align-self:center;padding:6px 10px;border-radius:999px;background:#0b1530e6;border:1px solid #4fe0a088;font-size:12px}
.nx-rp{display:flex;flex-direction:column;gap:9px;padding:12px;border-radius:18px;background:#0b1530f2;border:1px solid #ffffff2e;box-shadow:0 14px 40px #0009;width:min(300px,calc(100vw - 80px));max-height:calc(100vh - 34vh);overflow:auto;animation:nxIn .2s ease}
@keyframes nxIn{from{opacity:0;transform:translateX(-6px)}}
.nx-rh small,.nx-rp>small,.nx-rp small{display:block;color:#9fb1d8;font-weight:500;font-size:12px}.nx-rh select,.nx-vpick select{margin-top:6px;width:100%;font:inherit;border-radius:10px;border:1px solid #ffffff2e;background:#ffffff14;color:#fff;padding:6px}
.nx-rp button,.nx-ring button{font-weight:700;color:#f4f7ff;background:#ffffff14;border:1px solid #ffffff26;border-radius:11px;padding:7px 10px}
.nx-rowb{display:flex;gap:6px;flex-wrap:wrap;align-items:center}.nx-rowb input{flex:1;min-width:0;font:inherit;border-radius:10px;border:1px solid #ffffff2e;background:#ffffff10;color:#fff;padding:7px 9px}
.nx-rp .nx-acc,.nx-ring .nx-acc{background:#f4f7ff;color:#071028;border:0}.nx-rp .nx-end{background:#c0394b;border:0}
.nx-rt{min-height:52px;border-radius:14px!important;background:#f4f7ff!important;color:#071028!important;border:0!important;touch-action:none;user-select:none;-webkit-user-select:none;font-weight:800!important}
.nx-rt.sm{min-height:46px;padding:0 14px!important;box-shadow:0 8px 24px #0007}.nx-rt.on{background:#4fe0a0!important;color:#04220f!important}
.nx-av{display:flex;gap:8px;flex-wrap:wrap}.nx-av span{width:42px;height:42px;border-radius:50%;display:grid;place-items:center;background:#ffffff12;border:1px solid #ffffff22;font-size:20px;position:relative;margin-bottom:12px}
.nx-av span small{position:absolute;top:44px;left:50%;transform:translateX(-50%);font-size:10px!important;white-space:nowrap;max-width:56px;overflow:hidden;text-overflow:ellipsis}
.nx-mc{font-weight:500;font-size:13px;display:flex;flex-direction:column;gap:3px;padding:8px;border-radius:10px;background:#ffffff0a}.nx-mc b{font-weight:700}
.nx-live{color:#4fe0a0;font-weight:800;font-size:13px}.nx-clips{display:flex;flex-direction:column;gap:4px}
.nx-vpick{display:flex;flex-direction:column;gap:6px;padding:10px;border-radius:12px;background:#ffd1661a;border:1px solid #ffd16655;text-align:left}
.nx-ring{position:fixed;left:50%;top:max(14px,env(safe-area-inset-top));transform:translateX(-50%);z-index:2147483200;width:min(380px,calc(100vw - 20px));animation:nxDrop .35s cubic-bezier(.2,.9,.3,1.2)}
.nx-ringc{display:flex;flex-direction:column;gap:8px;align-items:center;text-align:center;padding:16px;border-radius:22px;background:#0b1530;border:1px solid #ffffff2e;box-shadow:0 18px 50px #000a}
.nx-ringc>small{color:#9fb1d8;font-weight:500}.nx-ringi{font-size:34px}
@keyframes nxDrop{from{opacity:0;transform:translate(-50%,-16px)}}
.nx-ms{position:fixed;top:max(64px,calc(env(safe-area-inset-top) + 56px));right:max(8px,env(safe-area-inset-right));z-index:2147482800;width:clamp(112px,17vw,210px);max-height:calc(100vh - 140px);overflow:auto;display:flex;flex-direction:column;gap:8px;transition:opacity .3s,transform .3s;animation:nxMs .35s ease}
.nx-ms[data-side=left]{right:auto;left:max(62px,calc(env(safe-area-inset-left) + 58px))}.nx-ms[data-side=left] .nx-msh{justify-content:flex-start}.nx-ms.out{opacity:0;transform:translateX(16px)}.nx-ms.min,.nx-ms.nofit{width:auto}.nx-ms.nofit .nx-mst{display:none}
@keyframes nxMs{from{opacity:0;transform:translateX(16px)}}
.nx-msh{display:flex;gap:4px;justify-content:flex-end}.nx-msh button{width:28px;height:24px;border-radius:8px;border:1px solid #ffffff2e;background:#0b1530d9;color:#fff;font-size:12px}
.nx-mst{position:relative;aspect-ratio:16/10;border-radius:12px;overflow:hidden;background:#0b1530e6;border:1px solid #ffffff2e;display:grid;place-items:center;transition:box-shadow .2s;animation:nxMs .35s ease}
.nx-mst video{position:absolute;inset:0;width:100%;height:100%;object-fit:contain;background:#000}.nx-mst span{position:absolute;left:5px;bottom:4px;right:5px;font-size:11px;font-weight:700;background:#000a;border-radius:6px;padding:1px 5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;z-index:1}
.nx-mst em{font-style:normal;font-size:11px;color:#9fb1d8;padding:0 6px;text-align:center}.nx-mst.empty{aspect-ratio:auto;padding:10px}
@media(max-width:600px){.nx-ms{width:96px;top:max(56px,calc(env(safe-area-inset-top) + 50px))}.nx-mst span{font-size:9px}}`; document.head.appendChild(s) }

// in a game: show the room button; rejoin a call you accepted (or were in) before the page changed
export function boot() { paint(); const j = (() => { try { return JSON.parse(sessionStorage.getItem(JOIN) || 'null') } catch (_) { return null } })();
  if (!j || !R.get(j.id) || !/^[av][0-9a-z]{7}$/.test(j.cid || '')) return;
  R.setActive(j.id); let tries = 0; const t = setInterval(() => { tries++;
    if (R.callActive(j.id) === j.cid) { clearInterval(t); join(j.id, j.cid) } else if (tries > 14) { clearInterval(t); sessionStorage.removeItem(JOIN); NX.note('The call has ended.') } }, 500) }
addEventListener('pagehide', () => { if (C) { const j = { id: C.id, cid: C.cid }; leave(true); sessionStorage.setItem(JOIN, JSON.stringify(j)) } });

// for tests only: pretend a video call with these people is on (null ends it), to check where the small screens go
export const __test = { screens(list) { C = list ? { id: 't', cid: 'vtest0000', video: true, key: 'kme', list, peers: new Map(), floor: null, clips: [], queue: [], playing: '' } : null; paintScreens() } };
