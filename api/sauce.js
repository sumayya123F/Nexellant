// "sauce?": when a friend asks, in a comment on a profile, where its picture comes from.
//   POST /api/sauce { code, key, id }   (id: the comment just written) → { ok: true, answered: true|false }
// People answer these questions: the profile's owner and their friends get an Answer button under the question
// (nx/profile.js). Nexellant Helper only adds what Nexellant's own records know, with no AI and nothing to pay:
// - Nexellant's own pictures: which picture it is, with a button to the game when it's a game icon.
// - Camera photos: "A photo [name] took with their camera on Nexellant."
// - Uploaded pictures: "added by [name]" and the uploader's own credit if they gave one; the owner or a friend answers.
// Each question is answered once. The profile's owner can delete the answer like any comment.
const nx = require('./_nx.js');
const limited = nx.limiter(30, 10 * 60000);

// the plain words people use to ask (nx/profile.js shows its Answer button for the same ones)
const PLAIN = /\b(sauce|source|src)\b|\b(where|who).{0,40}\b(pfp|avatar|pic|picture|photo|image|drawing|art)\b/i;

// Nexellant's own pictures (nx/views.js shows the same ones)
const PICS = { person: 'person', cat: 'cat', robot: 'robot', fox: 'fox', bear: 'bear', bunny: 'bunny', owl: 'owl', alien: 'alien', monster: 'monster' };
const GAMES = ['GRIDLOCK', 'VYRO', 'Mind Vault', 'PetalPop', 'Last Card', 'Boat Simulation'];
function fromRecords(id) {
  const [kind, v] = String(id || '').split(':');
  if (kind === 'pic' && PICS[v]) return `That's the ${PICS[v]} picture, one of Nexellant's own pictures.`;
  if (kind === 'game' && GAMES.includes(v)) return `That's the ${v} icon, from Nexellant's game ${v}. [Open ${v}](#/game/${v})`;
  return 'That\'s Nexellant\'s own standard profile picture.';
}

module.exports = async function handler(req, res) {
  if (req.method === 'GET') return nx.send(res, 200, { ok: nx.svcReady() });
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
    if (!PLAIN.test(String(ctx.body || ''))) return nx.send(res, 200, { ok: true, answered: false });
    const av = ctx.avatar || {}, owner = nx.text(ctx.owner, 20) || 'the player';
    let reply;
    if (av.k !== 'img' || !ctx.img) reply = fromRecords(av.id);
    else if (av.cam) reply = `A photo ${owner} took with their camera on Nexellant.`;
    else { const credit = nx.text(av.src, 200);   // an uploaded picture: people know best, so leave it to them
      reply = `${owner} uploaded this picture${credit ? ` and credits: ${credit}` : ''}. ${owner} or a friend can answer where it comes from.` }
    await nx.svc('nx_svc_reply', { p_comment: id, p_body: reply });
    return nx.send(res, 200, { ok: true, answered: true });
  } catch (e) {
    console.error('sauce:', e && e.message);
    return nx.send(res, 502, { ok: false });
  }
};
