// Profile pictures: an uploaded picture or a camera photo becomes your avatar only after it has been checked (by Claude, or for free on the device).
//   GET  /api/avatar → { ok, mode }   (ok is false until SUPABASE_SERVICE_ROLE_KEY is set; the profile page then hides Upload
//        and Camera, and the website's own pictures still work. mode: 'claude' with ANTHROPIC_API_KEY, else 'device', the free check)
//   POST /api/avatar { code, key, img: "data:image/webp;base64,…" (a small square picture), cam: true|false, src: "credit", dev: { Porn, Hentai, Sexy } (the device check's scores) }
//        → { ok: true }  or  { ok: false, error }   (error is a friendly sentence for the player)
// Refused: anything unsuitable for a games website children use, and pictures that show personal details.
// Photos of people are allowed. Nothing is kept unless the picture is accepted.
const nx = require('./_nx.js');
const limited = nx.limiter(12, 10 * 60000);
const MAX_IMG = 400000;

const CHECK = `You check profile pictures for Nexellant, a games website that children use. Each picture is shown as the avatar on a player's profile, where their friends and followers see it.

Accept the picture unless it shows any of these:
- nudity, sexual or suggestive content
- violence, blood, gore, self-harm, weapons aimed at someone, or frightening or disturbing images
- drugs, alcohol or smoking shown positively
- hate symbols, insults, rude gestures or rude words
- personal details someone could use to find or contact a person: a home address, phone number, email address, full name with a school, ID cards, passports, bank cards, tickets, documents, car number plates, QR codes, or screens showing private information

Photos of people, faces, selfies, pets, drawings, game art and cartoons are fine. Do not refuse a picture only because it shows a person.

Answer with JSON only: {"ok": true} or {"ok": false, "reason": "one short, kind sentence for a child saying what to change, without repeating any personal detail you saw"}.`;

async function check(c, img) {
  const r = await nx.ask(c, { max_tokens: 2000, output_config: { effort: 'low' }, system: CHECK,
    messages: [{ role: 'user', content: [{ type: 'image', source: { type: 'base64', ...img } }, { type: 'text', text: 'Can this be my profile picture?' }] }] });
  if (r.stop_reason === 'refusal') return { ok: false, reason: 'This picture can\'t be used on Nexellant. Try another one.' };
  const j = nx.lastJson(nx.outText(r));
  if (!j || typeof j.ok !== 'boolean') throw new Error('unclear answer');
  return j.ok ? { ok: true } : { ok: false, reason: nx.text(j.reason, 200) || 'This picture can\'t be used on Nexellant. Try another one.' };
}

// Without the paid Anthropic key, the free check that runs on the player's own device (vendor/nsfwjs, nx/profile.js)
// is used instead: it sends its scores, and they are checked again here with the same limits.
const DEVICE = { bad: 0.3, sexy: 0.45 };   // Porn + Hentai, and Sexy: anything above these is refused
function deviceOk(d) {
  if (!d || typeof d !== 'object') return false;
  const n = k => { const v = Number(d[k]); return Number.isFinite(v) && v >= 0 && v <= 1 ? v : NaN };
  const porn = n('Porn'), hentai = n('Hentai'), sexy = n('Sexy');
  if ([porn, hentai, sexy].some(Number.isNaN)) return false;
  return porn + hentai < DEVICE.bad && sexy < DEVICE.sexy;
}

module.exports = async function handler(req, res) {
  const mode = !nx.svcReady() ? '' : nx.aiReady() ? 'claude' : 'device', on = !!mode;
  if (req.method === 'GET' && /[?&]test=1/.test(req.url || '')) {   // open /api/avatar?test=1 to see if saving pictures works
    if (!nx.svcReady()) return nx.send(res, 200, { works: false, answer: 'There is no Supabase secret key on this website yet. Add SUPABASE_SERVICE_ROLE_KEY in Vercel, then redeploy.' });
    try { await nx.svc('nx_svc_auth', { p_code: 'NX-TEST-00', p_key: 'test' }); return nx.send(res, 200, { works: true, answer: 'Saving pictures works. Check: ' + (mode === 'claude' ? 'Claude.' : 'free, on the player\'s device.') }) }
    catch (e) { return nx.send(res, 200, { works: false, answer: nx.dbWhy(e) }) }
  }
  if (req.method === 'GET') return nx.send(res, 200, { ok: on, mode });
  if (req.method !== 'POST') return nx.send(res, 405, { ok: false, error: 'Use POST.' });
  if (!nx.sameSite(req)) return nx.send(res, 403, { ok: false, error: 'Only Nexellant can use this.' });
  if (!on) return nx.send(res, 503, { ok: false, error: 'Uploading pictures isn\'t switched on yet. Choose one of Nexellant\'s pictures for now.' });
  if (limited(req)) return nx.send(res, 429, { ok: false, error: 'That\'s a lot of pictures in a short time. Wait a few minutes, then try again.' });
  const body = await nx.readBody(req, MAX_IMG + 4000); if (!body) return nx.send(res, 413, { ok: false, error: 'That picture is too big.' });
  const raw = String(body.img || ''), img = nx.dataUrl(raw);
  if (!img || raw.length > MAX_IMG) return nx.send(res, 400, { ok: false, error: 'That picture couldn\'t be read. Try another one.' });
  try {
    const code = await nx.who(body); if (!code) return nx.send(res, 403, { ok: false, error: 'Your profile couldn\'t be checked. Sign in again.' });
    if (mode === 'device') { if (!deviceOk(body.dev)) return nx.send(res, 200, { ok: false, error: 'This picture can\'t be used here. Try another one.' }) }
    else { const v = await check(nx.client(), img); if (!v.ok) return nx.send(res, 200, { ok: false, error: v.reason }) }
    await nx.svc('nx_svc_set_avatar', { p_code: code, p_img: raw, p_cam: !!body.cam, p_src: body.cam ? '' : nx.text(body.src, 200) });
    return nx.send(res, 200, { ok: true });
  } catch (e) {
    console.error('avatar:', e && e.message);
    if (e && e.db) return nx.send(res, 502, { ok: false, error: 'The picture couldn\'t be saved. ' + nx.dbWhy(e) });
    return nx.send(res, 502, { ok: false, error: 'The picture couldn\'t be checked just now. Try again in a moment.' });
  }
};
