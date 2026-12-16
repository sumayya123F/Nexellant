// The voice list (api/voice.js), with a pretend ElevenLabs: no key, a key that reads the account's voices, a key
// that isn't allowed to read them, and the owner's own list. Run: node tools/voice/list-test.js
let pass = 0, fail = 0; const t = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); c ? pass++ : fail++ };
const ACCOUNT = { voices: [
  { voice_id: 'EXAVITQu4vr4xnSDxMaL', name: 'Sarah', category: 'premade', labels: { gender: 'female', description: 'soft' } },
  { voice_id: 'JBFqnCBsd6RMkjVDRZzb', name: 'George - Warm Storyteller', category: 'premade', labels: { gender: 'male', descriptive: 'warm_storyteller' } },
  { voice_id: 'abcdefghij0123456789', name: 'Captain Nova', category: 'professional', labels: { gender: 'neutral' } },
  { voice_id: 'bad id!', name: 'Broken', category: 'premade' }] };
let mode = 'ok', calls = 0;
global.fetch = async (url, o) => { calls++; if (!/\/v1\/voices$/.test(url)) throw new Error('unexpected ' + url);
  if (mode === 'down') throw new Error('offline'); if (mode === 'denied') return { ok: false, status: 401, json: async () => ({}) };
  return { ok: true, status: 200, json: async () => ACCOUNT } };
const load = () => { delete require.cache[require.resolve('../../api/voice.js')]; return require('../../api/voice.js') };
const get = async h => { const res = { h: {}, setHeader(k, v) { this.h[k] = v }, end(b) { this.body = JSON.parse(b) } }; await h({ method: 'GET', headers: {}, url: '/api/voice' }, res); return res.body };
(async () => {
  delete process.env.ELEVENLABS_API_KEY; delete process.env.ELEVENLABS_VOICES;
  let j = await get(load()); t(!j.ok && j.voices.length >= 20 && calls === 0, `no key: "ok":false, still ${j.voices.length} ready-made voices to choose from, ElevenLabs not asked`);
  t(new Set(j.voices.map(v => v.id)).size === j.voices.length && j.voices.every(v => /^[A-Za-z0-9]{20}$/.test(v.id) && v.name), 'the ready-made list has no repeats and only proper voice ids');
  process.env.ELEVENLABS_API_KEY = 'test-key'; mode = 'ok'; calls = 0;
  let h = load(); j = await get(h); const names = j.voices.map(v => v.name);
  t(j.ok && j.voices.length === 3, 'with a key: the account\'s own voices are listed (' + names.join(' · ') + ')');
  t(names.includes('Sarah (soft, woman)') && names.includes('George (warm storyteller, man)') && names[0] === 'Captain Nova', 'friendly names; voices the owner added come first, then the ready-made ones');
  t(!names.some(n => /Broken/.test(n)), 'broken entries are skipped');
  await get(h); t(calls === 1, 'the list is kept for an hour (ElevenLabs asked once)');
  mode = 'denied'; calls = 0; h = load(); j = await get(h); t(j.ok && j.voices.length >= 20, 'a key that may not read voices: the ready-made list is used instead');
  mode = 'down'; h = load(); j = await get(h); t(j.ok && j.voices.length >= 20, 'ElevenLabs not answering: the ready-made list is used instead');
  process.env.ELEVENLABS_VOICES = 'abcdefghij0123456789:Nova,EXAVITQu4vr4xnSDxMaL:Sarah'; mode = 'ok'; calls = 0; h = load(); j = await get(h);
  t(j.voices.length === 2 && j.voices[0].name === 'Nova' && calls === 0, 'the owner\'s own ELEVENLABS_VOICES list wins');
  // Saying a line and changing your voice: the chosen voice is used; a voice saved earlier from the built-in list still works.
  delete process.env.ELEVENLABS_VOICES; mode = 'ok'; h = load(); let lastUrl = '';
  const real = global.fetch; global.fetch = async (url, o) => { if (/text-to-speech|speech-to-speech/.test(url)) { lastUrl = url; return { ok: true, status: 200, arrayBuffer: async () => new ArrayBuffer(4), headers: { get: () => 'audio/mpeg' } } } return real(url, o) };
  let ipN = 0; const post = async (url, body, type = 'application/json') => { const res = { code: 0, h: {}, setHeader(k, v) { this.h[k] = v }, end(b) { this.body = b } };
    const buf = Buffer.from(typeof body === 'string' ? body : JSON.stringify(body)); const req = require('stream').Readable.from([buf]);
    Object.assign(req, { method: 'POST', url, headers: { 'content-type': type, 'content-length': String(buf.length), host: 'nx.test', origin: 'https://nx.test', 'x-forwarded-for': '10.0.0.' + (++ipN) } });
    res.statusCode = 200; await h(req, res); return { code: res.statusCode, body: res.body } };
  await post('/api/voice', { text: 'Hello there', voice: 'abcdefghij0123456789' }); t(/text-to-speech\/abcdefghij0123456789/.test(lastUrl), 'saying a line uses the voice you picked from the account');
  lastUrl = ''; await post('/api/voice', { text: 'Hello there', voice: 'pNInz6obpgDQGcFmaJgB' }); t(/text-to-speech\/pNInz6obpgDQGcFmaJgB/.test(lastUrl), 'a voice saved earlier (Adam) still works');
  lastUrl = ''; await post('/api/voice', { text: 'Hello there', voice: 'nosuchvoice123456789' }); t(/text-to-speech\/abcdefghij0123456789/.test(lastUrl), 'an unknown voice falls back to the first one');
  lastUrl = ''; let r = await post('/api/voice?sts=EXAVITQu4vr4xnSDxMaL', 'a'.repeat(800), 'audio/webm'); t(/speech-to-speech\/EXAVITQu4vr4xnSDxMaL/.test(lastUrl), 'changing your voice in a call works with an account voice');
  lastUrl = ''; r = await post('/api/voice?sts=nosuchvoice123456789', 'a'.repeat(800), 'audio/webm'); t(r.code === 400 && !lastUrl, 'changing your voice to an unknown voice is refused');
  console.log(fail ? `${fail} FAILED, ${pass} passed` : `ALL ${pass} PASS`); process.exit(fail ? 1 : 0) })();
