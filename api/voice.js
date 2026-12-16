// Nexellant AI voice for game calls: turns a short typed line into speech with ElevenLabs.
// The ElevenLabs key never reaches the browser: it lives in the Vercel environment variable ELEVENLABS_API_KEY
// (Vercel → the project → Settings → Environment Variables), and only this function uses it.
//   GET  /api/voice                      → { ok, voices: [{ id, name }] }   (ok is false until the key is set; the voices are listed either way)
//   POST /api/voice  { text, voice }     → audio/mpeg
//   POST /api/voice  { text, sing: 'female' | 'male' }  → JSON { audio: base64 mp3, a: { c: chars, s: starts, e: ends } }
//        JAMBOX's real singing voice: one lyric line spoken by a singer voice, with the time of every letter, so the
//        page can tune each syllable to the song's notes. Optional: ELEVENLABS_SING_FEMALE / ELEVENLABS_SING_MALE.
//   POST /api/voice?sts=<voiceId>  (body: a short recording, audio/*)  → audio/mpeg
//        Meeting Room walkie-talkie: what a member said, in the AI voice they picked in their profile (speech to speech).
// Optional: ELEVENLABS_VOICES = "voiceId:Name,voiceId:Name" to offer other voices.

const DEFAULT_VOICES = [
  { id: '21m00Tcm4TlvDq8ikWAM', name: 'Rachel (calm)' },
  { id: 'AZnzlk1XvdvUeBnXmlld', name: 'Domi (bold)' },
  { id: 'pNInz6obpgDQGcFmaJgB', name: 'Adam (deep)' },
  { id: 'TxGEqnHWrfWFTfGW9XjX', name: 'Josh (young)' },
];
const MAX_TEXT = 200;            // characters per line
const PER_MINUTE = 30;           // lines per person per minute (a JAMBOX song asks for one per lyric line)
const SING = { female: '21m00Tcm4TlvDq8ikWAM', male: 'TxGEqnHWrfWFTfGW9XjX' };   // Rachel, Josh
const BAD = ['fuck', 'shit', 'bitch', 'cunt', 'dick', 'pussy', 'nigg', 'fag', 'slut', 'whore', 'bastard', 'asshole', 'cock', 'penis',
  'vagina', 'porn', 'rape', 'nazi', 'hitler', 'retard', 'wank', 'twat', 'boob'];

function voices() {
  const raw = process.env.ELEVENLABS_VOICES;
  if (!raw) return DEFAULT_VOICES;
  const list = raw.split(',').map(s => s.trim()).filter(Boolean).map(s => {
    const i = s.indexOf(':'); const id = (i < 0 ? s : s.slice(0, i)).trim(), name = (i < 0 ? id : s.slice(i + 1)).trim();
    return /^[A-Za-z0-9]{10,40}$/.test(id) ? { id, name: name.slice(0, 30) || id } : null;
  }).filter(Boolean);
  return list.length ? list : DEFAULT_VOICES;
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
  res.statusCode = code; res.setHeader('Content-Type', 'application/json'); res.setHeader('Cache-Control', 'no-store');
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
  if (req.method === 'GET') return send(res, 200, { ok: !!key, voices: voices() });   // the list even before the key is set, so players can choose
  if (req.method !== 'POST') { res.setHeader('Allow', 'GET, POST'); return send(res, 405, { error: 'Use GET or POST.' }) }
  if (!key) return send(res, 503, { error: 'The AI voice isn’t set up on this website yet.' });
  if (!sameSite(req)) return send(res, 403, { error: 'Only Nexellant pages can use the AI voice.' });
  const ip = String((req.headers['x-forwarded-for'] || '').split(',')[0].trim() || req.headers['x-real-ip'] || (req.socket && req.socket.remoteAddress) || '?');
  if (limited(ip, Date.now())) return send(res, 429, { error: 'Slow down a little — try again in a minute.' });

  const sts = /[?&]sts=([A-Za-z0-9]{10,40})/.exec(req.url || '');
  if (sts) return speechToSpeech(req, res, key, sts[1]);
  const body = await readBody(req), text = clean(body.text || '');
  if (!text || !/[\p{L}\p{N}]/u.test(text)) return send(res, 400, { error: 'Type something to say.' });
  const list = voices(), v = list.find(x => x.id === body.voice) || list[0];
  if (body.sing) return singLine(res, key, text, body.sing === 'male' ? 'male' : 'female');

  let r;
  try {
    r = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${v.id}?output_format=mp3_44100_64`, {
      method: 'POST',
      headers: { 'xi-api-key': key, 'Content-Type': 'application/json', Accept: 'audio/mpeg' },
      body: JSON.stringify({ text, model_id: 'eleven_flash_v2_5', voice_settings: { stability: 0.45, similarity_boost: 0.75 } }),
    });
  } catch (_) { return send(res, 502, { error: 'Couldn’t reach the AI voice service.' }) }
  if (!r.ok) {
    const msg = r.status === 401 ? 'The AI voice key isn’t working — the website owner needs to check it.'
      : r.status === 429 ? 'The AI voice is busy — try again in a moment.'
      : /quota/i.test(await r.text().catch(() => '')) ? 'The AI voice has used up its characters for now.' : 'The AI voice didn’t answer.';
    return send(res, 502, { error: msg });
  }
  const audio = Buffer.from(await r.arrayBuffer());
  res.statusCode = 200; res.setHeader('Content-Type', 'audio/mpeg'); res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Content-Length', String(audio.length)); res.end(audio);
};
module.exports.clean = clean;

async function singLine(res, key, text, g) {
  const env = g === 'male' ? process.env.ELEVENLABS_SING_MALE : process.env.ELEVENLABS_SING_FEMALE;
  const id = /^[A-Za-z0-9]{10,40}$/.test(env || '') ? env : SING[g];
  let r;
  try {
    r = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${id}/with-timestamps?output_format=mp3_44100_128`, {
      method: 'POST', headers: { 'xi-api-key': key, 'Content-Type': 'application/json' },
      body: JSON.stringify({ text, model_id: 'eleven_multilingual_v2', voice_settings: { stability: 0.6, similarity_boost: 0.8, style: 0.2 } }),
    });
  } catch (_) { return send(res, 502, { error: 'Couldn’t reach the AI voice service.' }) }
  if (!r.ok) return send(res, 502, { error: r.status === 401 ? 'The AI voice key isn’t working.' : r.status === 429 ? 'The AI voice is busy — try again in a moment.' : 'The AI voice didn’t answer.' });
  let j; try { j = await r.json() } catch (_) { return send(res, 502, { error: 'The AI voice didn’t answer.' }) }
  const al = j.alignment || j.normalized_alignment || {};
  if (!j.audio_base64 || !Array.isArray(al.characters)) return send(res, 502, { error: 'The AI voice didn’t answer.' });
  return send(res, 200, { audio: j.audio_base64, a: { c: al.characters, s: al.character_start_times_seconds, e: al.character_end_times_seconds } });
}

// a walkie-talkie message (up to about 10 seconds) re-spoken in the member's chosen voice
async function speechToSpeech(req, res, key, voiceId) {
  if (!voices().some(v => v.id === voiceId)) return send(res, 400, { error: 'Pick one of the Nexellant voices.' });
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
  if (!r.ok) return send(res, 502, { error: r.status === 401 ? 'The AI voice key isn’t working — the website owner needs to check it.' : r.status === 429 ? 'The AI voice is busy — try again in a moment.' : 'The AI voice didn’t answer.' });
  const audio = Buffer.from(await r.arrayBuffer());
  res.statusCode = 200; res.setHeader('Content-Type', 'audio/mpeg'); res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Content-Length', String(audio.length)); res.end(audio);
}
