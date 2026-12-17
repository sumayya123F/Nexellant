// Nexellant AI voice for game calls: turns a short typed line into speech with ElevenLabs.
// The ElevenLabs key never reaches the browser: it lives in the Vercel environment variable ELEVENLABS_API_KEY
// (Vercel → the project → Settings → Environment Variables), and only this function uses it.
//   GET  /api/voice                      → { ok, voices: [{ id, name }] }   (ok is false until the key is set; the voices are listed either way)
//   POST /api/voice  { text, voice }     → audio/mpeg
//   POST /api/voice  { text, sing: 'female' | 'male' }  → JSON { audio: base64 mp3, a: { c: chars, s: starts, e: ends } }
//        a singing voice: one lyric line spoken by a singer voice, with the time of every letter, so the
//        page can tune each syllable to the song's notes. Optional: ELEVENLABS_SING_FEMALE / ELEVENLABS_SING_MALE.
//   POST /api/voice?sts=<voiceId>  (body: a short recording, audio/*)  → audio/mpeg
//        Meeting Room walkie-talkie: what a member said, in the AI voice they picked in their profile (speech to speech).
// The voices offered: every voice the ElevenLabs account has (asked once an hour; the key needs to be allowed to read
// voices), or ELEVENLABS_VOICES = "voiceId:Name,voiceId:Name" to pick them by hand.

// Used when ElevenLabs can't be asked for the account's own list (no key yet, or the key may not read voices).
// ElevenLabs' ready-made voices, which every account, free ones too, can use.
const DEFAULT_VOICES = [
  { id: 'EXAVITQu4vr4xnSDxMaL', name: 'Sarah (soft, woman)' },
  { id: 'FGY2WhTYpPnrIDTdsKH5', name: 'Laura (bright, woman)' },
  { id: 'Xb7hH8MSUJpSbSDYk0k2', name: 'Alice (clear, woman)' },
  { id: 'XrExE9yKIg1WjnnlVkGX', name: 'Matilda (friendly, woman)' },
  { id: 'cgSgspJ2msm6clMCkdW9', name: 'Jessica (cheerful, woman)' },
  { id: 'pFZP5JQG7iQjIQuC4Bku', name: 'Lily (warm, woman)' },
  { id: 'XB0fDUnXU5powFXDhCwa', name: 'Charlotte (calm, woman)' },
  { id: '9BWtsMINqrJLrRacOk9x', name: 'Aria (expressive, woman)' },
  { id: '21m00Tcm4TlvDq8ikWAM', name: 'Rachel (calm, woman)' },
  { id: 'AZnzlk1XvdvUeBnXmlld', name: 'Domi (bold, woman)' },
  { id: 'CwhRBWXzGAHq8TQ4Fs17', name: 'Roger (relaxed, man)' },
  { id: 'IKne3meq5aSn9XLyUdCD', name: 'Charlie (lively, man)' },
  { id: 'JBFqnCBsd6RMkjVDRZzb', name: 'George (storyteller, man)' },
  { id: 'N2lVS1w4EtoT3dr4eOWO', name: 'Callum (husky, man)' },
  { id: 'TX3LPaxmHKxFdv7VOQHJ', name: 'Liam (young, man)' },
  { id: 'bIHbv24MWmeRgasZH58o', name: 'Will (friendly, man)' },
  { id: 'cjVigY5qzO86Huf0OWal', name: 'Eric (smooth, man)' },
  { id: 'iP95p4xoKVk53GoZ742B', name: 'Chris (casual, man)' },
  { id: 'nPczCjzI2devNBz1zQrb', name: 'Brian (deep, man)' },
  { id: 'onwK4e9ZLuTAKqWW03F9', name: 'Daniel (steady, man)' },
  { id: 'pNInz6obpgDQGcFmaJgB', name: 'Adam (deep, man)' },
  { id: 'TxGEqnHWrfWFTfGW9XjX', name: 'Josh (young, man)' },
];
const MAX_VOICES = 60;
const MAX_TEXT = 200;            // characters per line
const PER_MINUTE = 30;           // lines per person per minute (a song asks for one per lyric line)
// singer voices, tried in order until one works: ElevenLabs' older voices are missing from newer accounts
const SING = {
  female: ['21m00Tcm4TlvDq8ikWAM', 'EXAVITQu4vr4xnSDxMaL', 'XrExE9yKIg1WjnnlVkGX', 'FGY2WhTYpPnrIDTdsKH5', 'cgSgspJ2msm6clMCkdW9', 'pFZP5JQG7iQjIQuC4Bku'],   // Rachel, Sarah, Matilda, Laura, Jessica, Lily
  male: ['TxGEqnHWrfWFTfGW9XjX', 'TX3LPaxmHKxFdv7VOQHJ', 'nPczCjzI2devNBz1zQrb', 'bIHbv24MWmeRgasZH58o', 'cjVigY5qzO86Huf0OWal', 'IKne3meq5aSn9XLyUdCD'],     // Josh, Liam, Brian, Will, Eric, Charlie
};
const singOk = { female: '', male: '' };   // the singer that worked last (per server instance)
// what went wrong, in plain words, from ElevenLabs' answer ({ detail: { status, message } })
async function why(r) {
  let d = {}; try { const j = await r.json(); d = (j && j.detail) || j || {} } catch (_) {}
  if (typeof d === 'string') d = { message: d };
  const st = String(d.status || d.code || '').toLowerCase(), msg = String(d.message || '').toLowerCase();
  const has = w => st.includes(w) || msg.includes(w);
  if (has('unusual_activity') || has('unusual activity') || has('free tier usage disabled'))
    return { k: 'blocked', error: 'ElevenLabs has blocked its free plan for this website (it does that when a website, not a person, uses it). Its cheapest paid plan fixes it.' };
  if (has('missing_permissions') || has('permission')) return { k: 'perm', error: 'The ElevenLabs key isn’t allowed to make speech. In ElevenLabs, edit the API key and turn on Text to Speech (and Voices: read).' };
  if (has('quota') || has('credits')) return { k: 'quota', error: 'The AI voice has used up its ElevenLabs characters for now.' };
  if (has('voice_not_found') || has('voice not found') || has('does not exist') || has('voice_id') || r.status === 404) return { k: 'voice', error: 'That voice isn’t in the ElevenLabs account.' };
  if (has('paid_plan') || has('payment') || has('subscription') || r.status === 402) return { k: 'paid', error: 'That voice needs a paid ElevenLabs plan.' };
  if (r.status === 401 || has('invalid_api_key') || has('api key')) return { k: 'key', error: 'The ElevenLabs key isn’t working. Check it was copied fully into Vercel, then redeploy.' };
  if (r.status === 429) return { k: 'busy', error: 'The AI voice is busy. Try again in a moment.' };
  return { k: 'other', error: 'The AI voice didn’t answer (ElevenLabs said ' + r.status + (st ? ', ' + st : '') + ').' };
}
const BAD = ['fuck', 'shit', 'bitch', 'cunt', 'dick', 'pussy', 'nigg', 'fag', 'slut', 'whore', 'bastard', 'asshole', 'cock', 'penis',
  'vagina', 'porn', 'rape', 'nazi', 'hitler', 'retard', 'wank', 'twat', 'boob'];

// the voices players can choose from:
// 1. ELEVENLABS_VOICES = "voiceId:Name,voiceId:Name" in Vercel, if the owner wants to pick them by hand;
// 2. otherwise every voice the ElevenLabs account has (its ready-made voices plus any added to My Voices), asked once
//    an hour; 3. if that can't be asked, the ready-made list above.
function chosenVoices() {
  const raw = process.env.ELEVENLABS_VOICES; if (!raw) return null;
  const list = raw.split(',').map(s => s.trim()).filter(Boolean).map(s => {
    const i = s.indexOf(':'); const id = (i < 0 ? s : s.slice(0, i)).trim(), name = (i < 0 ? id : s.slice(i + 1)).trim();
    return /^[A-Za-z0-9]{10,40}$/.test(id) ? { id, name: name.slice(0, 30) || id } : null;
  }).filter(Boolean);
  return list.length ? list : null;
}
const nice = s => String(s || '').replace(/[_-]+/g, ' ').replace(/[^\p{L}\p{N} ,'.]/gu, '').trim().toLowerCase();
function label(v) {   // "Sarah (soft, woman)" from what ElevenLabs says about the voice
  const l = v.labels || {}, g = nice(l.gender), who = g === 'female' ? 'woman' : g === 'male' ? 'man' : g === 'neutral' ? '' : g;
  const bits = [nice(l.description || l.descriptive || l.use_case).split(' ').slice(0, 2).join(' '), who].filter(Boolean);
  const name = String(v.name || '').split(/\s+[-–—]\s+/)[0].trim().slice(0, 24) || 'Voice';
  return (bits.length ? `${name} (${bits.join(', ')})` : name).slice(0, 40);
}
let cache = null;   // { at, list } for an hour (per server instance)
// Find a voice by id: the account's voices, and also the built-in ones so a voice someone saved earlier keeps
// working (unless the owner picked the list by hand with ELEVENLABS_VOICES, then only those).
async function findVoice(key, id) {
  const list = await voices(key);
  return list.find(x => x.id === id) || (chosenVoices() ? null : DEFAULT_VOICES.find(x => x.id === id)) || null;
}
async function voices(key) {
  const mine = chosenVoices(); if (mine) return mine;
  if (!key) return DEFAULT_VOICES;
  if (cache && Date.now() - cache.at < 3600000) return cache.list;
  let list = null;
  try {
    const r = await fetch('https://api.elevenlabs.io/v1/voices', { headers: { 'xi-api-key': key, Accept: 'application/json' } });
    const j = r.ok ? await r.json() : null;
    if (j && Array.isArray(j.voices)) list = j.voices.filter(v => v && /^[A-Za-z0-9]{10,40}$/.test(v.voice_id || ''))
      .map(v => ({ id: v.voice_id, name: label(v), p: v.category === 'premade' ? 1 : 0 }))
      .sort((a, b) => a.p - b.p || a.name.localeCompare(b.name)).slice(0, MAX_VOICES).map(({ id, name }) => ({ id, name }));
  } catch (_) {}
  list = list && list.length ? list : DEFAULT_VOICES;   // the key may not be allowed to read voices: the ready-made list still works
  cache = { at: Date.now(), list }; return list;
}

// rude words are swapped for "beep", so a call never hears them
function clean(text) {
  return String(text).replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, MAX_TEXT)
    .replace(/[A-Za-z]+/g, w => BAD.some(b => w.toLowerCase().includes(b)) ? 'beep' : w);
}

// a light limit per address (kept per server instance; enough to stop a runaway page from spending the account)
const hits = new Map();
function limited(ip, now) {
  const list = (hits.get(ip) || []).filter(t => now - t < 60000);
  if (list.length >= PER_MINUTE) { hits.set(ip, list); return true }
  list.push(now); hits.set(ip, list);
  if (hits.size > 5000) for (const [k, v] of hits) if (!v.length || now - v[v.length - 1] > 60000) hits.delete(k);
  return false;
}

// only pages on this website may use it
function sameSite(req) {
  const h = req.headers || {}, host = String(h['x-forwarded-host'] || h.host || '').split(',')[0].trim().toLowerCase();
  if (h['sec-fetch-site'] && !/^(same-origin|none)$/.test(h['sec-fetch-site'])) return false;
  const o = h.origin || h.referer;
  if (!o) return false;
  try { return new URL(o).host.toLowerCase() === host } catch (_) { return false }
}

function send(res, code, obj) {
  res.statusCode = code; res.setHeader('Content-Type', 'application/json; charset=utf-8'); res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(obj));
}

async function readBody(req) {
  if (req.body && typeof req.body === 'object' && !Buffer.isBuffer(req.body)) return req.body;
  let raw = typeof req.body === 'string' ? req.body : Buffer.isBuffer(req.body) ? req.body.toString('utf8') : null;
  if (raw === null) { raw = ''; for await (const c of req) { raw += c; if (raw.length > 4096) break } }
  try { return JSON.parse(raw || '{}') } catch (_) { return {} }
}

module.exports = async function handler(req, res) {
  const key = process.env.ELEVENLABS_API_KEY;
  if (req.method === 'GET' && /[?&]test=1/.test(req.url || '')) return selfTest(req, res, key);   // open /api/voice?test=1 to see if the voice works
  if (req.method === 'GET') return send(res, 200, { ok: !!key, voices: await voices(key) });   // the list even before the key is set, so players can choose
  if (req.method !== 'POST') { res.setHeader('Allow', 'GET, POST'); return send(res, 405, { error: 'Use GET or POST.' }) }
  if (!key) return send(res, 503, { error: 'The AI voice isn’t set up on this website yet.' });
  if (!sameSite(req)) return send(res, 403, { error: 'Only Nexellant pages can use the AI voice.' });
  const ip = String((req.headers['x-forwarded-for'] || '').split(',')[0].trim() || req.headers['x-real-ip'] || (req.socket && req.socket.remoteAddress) || '?');
  if (limited(ip, Date.now())) return send(res, 429, { error: 'Slow down a little — try again in a minute.' });

  const sts = /[?&]sts=([A-Za-z0-9]{10,40})/.exec(req.url || '');
  if (sts) return speechToSpeech(req, res, key, sts[1]);
  const body = await readBody(req), text = clean(body.text || '');
  if (!text || !/[\p{L}\p{N}]/u.test(text)) return send(res, 400, { error: 'Type something to say.' });
  const v = (await findVoice(key, body.voice)) || (await voices(key))[0];
  if (body.sing) return singLine(res, key, text, body.sing === 'male' ? 'male' : 'female');

  let r;
  try {
    r = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${v.id}?output_format=mp3_44100_64`, {
      method: 'POST',
      headers: { 'xi-api-key': key, 'Content-Type': 'application/json', Accept: 'audio/mpeg' },
      body: JSON.stringify({ text, model_id: 'eleven_flash_v2_5', voice_settings: { stability: 0.45, similarity_boost: 0.75 } }),
    });
  } catch (_) { return send(res, 502, { error: 'Couldn’t reach the AI voice service.' }) }
  if (!r.ok) return send(res, 502, { error: (await why(r)).error });
  const audio = Buffer.from(await r.arrayBuffer());
  res.statusCode = 200; res.setHeader('Content-Type', 'audio/mpeg'); res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Content-Length', String(audio.length)); res.end(audio);
};
module.exports.clean = clean;

async function singLine(res, key, text, g) {
  const env = g === 'male' ? process.env.ELEVENLABS_SING_MALE : process.env.ELEVENLABS_SING_FEMALE;
  const ids = [...new Set([singOk[g], /^[A-Za-z0-9]{10,40}$/.test(env || '') ? env : '', ...SING[g]].filter(Boolean))];
  let last = null;
  for (const id of ids) {
    let r;
    try {
      r = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${id}/with-timestamps?output_format=mp3_44100_128`, {
        method: 'POST', headers: { 'xi-api-key': key, 'Content-Type': 'application/json' },
        body: JSON.stringify({ text, model_id: 'eleven_multilingual_v2', voice_settings: { stability: 0.6, similarity_boost: 0.8, style: 0.2 } }),
      });
    } catch (_) { return send(res, 502, { error: 'Couldn’t reach the AI voice service.' }) }
    if (!r.ok) { last = await why(r); if (last.k === 'voice' || last.k === 'paid') continue; return send(res, 502, { error: last.error }) }   // that singer isn't in this account: try the next
    let j; try { j = await r.json() } catch (_) { return send(res, 502, { error: 'The AI voice didn’t answer.' }) }
    const al = j.alignment || j.normalized_alignment || {};
    if (!j.audio_base64 || !Array.isArray(al.characters)) return send(res, 502, { error: 'The AI voice didn’t answer.' });
    singOk[g] = id;
    return send(res, 200, { audio: j.audio_base64, a: { c: al.characters, s: al.character_start_times_seconds, e: al.character_end_times_seconds } });
  }
  return send(res, 502, { error: last ? last.error : 'The AI voice didn’t answer.' });
}

// a walkie-talkie message (up to about 10 seconds) re-spoken in the member's chosen voice
async function speechToSpeech(req, res, key, voiceId) {
  if (!(await findVoice(key, voiceId))) return send(res, 400, { error: 'Pick one of the Nexellant voices.' });
  const type = String((req.headers || {})['content-type'] || '').split(';')[0].trim();
  if (!/^audio\/[a-z0-9.+-]+$/i.test(type)) return send(res, 400, { error: 'Send a recording.' });
  const parts = []; let size = 0;
  if (Buffer.isBuffer(req.body)) { parts.push(req.body); size = req.body.length }
  else for await (const c of req) { size += c.length; if (size > 600000) return send(res, 413, { error: 'That message is too long.' }); parts.push(c) }
  if (size < 500 || size > 600000) return send(res, 400, { error: 'That recording is too short or too long.' });
  const form = new FormData();
  form.append('audio', new Blob([Buffer.concat(parts)], { type }), 'talk.' + (type.split('/')[1] || 'webm').replace(/[^a-z0-9]/gi, ''));
  form.append('model_id', 'eleven_multilingual_sts_v2');
  form.append('remove_background_noise', 'true');
  let r;
  try { r = await fetch(`https://api.elevenlabs.io/v1/speech-to-speech/${voiceId}?output_format=mp3_44100_64`, { method: 'POST', headers: { 'xi-api-key': key, Accept: 'audio/mpeg' }, body: form }) }
  catch (_) { return send(res, 502, { error: 'Couldn’t reach the AI voice service.' }) }
  if (!r.ok) return send(res, 502, { error: (await why(r)).error });
  const audio = Buffer.from(await r.arrayBuffer());
  res.statusCode = 200; res.setHeader('Content-Type', 'audio/mpeg'); res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Content-Length', String(audio.length)); res.end(audio);
}

// /api/voice?test=1: says in plain words whether the AI voice works (one tiny line, a few characters of the account)
async function selfTest(req, res, key) {
  if (!key) return send(res, 200, { works: false, answer: 'There is no ElevenLabs key on this website yet. Add ELEVENLABS_API_KEY in Vercel, then redeploy.' });
  const ip = String((req.headers['x-forwarded-for'] || '').split(',')[0].trim() || '?');
  if (limited(ip, Date.now())) return send(res, 429, { works: false, answer: 'Wait a minute, then try again.' });
  let r;
  try {
    r = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${(await voices(key))[0].id}?output_format=mp3_22050_32`, {
      method: 'POST', headers: { 'xi-api-key': key, 'Content-Type': 'application/json', Accept: 'audio/mpeg' },
      body: JSON.stringify({ text: 'Hi!', model_id: 'eleven_flash_v2_5' }),
    });
  } catch (_) { return send(res, 200, { works: false, answer: 'The website couldn’t reach ElevenLabs.' }) }
  if (r.ok) return send(res, 200, { works: true, answer: 'The AI voice works.' });
  return send(res, 200, { works: false, answer: (await why(r)).error });
}

