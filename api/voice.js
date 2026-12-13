// Nexellant AI voice for game calls: turns a short typed line into speech with ElevenLabs.
// The ElevenLabs key never reaches the browser: it lives in the Vercel environment variable ELEVENLABS_API_KEY
// (Vercel → the project → Settings → Environment Variables), and only this function uses it.
//   GET  /api/voice                      → { ok, voices: [{ id, name }] }   (ok is false until the key is set)
//   POST /api/voice  { text, voice }     → audio/mpeg
// Optional: ELEVENLABS_VOICES = "voiceId:Name,voiceId:Name" to offer other voices.

const DEFAULT_VOICES = [
  { id: '21m00Tcm4TlvDq8ikWAM', name: 'Rachel (calm)' },
  { id: 'AZnzlk1XvdvUeBnXmlld', name: 'Domi (bold)' },
  { id: 'pNInz6obpgDQGcFmaJgB', name: 'Adam (deep)' },
  { id: 'TxGEqnHWrfWFTfGW9XjX', name: 'Josh (young)' },
];
const MAX_TEXT = 200;            // characters per line
const PER_MINUTE = 12;           // lines per person per minute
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
  if (req.method === 'GET') return send(res, 200, { ok: !!key, voices: key ? voices() : [] });
  if (req.method !== 'POST') { res.setHeader('Allow', 'GET, POST'); return send(res, 405, { error: 'Use GET or POST.' }) }
  if (!key) return send(res, 503, { error: 'The AI voice isn’t set up on this website yet.' });
  if (!sameSite(req)) return send(res, 403, { error: 'Only Nexellant pages can use the AI voice.' });
  const ip = String((req.headers['x-forwarded-for'] || '').split(',')[0].trim() || req.headers['x-real-ip'] || (req.socket && req.socket.remoteAddress) || '?');
  if (limited(ip, Date.now())) return send(res, 429, { error: 'Slow down a little — try again in a minute.' });

  const body = await readBody(req), text = clean(body.text || '');
  if (!text || !/[\p{L}\p{N}]/u.test(text)) return send(res, 400, { error: 'Type something to say.' });
  const list = voices(), v = list.find(x => x.id === body.voice) || list[0];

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
