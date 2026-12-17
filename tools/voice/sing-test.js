// The singing voice and the plain-words errors of api/voice.js, with a pretend ElevenLabs. Run: node tools/voice/sing-test.js
const V = require(require('path').join(__dirname, '../../api/voice.js'));
let pass = 0, fail = 0; const ok = (c, n, x = '') => { c ? pass++ : fail++; console.log((c ? 'PASS ' : 'FAIL ') + n, x) };
function mkRes() { const r = { headers: {}, statusCode: 0, body: '', setHeader(k, v) { this.headers[k] = v }, end(b) { this.body = b; this.done() } }; r.p = new Promise(ok => r.done = ok); return r }
const req = (method, url, body) => ({ method, url, body, headers: { host: 'x.app', origin: 'https://x.app', 'x-forwarded-for': '1.2.3.' + Math.floor(Math.random() * 250) } });
let calls = [];
const jres = (status, obj) => ({ ok: status < 300, status, json: async () => obj, text: async () => JSON.stringify(obj), arrayBuffer: async () => new ArrayBuffer(8) });
(async () => {
  process.env.ELEVENLABS_API_KEY = 'k';
  // 1. the old Rachel voice is missing: the next singer is used
  global.fetch = async (u, o) => { calls.push(u); if (u.endsWith('/v1/voices')) return jres(200, { voices: [{ voice_id: 'EXAVITQu4vr4xnSDxMaL', name: 'Sarah', category: 'premade', labels: { gender: 'female' } }] });
    if (u.includes('21m00Tcm4TlvDq8ikWAM')) return jres(404, { detail: { status: 'voice_not_found', message: 'A voice with the voice_id 21m00Tcm4TlvDq8ikWAM was not found.' } });
    return jres(200, { audio_base64: 'AAAA', alignment: { characters: ['h', 'i'], character_start_times_seconds: [0, .1], character_end_times_seconds: [.1, .2] } }) };
  let res = mkRes(); V(req('POST', '/api/voice', { text: 'hello there', sing: 'female' }), res); await res.p;
  ok(res.statusCode === 200 && calls.some(u => u.includes('EXAVITQu4vr4xnSDxMaL/with-timestamps')), 'a missing old singer voice: the next one sings', res.statusCode);
  calls = []; res = mkRes(); V(req('POST', '/api/voice', { text: 'again', sing: 'female' }), res); await res.p;
  ok(res.statusCode === 200 && !calls.some(u => u.includes('21m00')), 'the singer that worked is remembered');
  // 2. free plan blocked
  global.fetch = async u => u.endsWith('/v1/voices') ? jres(200, { voices: [] }) : jres(401, { detail: { status: 'detected_unusual_activity', message: 'Unusual activity detected. Free Tier usage disabled.' } });
  res = mkRes(); V(req('POST', '/api/voice', { text: 'boom', sing: 'male' }), res); await res.p;
  ok(res.statusCode === 502 && /blocked its free plan/.test(JSON.parse(res.body).error), 'a blocked free plan is explained', JSON.parse(res.body).error);
  // 3. missing permissions on a call line
  global.fetch = async u => jres(401, { detail: { status: 'missing_permissions', message: 'The API key you used is missing the permission text_to_speech' } });
  res = mkRes(); V(req('POST', '/api/voice', { text: 'hello', voice: 'EXAVITQu4vr4xnSDxMaL' }), res); await res.p;
  ok(/turn on Text to Speech/.test(JSON.parse(res.body).error), 'missing permission is explained', JSON.parse(res.body).error);
  // 4. the self test
  global.fetch = async u => u.endsWith('/v1/voices') ? jres(200, { voices: [] }) : jres(200, {});
  res = mkRes(); V(req('GET', '/api/voice?test=1'), res); await res.p; ok(JSON.parse(res.body).works === true, 'self test: works');
  global.fetch = async u => jres(401, { detail: { status: 'invalid_api_key', message: 'Invalid API key' } });
  res = mkRes(); V(req('GET', '/api/voice?test=1'), res); await res.p; ok(/key isn’t working/.test(JSON.parse(res.body).answer), 'self test: a wrong key', JSON.parse(res.body).answer);
  delete process.env.ELEVENLABS_API_KEY; res = mkRes(); V(req('GET', '/api/voice?test=1'), res); await res.p; ok(/no ElevenLabs key/.test(JSON.parse(res.body).answer), 'self test: no key');
  console.log(pass, 'passed', fail, 'failed');
})();
