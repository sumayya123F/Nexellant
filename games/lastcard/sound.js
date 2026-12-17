// Last Card's own sounds and music, made on the spot with WebAudio (no sound files). Sounds and music have separate switches.
const KEY = 'nexellant-lastcard-audio';
let ctx = null, master = null, musicGain = null, musicT = 0, beat = 0;
export const prefs = (() => { try { return { sfx: true, music: true, ...JSON.parse(localStorage.getItem(KEY) || '{}') } } catch (e) { return { sfx: true, music: true } } })();
export function setPref(k, on) { prefs[k] = !!on; try { localStorage.setItem(KEY, JSON.stringify(prefs)) } catch (e) {} if (k === 'music') on ? startMusic() : stopMusic() }

function ac() {
  if (!ctx) { const A = window.AudioContext || window.webkitAudioContext; if (!A) return null; ctx = new A(); master = ctx.createGain(); master.gain.value = .5; master.connect(ctx.destination) }
  if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  return ctx;
}
// one tone: type, from/to frequency, length, volume, delay
function tone(f, o = {}) {
  const c = ac(); if (!c) return; const t = c.currentTime + (o.at || 0), len = o.len || .12;
  const g = c.createGain(), osc = c.createOscillator(); osc.type = o.type || 'sine';
  osc.frequency.setValueAtTime(f, t); if (o.to) osc.frequency.exponentialRampToValueAtTime(o.to, t + len);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(o.vol || .25, t + .008); g.gain.exponentialRampToValueAtTime(.0005, t + len);
  osc.connect(g); g.connect(o.dest || master); osc.start(t); osc.stop(t + len + .02);
}
// a short noise burst (cards sliding)
function swish(o = {}) {
  const c = ac(); if (!c) return; const t = c.currentTime + (o.at || 0), len = o.len || .09;
  const b = c.createBuffer(1, Math.ceil(c.sampleRate * len), c.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
  const s = c.createBufferSource(); s.buffer = b; const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = o.f || 2600; f.Q.value = .8;
  const g = c.createGain(); g.gain.value = o.vol || .35; s.connect(f); f.connect(g); g.connect(master); s.start(t);
}
const SFX = {
  play: () => { swish({ f: 3000 }); tone(520, { type: 'triangle', len: .07, vol: .12, at: .03 }) },
  draw: () => swish({ f: 1800, len: .12, vol: .28 }),
  deal: () => { for (let k = 0; k < 6; k++) swish({ f: 2200 + k * 120, len: .06, vol: .2, at: k * .06 }) },
  skip: () => { tone(660, { type: 'square', len: .08, vol: .1 }); tone(440, { type: 'square', len: .12, vol: .1, at: .09 }) },
  rev: () => { tone(300, { to: 900, type: 'sawtooth', len: .18, vol: .08 }); tone(900, { to: 300, type: 'sawtooth', len: .18, vol: .08, at: .18 }) },
  plus: () => { tone(140, { to: 60, type: 'sine', len: .3, vol: .5 }); swish({ f: 900, len: .2, vol: .3, at: .02 }) },
  wild: () => [523, 659, 784, 1047].forEach((f, k) => tone(f, { type: 'triangle', len: .16, vol: .14, at: k * .06 })),
  call: () => { tone(880, { type: 'triangle', len: .14, vol: .2 }); tone(1320, { type: 'triangle', len: .22, vol: .2, at: .1 }) },
  catch: () => { tone(220, { type: 'square', len: .14, vol: .14 }); tone(180, { type: 'square', len: .22, vol: .14, at: .15 }) },
  turn: () => tone(990, { type: 'sine', len: .18, vol: .15 }),
  tick: () => tone(1500, { type: 'square', len: .03, vol: .05 }),
  bad: () => tone(160, { type: 'triangle', len: .15, vol: .2 }),
  out: () => [784, 988, 1175].forEach((f, k) => tone(f, { type: 'triangle', len: .2, vol: .15, at: k * .08 })),
  win: () => [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, k) => tone(f, { type: 'triangle', len: .28, vol: .18, at: k * .11 })),
  lose: () => [440, 392, 349, 330].forEach((f, k) => tone(f, { type: 'sine', len: .3, vol: .14, at: k * .16 })),
  pop: () => tone(700, { to: 1100, type: 'sine', len: .06, vol: .12 }),
  coin: () => { tone(1319, { type: 'square', len: .06, vol: .06 }); tone(1760, { type: 'square', len: .14, vol: .06, at: .06 }) },
};
export function sfx(name) { if (!prefs.sfx) return; try { SFX[name] && SFX[name]() } catch (e) {} }

// music: a calm, bouncy loop of four chords with a soft bass and a little melody
const CH = [[261.6, 329.6, 392], [220, 261.6, 329.6], [174.6, 220, 261.6], [196, 246.9, 293.7]];
const MEL = [784, 659, 698, 784, 880, 784, 659, 587, 659, 523, 587, 659, 698, 659, 587, 523];
function step() {
  const c = ac(); if (!c || !musicGain) return;
  const bar = Math.floor(beat / 4) % 4, k = beat % 4, chord = CH[bar];
  if (k === 0) chord.forEach(f => tone(f, { type: 'triangle', len: 1.6, vol: .05, dest: musicGain }));
  tone(chord[0] / 2, { type: 'sine', len: .3, vol: .12, dest: musicGain });
  if (beat % 2 === 0) tone(MEL[(beat / 2) % 16], { type: 'sine', len: .25, vol: .045, dest: musicGain });
  beat++;
}
export function startMusic() {
  if (!prefs.music || musicT) return; const c = ac(); if (!c) return;
  musicGain = c.createGain(); musicGain.gain.value = .7; musicGain.connect(master);
  step(); musicT = setInterval(step, 420);
}
export function stopMusic() { clearInterval(musicT); musicT = 0; if (musicGain) { try { musicGain.disconnect() } catch (e) {} musicGain = null } }
document.addEventListener('visibilitychange', () => { if (document.hidden) stopMusic(); else if (window.__lcMusicWanted) startMusic() });
