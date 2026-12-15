// Nexellant calls: voice, plus shared game screens (never cameras), between the players in a game room, straight from browser to browser (WebRTC, a
// "mesh": everyone connects to everyone, up to 8). Signalling goes over the room's call channel (nx/bus.js).
// What you send is a mix: your microphone plus any 🗣️ AI voice line (ElevenLabs, through the site's /api/voice).
const ICE = [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun1.l.google.com:19302'] }];
let S = null;   // the call: {ch, me, name, pic, video, ac, mix, micGain, mic, cam, peers, ui, …}
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const note = t => window.NX && window.NX.note && window.NX.note(t);
export const active = () => !!S;

export async function join(ch, o) { if (S) return;
  S = { ch, me: o.me, name: o.name, pic: o.pic, root: o.root, onChange: o.onChange || (() => {}), video: false, muted: false, peers: new Map(), open: true, list: [], early: [], jid: Math.random().toString(36).slice(2, 9) };   // jid: this join, so a quick rejoin gets a fresh connection
  const ac = S.ac = new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume();
  S.mix = ac.createMediaStreamDestination(); S.micGain = ac.createGain(); S.micGain.connect(S.mix);
  try { S.mic = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
    ac.createMediaStreamSource(S.mic).connect(S.micGain) }
  catch (_) { S.mic = null; S.muted = true; note('🎙️ No microphone — you can listen, and talk with 🗣️ AI voice.') }
  if (!S) return;
  
  S.out = new MediaStream([S.mix.stream.getAudioTracks()[0]]);   // ready: now connect to the people already here
  ui(); track(); presence(S.list); for (const [ev, d] of S.early.splice(0)) await msg(ev, d); S.onChange() }

function track() { if (S) S.ch.track({ j: S.jid, n: S.name, p: S.pic, v: S.video ? 1 : 0, m: S.muted ? 1 : 0, at: Date.now() }) }
export function presence(list) { if (!S) return; S.list = list; if (!S.out) return;
  const ids = new Set(list.map(x => x.key));
  if (list.filter(x => x.key !== S.me).length >= 8 && !ids.has(S.me)) { note('The call is full (8 people).'); return leave() }
  for (const x of list) { if (x.key === S.me) continue; const p = S.peers.get(x.key);
    if (p && x.j && p.j && p.j !== x.j) drop(x.key); const q = peer(x.key); if (!q.j) q.j = x.j }
  for (const [id, p] of [...S.peers]) if (!ids.has(id) && Date.now() - p.born > 5000) drop(id);   // a newcomer's offer can beat their presence
  paint() }

function peer(id) { let p = S.peers.get(id); if (p) return p;
  const pc = new RTCPeerConnection({ iceServers: ICE });
  p = { id, pc, polite: S.me > id, making: false, ignore: false, stream: new MediaStream(), vsend: null, born: Date.now() };
  S.peers.set(id, p);
  pc.addTrack(S.out.getAudioTracks()[0], S.out);
  if (S.cam) p.vsend = pc.addTrack(S.cam.getVideoTracks()[0], S.cam);
  pc.onnegotiationneeded = async () => { try { p.making = true; await pc.setLocalDescription(); send(id, { d: desc(pc) }) } catch (_) {} finally { p.making = false } };
  pc.onicecandidate = e => { if (e.candidate) send(id, { c: e.candidate.toJSON() }) };
  pc.ontrack = e => { if (!p.stream.getTracks().includes(e.track)) p.stream.addTrack(e.track); e.track.onunmute = paint; e.track.onended = paint; paint() };
  pc.onconnectionstatechange = () => { if (pc.connectionState === 'failed') pc.restartIce(); paint() };
  return p }
function drop(id) { const p = S.peers.get(id); if (!p) return; try { p.pc.close() } catch (_) {} S.peers.delete(id) }
const desc = pc => ({ type: pc.localDescription.type, sdp: pc.localDescription.sdp });   // plain data, so any channel can carry it
function send(to, x) { S.ch.send('sig', { to, from: S.me, j: S.jid, ...x }) }
export async function msg(ev, d) { if (!S || ev !== 'sig' || !d || d.to !== S.me || !d.from) return;
  if (!S.out) return void S.early.push([ev, d]);
  if (!S.list.some(x => x.key === d.from)) S.list.push({ key: d.from, n: '…' });     // their presence may arrive after their offer
  const old = S.peers.get(d.from); if (old && d.j && old.j && old.j !== d.j) drop(d.from);
  const p = peer(d.from); if (!p.j) p.j = d.j;
  return p.chain = (p.chain || Promise.resolve()).then(() => signal(p, d)) }   // one at a time: a candidate must wait for its offer
async function signal(p, d) { const pc = p.pc; if (pc.signalingState === 'closed') return;
  try { if (d.d) { const collision = d.d.type === 'offer' && (p.making || pc.signalingState !== 'stable');
      p.ignore = !p.polite && collision; if (p.ignore) return;
      await pc.setRemoteDescription(d.d); if (d.d.type === 'offer') { await pc.setLocalDescription(); send(d.from, { d: desc(pc) }) } }
    else if (d.c) { try { await pc.addIceCandidate(d.c) } catch (e) { if (!p.ignore) throw e } } } catch (e) { console.warn('call', e) } }

// Video in a call is never a camera: it's the game screen you choose to share (the game's own canvas, or the browser tab)
function gameCanvas() { let best = null, area = 0; for (const c of document.querySelectorAll('canvas')) { const r = c.getBoundingClientRect(), a = r.width * r.height; if (a > area && c.captureStream) { best = c; area = a } } return area > 40000 ? best : null }
async function camera(on) { if (!S) return;
  if (on) { if (!/\/games\//.test(location.pathname)) return note('🎮 Open a game to share its screen — calls only ever show game screens.');
    const cv = gameCanvas();
    try { S.cam = cv ? cv.captureStream(15) : await navigator.mediaDevices.getDisplayMedia({ video: { frameRate: 15 }, audio: false, preferCurrentTab: true, selfBrowserSurface: 'include' }) }
    catch (_) { S.cam = null; note('🎮 The game screen couldn’t be shared in this browser.'); return }
    if (!S) return; const t = S.cam.getVideoTracks()[0]; if (!t) { S.cam = null; return } t.onended = () => { if (S && S.cam && S.cam.getVideoTracks()[0] === t) camera(false) };
    for (const p of S.peers.values()) { if (p.vsend) p.vsend.replaceTrack(t); else p.vsend = p.pc.addTrack(t, S.cam) } S.video = true }
  else { for (const p of S.peers.values()) if (p.vsend) p.vsend.replaceTrack(null); if (S.cam) S.cam.getTracks().forEach(t => t.stop()); S.cam = null; S.video = false }
  track(); paint() }
function mute(m) { S.muted = m; S.micGain.gain.value = m ? 0 : 1; track(); paint() }
export function leave() { if (!S) return; const s = S; S = null;
  for (const p of s.peers.values()) try { p.pc.close() } catch (_) {}
  for (const st of [s.mic, s.cam]) if (st) st.getTracks().forEach(t => t.stop()); try { s.ac.close() } catch (_) {}
  try { s.ch.untrack() } catch (_) {} if (s.box) s.box.remove(); s.onChange() }
export function refresh() { paint() }   // the room bar moved
export function toggle() { if (S) { S.open = !S.open; paint() } }

/* ---------- 🗣️ AI voice: type a line, an ElevenLabs voice says it to everyone in the call ---------- */
let voices = null;
async function aiInfo() { if (voices) return voices;
  try { const r = await fetch(S.root + 'api/voice', { cache: 'no-store' }); const j = r.ok ? await r.json() : null; voices = j && j.ok ? j.voices : [] } catch (_) { voices = [] }
  return voices }
async function speak(text, voice) { const r = await fetch(S.root + 'api/voice', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text, voice }) });
  if (!r.ok) { let m = 'The AI voice didn’t answer.'; try { m = (await r.json()).error || m } catch (_) {} throw new Error(m) }
  const buf = await S.ac.decodeAudioData(await r.arrayBuffer()); if (!S) return;
  const src = S.ac.createBufferSource(); src.buffer = buf; src.connect(S.mix); src.connect(S.ac.destination); src.start(); return buf.duration }

/* ---------- the call window ---------- */
function ui() { const box = S.box = document.createElement('div'); box.className = 'nx-pop nx-call'; box.style.cssText = 'padding:10px 12px';
  document.body.appendChild(box);
  box.onclick = async e => { const b = e.target.closest('button'); if (!b || !S) return; const a = b.dataset.c;
    if (a === 'mute') mute(!S.muted); else if (a === 'cam') camera(!S.video); else if (a === 'leave') leave(); else if (a === 'min') toggle();
    else if (a === 'ai') { S.ai = !S.ai; paint(); if (S.ai) { await aiInfo(); paint() } }
    else if (a === 'say') { const t = box.querySelector('#nxSay'), v = box.querySelector('#nxVoice'), text = t.value.trim().slice(0, 200);
      if (!text || S.saying) return; S.saying = true; aiSay('Speaking…');   // the window can repaint meanwhile, so the note lives in S
      try { await speak(text, v && v.value); const t2 = box.querySelector('#nxSay'); if (t2 && t2.value.trim() === text) t2.value = ''; aiSay('🗣️ Said it to the call.') }
      catch (err) { aiSay(err.message) } if (S) S.saying = false } };
  const aiSay = t => { if (!S) return; S.aiMsg = t; const m = box.querySelector('#nxAiMsg'); if (m) m.textContent = t };
  box.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.id === 'nxSay') { e.preventDefault(); box.querySelector('[data-c=say]').click() } });
  paint() }
function paint() { if (!S || !S.box) return; const box = S.box, dockEl = document.querySelector('.nx-dock'), r = dockEl ? dockEl.getBoundingClientRect() : { left: 12, top: innerHeight - 60, bottom: innerHeight - 12 };
  const up = r.top > innerHeight / 2; box.style.left = Math.max(12, Math.min(innerWidth - 352, r.left)) + 'px'; box.style.top = up ? '' : (r.bottom + 8) + 'px'; box.style.bottom = up ? (innerHeight - r.top + 8) + 'px' : '';
  const people = S.list.filter(x => x.key !== S.me);
  if (!S.open) { box.style.display = 'none'; S.onChange(); return } box.style.display = '';
  // keep the video elements across repaints, so playback doesn't restart; keep what you're typing too
  const say0 = box.querySelector('#nxSay'), typed = say0 ? say0.value : '', focused = say0 && document.activeElement === say0, voice0 = (box.querySelector('#nxVoice') || {}).value;
  const keep = new Map([...box.querySelectorAll('video[data-id]')].map(v => [v.dataset.id, v]));
  box.innerHTML = `<div style="display:flex;align-items:center;gap:8px"><b style="flex:1">📞 Call · ${people.length + 1}</b><button class="nx-b s g" data-c="min" title="Hide the call (it keeps going)">▾</button></div>
    <div class="nx-tiles" style="display:grid;grid-template-columns:repeat(${people.length ? 2 : 1},1fr);gap:6px;margin:8px 0"></div>
    <div class="nx-row" style="margin:4px 0"><button class="nx-b s" data-c="mute">${S.muted ? '🔇 Unmute' : '🎙️ Mute'}</button><button class="nx-b s" data-c="cam">${S.video ? '⏹️ Stop sharing' : '🎮 Share game screen'}</button>
      <button class="nx-b s" data-c="ai">🗣️ AI voice</button><button class="nx-b s" data-c="leave" style="background:#c0394b">✕ Leave</button></div>
    ${S.ai ? (voices === null ? '<p class="nx-mut">Checking the AI voice…</p>' : !voices.length ? '<p class="nx-mut">AI voice isn’t set up yet on this website (the owner adds an ElevenLabs key on Vercel), or you’re offline.</p>'
      : `<div class="nx-row" style="margin:4px 0"><input id="nxSay" maxlength="200" placeholder="Type a line for the AI voice to say" style="flex:1;min-width:150px">
         <select id="nxVoice" style="width:auto">${voices.map(v => `<option value="${esc(v.id)}">${esc(v.name)}</option>`).join('')}</select><button class="nx-b s p" data-c="say">Say it</button></div><div class="nx-mut" id="nxAiMsg">${esc(S.aiMsg || '')}</div>`) : ''}`;
  const say1 = box.querySelector('#nxSay'); if (say1) { say1.value = typed; if (focused) say1.focus() } if (voice0 && box.querySelector('#nxVoice')) box.querySelector('#nxVoice').value = voice0;
  const tiles = box.querySelector('.nx-tiles');
  const tile = (id, name, pic, stream, vOn, muted, mine) => { const t = document.createElement('div');
    t.style.cssText = 'position:relative;aspect-ratio:4/3;background:#0b1020;border-radius:12px;overflow:hidden;display:grid;place-items:center';
    const v = keep.get(id) || Object.assign(document.createElement('video'), { autoplay: true, playsInline: true }); v.dataset.id = id; v.muted = !!mine;
    if (v.srcObject !== stream) v.srcObject = stream; v.style.cssText = `width:100%;height:100%;object-fit:contain;${vOn ? '' : 'position:absolute;opacity:0;pointer-events:none'}`;
    t.appendChild(v); if (!vOn) t.insertAdjacentHTML('beforeend', `<div style="font-size:34px">${esc(pic || '👤')}</div>`);
    t.insertAdjacentHTML('beforeend', `<div style="position:absolute;left:6px;bottom:5px;font-size:12px;font-weight:700;background:#000a;border-radius:8px;padding:1px 6px">${muted ? '🔇 ' : ''}${esc(name)}</div>`);
    tiles.appendChild(t); v.play && v.play().catch(() => {}) };
  tile(S.me, 'You', S.pic, S.cam || new MediaStream(), S.video, S.muted, true);
  for (const x of people) { const p = S.peers.get(x.key); const live = p && p.pc.connectionState === 'connected';
    tile(x.key, (x.n || 'Someone') + (live ? '' : ' · connecting'), x.p, p ? p.stream : new MediaStream(), !!x.v && p && p.stream.getVideoTracks().length, !!x.m, false) }
  S.onChange() }
