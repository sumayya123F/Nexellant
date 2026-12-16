// Profile pictures: an uploaded picture or a camera photo becomes your avatar only after Claude has checked it.
//   GET  /api/avatar → { ok }   (false until ANTHROPIC_API_KEY and SUPABASE_SERVICE_ROLE_KEY are set; the profile page then
//                                hides Upload and Camera, and Nexellant's own pictures still work)
//   POST /api/avatar { code, key, img: "data:image/webp;base64,…" (a small square picture), cam: true|false, src: "credit" }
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

module.exports = async function handler(req, res) {
  const on = nx.aiReady() && nx.svcReady();
  if (req.method === 'GET') return nx.send(res, 200, { ok: on });
  if (req.method !== 'POST') return nx.send(res, 405, { ok: false, error: 'Use POST.' });
  if (!nx.sameSite(req)) return nx.send(res, 403, { ok: false, error: 'Only Nexellant can use this.' });
  if (!on) return nx.send(res, 503, { ok: false, error: 'Uploading pictures isn\'t switched on yet. Choose one of Nexellant\'s pictures for now.' });
  if (limited(req)) return nx.send(res, 429, { ok: false, error: 'That\'s a lot of pictures in a short time. Wait a few minutes, then try again.' });
  const body = await nx.readBody(req, MAX_IMG + 4000); if (!body) return nx.send(res, 413, { ok: false, error: 'That picture is too big.' });
  const raw = String(body.img || ''), img = nx.dataUrl(raw);
  if (!img || raw.length > MAX_IMG) return nx.send(res, 400, { ok: false, error: 'That picture couldn\'t be read. Try another one.' });
  try {
    const code = await nx.who(body); if (!code) return nx.send(res, 403, { ok: false, error: 'Your profile couldn\'t be checked. Sign in again.' });
    const v = await check(nx.client(), img);
    if (!v.ok) return nx.send(res, 200, { ok: false, error: v.reason });
    await nx.svc('nx_svc_set_avatar', { p_code: code, p_img: raw, p_cam: !!body.cam, p_src: body.cam ? '' : nx.text(body.src, 200) });
    return nx.send(res, 200, { ok: true });
  } catch (e) {
    console.error('avatar:', e && e.message);
    return nx.send(res, 502, { ok: false, error: 'The picture couldn\'t be checked just now. Try again in a moment.' });
  }
};
