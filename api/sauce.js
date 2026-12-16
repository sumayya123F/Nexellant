// "sauce?": when a friend asks, in a comment on a profile, where its picture comes from, Nexellant Helper answers under it.
//   POST /api/sauce { code, key, id }   (id: the comment just written) → { ok: true, answered: true|false }
// - Nexellant's own pictures are answered from Nexellant's records, with a button to the game they come from.
// - Camera photos: "A photo [name] took with their camera on Nexellant."
// - Uploaded pictures: Claude looks at the picture and searches the web, and gives a link only when it clearly matches;
//   otherwise it says it couldn't confirm, with "added by [name]" and the uploader's own credit if they gave one.
// Each picture is looked up once (the answer is kept), and each question is answered once. The profile's owner can
// delete the answer like any comment. Without ANTHROPIC_API_KEY, only plainly worded questions ("sauce?", "source?")
// are recognised, and uploaded pictures get the "couldn't confirm" answer.
const crypto = require('crypto');
const nx = require('./_nx.js');
const limited = nx.limiter(30, 10 * 60000);

// questions about the picture, in many words; anything else isn't sent to Claude at all
const MAYBE = /\b(sauce|source|src|credits?|artist|who (drew|made|took|painted)|where('?s| is| did| does| do|.{0,30}\bfrom)|what('?s| is) (this|that|it|your)|pfp|avatar|pic|picture|photo|image|drawing|art)\b|\?/i;
const PLAIN = /\b(sauce|source|src)\b|\b(where|who).{0,40}\b(pfp|avatar|pic|picture|photo|image|drawing|art)\b/i;

// Nexellant's own pictures (nx/views.js shows the same ones)
const PICS = { person: 'person', cat: 'cat', robot: 'robot', fox: 'fox', bear: 'bear', bunny: 'bunny', owl: 'owl', alien: 'alien', monster: 'monster' };
const GAMES = ['GRIDLOCK', 'VYRO', 'NONOTUNE', 'Mind Vault', 'PetalPop', 'JAMBOX', 'UNO', 'Boat Simulation'];
function fromRecords(id) {
  const [kind, v] = String(id || '').split(':');
  if (kind === 'pic' && PICS[v]) return `That's the ${PICS[v]} character from JAMBOX, one of Nexellant's own pictures. [Open JAMBOX](#/game/JAMBOX)`;
  if (kind === 'game' && GAMES.includes(v)) return `That's the ${v} icon, from Nexellant's game ${v}. [Open ${v}](#/game/${v})`;
  return 'That\'s Nexellant\'s own standard profile picture.';
}

async function isAsking(c, body) {
  if (!MAYBE.test(body)) return false;
  if (!c) return PLAIN.test(body);
  const r = await nx.ask(c, { max_tokens: 1000, output_config: { effort: 'low' },
    system: 'A friend wrote a comment on a player\'s profile on a games website. Decide whether the comment asks where the player\'s profile picture comes from, what it is, or who made it (people often write just "sauce?" or "source?", in any language or slang). Answer with JSON only: {"asks": true} or {"asks": false}.',
    messages: [{ role: 'user', content: 'The comment: ' + JSON.stringify(body) }] });
  if (r.stop_reason === 'refusal') return false;
  const j = nx.lastJson(nx.outText(r)); return !!(j && j.asks === true);
}

const LOOKUP = `You find where a picture comes from, for "sauce?" questions on a games website for children. Look at the picture, describe to yourself what it shows (a character, an artwork, a scene, a photo), and search the web for where it comes from: the game, show, film, artist or original post.

Only report a source when you are confident it is this exact picture or clearly the same character or artwork, and the page you found shows it. Never guess. If you can't confirm it, say so.

End your answer with JSON only, on the last line:
{"found": true, "what": "a few words naming what it is, e.g. the character Mira from the game Skyward", "url": "https://the page that shows the source"}
or {"found": false}`;

async function lookUp(c, img) {
  const messages = [{ role: 'user', content: [{ type: 'image', source: { type: 'base64', ...img } }, { type: 'text', text: 'Where does this picture come from?' }] }];
  let r;
  for (let i = 0; i < 4; i++) {
    r = await nx.ask(c, { max_tokens: 6000, output_config: { effort: 'medium' }, system: LOOKUP, messages,
      tools: [{ type: 'web_search_20260318', name: 'web_search', max_uses: 5 }] });
    if (r.stop_reason !== 'pause_turn') break;
    messages.push({ role: 'assistant', content: r.content });   // the search is still going: let it finish
  }
  if (!r || r.stop_reason === 'refusal') return { found: false };
  const j = nx.lastJson(nx.outText(r)) || {};
  let url = '';
  try { const u = new URL(String(j.url || '')); if (u.protocol === 'https:' && !u.username && !u.password) url = u.href } catch (_) {}
  return j.found === true && url ? { found: true, what: nx.text(j.what, 120), url } : { found: false };
}

module.exports = async function handler(req, res) {
  if (req.method === 'GET') return nx.send(res, 200, { ok: nx.svcReady(), ai: nx.aiReady() });
  if (req.method !== 'POST') return nx.send(res, 405, { ok: false, error: 'Use POST.' });
  if (!nx.sameSite(req)) return nx.send(res, 403, { ok: false, error: 'Only Nexellant can use this.' });
  if (!nx.svcReady()) return nx.send(res, 503, { ok: false, error: 'Not switched on yet.' });
  if (limited(req)) return nx.send(res, 429, { ok: false, error: 'Too many questions. Wait a little.' });
  const body = await nx.readBody(req, 4000); if (!body) return nx.send(res, 413, { ok: false });
  try {
    if (!await nx.who(body)) return nx.send(res, 403, { ok: false, error: 'Your profile couldn\'t be checked.' });
    const id = String(body.id || ''); if (!/^[0-9a-z]{10}$/.test(id)) return nx.send(res, 400, { ok: false });
    const ctx = await nx.svc('nx_svc_sauce_ctx', { p_comment: id });
    if (!ctx || ctx.helper || ctx.answered) return nx.send(res, 200, { ok: true, answered: false });
    const c = nx.aiReady() ? nx.client() : null;
    if (!await isAsking(c, String(ctx.body || ''))) return nx.send(res, 200, { ok: true, answered: false });
    const av = ctx.avatar || {}, owner = nx.text(ctx.owner, 20) || 'the player';
    let reply;
    if (av.k !== 'img' || !ctx.img) reply = fromRecords(av.id);
    else if (av.cam) reply = `A photo ${owner} took with their camera on Nexellant.`;
    else {
      const img = nx.dataUrl(ctx.img), key = 'img:' + crypto.createHash('sha256').update(String(ctx.img)).digest('hex');
      let a = await nx.svc('nx_svc_cache_get', { p_k: key });
      if (!a && c && img) { a = await lookUp(c, img); await nx.svc('nx_svc_cache_put', { p_k: key, p_answer: a }) }
      const credit = nx.text(av.src, 200);
      reply = a && a.found ? `This looks like ${a.what}. Source: ${a.url}${credit ? ` (${owner}'s credit: ${credit})` : ''}`
        : `I couldn't confirm where this picture comes from. Added by ${owner}${credit ? `, who credits: ${credit}` : ''}.`;
    }
    await nx.svc('nx_svc_reply', { p_comment: id, p_body: reply });
    return nx.send(res, 200, { ok: true, answered: true });
  } catch (e) {
    console.error('sauce:', e && e.message);
    return nx.send(res, 502, { ok: false });
  }
};
