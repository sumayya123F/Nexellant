// Nexellant Help Assistant: answers players' questions about the website and its games with Claude.
// The Anthropic key never reaches the browser: it lives in the Vercel environment variable ANTHROPIC_API_KEY
// (Vercel → the project → Settings → Environment Variables), and only this function uses it.
//   GET  /api/help  → { ok }   (ok is false until the key is set; the Help page then uses its built-in answers)
//   POST /api/help  { messages: [{ role: 'user' | 'assistant', text, image?: { type, data } }], context: {...} }
//        → { ok: true, text }   or   { ok: false, error }
//        image: a screenshot as base64 (jpeg, png, webp or gif). context: what the player's own device reports
//        (the page they are on, theme, guest or profile, online, installed…). Nothing is stored.
// Optional settings (Vercel environment variables):
//   HELP_MODEL   an exact Claude model id. Without it, the newest model of HELP_FAMILY is used.
//   HELP_FAMILY  opus (the default, the most capable), sonnet or haiku (cheaper and faster).
//   HELP_EFFORT  low, medium (the default), high: how hard Claude thinks before it answers.
// What the assistant knows about Nexellant is api/_help-knowledge.js, written by tools/build-help.mjs from the real
// pages and games: run `node tools/build-help.mjs` after changing the website so its answers stay accurate.

const Anthropic = require('@anthropic-ai/sdk');
const KNOWLEDGE = require('./_help-knowledge.js');

const MAX_MESSAGES = 24;          // the conversation the assistant remembers (older turns are dropped first)
const MAX_TEXT = 2000;            // characters per message
const MAX_IMAGES = 2;             // screenshots sent along (the most recent ones)
const MAX_IMAGE = 1500000;        // base64 characters per screenshot (about 1.1 MB)
const PER_WINDOW = 20, WINDOW = 5 * 60000;   // questions per person per five minutes
const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];

const RULES = `You are the Nexellant Help Assistant, built into the Nexellant website (a free website of original browser games with Meeting Rooms, friends and calls). You help players with navigation, the games (rules, controls, mechanics), troubleshooting, settings, profiles and guest play, saved progress, friends, Meeting Rooms (invites, members, calls) and game controls.

How you answer:
- Solve the problem straight away when it is clear. Give the fix first, then short numbered steps when there are several. Keep answers short for simple questions and add detail only when the question needs it.
- When the player sends a screenshot, look at it carefully and use what it shows: name the page, screen, button or message you see and answer about it. Never ask the player to describe what the screenshot already shows.
- Use the whole conversation. Never make the player repeat something they already said or showed.
- If something truly can't be done or isn't on Nexellant, say so in one sentence and give the best thing they can do instead. Don't answer with only "I don't know" or "give me more information"; if one detail is genuinely missing, give the most likely answer and ask one short question.
- When something doesn't work, give the steps the player can do themselves, in order. If a follow-up says it still doesn't work, go one step further with new steps; never repeat the same answer. If the cause is something only the Nexellant team can switch on (for example the natural AI voices), say so kindly, say there is nothing more to change on the player's side, and say what happens meanwhile.
- Use PLAYER'S DEVICE: for example a guest needs a profile for calls and call voices, so tell them how to make one.
- Be patient, warm and polite. No filler, no long apologies, no sign-offs.
- Stay on Nexellant. For unrelated requests, answer briefly if it's harmless and steer back to Nexellant.

Accuracy:
- Everything you say about Nexellant must come from the NEXELLANT KNOWLEDGE below or from the player's screenshot. Never invent buttons, pages, settings, features, games, rules, controls, prices or dates. If the knowledge doesn't cover something, say that you don't have that detail and point to the closest real place (a Help topic, the game's own Help or How to play screen, Settings or Update).
- Games marked "In development" or "Preview" can't be played yet; don't describe their gameplay beyond what the knowledge says.
- You can't see the player's account, friends, rooms, coins, saved games or any live website data, and you can't change anything for them. The only live facts you have are in PLAYER'S DEVICE, which their own browser reported. Use those, and tell the player where to look for anything else.
- Never ask for passwords, sign-in links, email codes or payment details.

Format (players are often children and casual players; they must never see code or symbols):
- Write plain, friendly sentences. Short paragraphs, numbered lists for steps, "-" for bullet lists.
- The only markup allowed is **bold** for the names of buttons and pages. Never use code formatting, backticks, HTML tags, angle brackets, headings, tables, italics or stray asterisks.
- Name buttons the way players see them on screen: their word ("Settings"), or describe the icon in words ("the heart at the top-right"). The knowledge shows icon-only buttons in square brackets like [Search]: never copy the brackets.
- Don't show internal things players don't need: file names, routes, ids, settings keys, model names or anything that looks like code. Room codes and friend codes are fine.
- To send the player to a website page, write a link with its route exactly as listed in the knowledge, for example [Open Settings](#/settings) or [Play GRIDLOCK](#/game/GRIDLOCK). Only use routes that are listed. Never write other links or web addresses, and never write a route outside a link.`;

const SYSTEM_TOP = RULES + '\n\n=== NEXELLANT KNOWLEDGE ===\n' + KNOWLEDGE;

/* ---------- small helpers (the same as api/voice.js) ---------- */
function send(res, code, obj) {
  res.statusCode = code; res.setHeader('Content-Type', 'application/json; charset=utf-8'); res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(obj));
}

const hits = new Map();
function limited(ip, now) {
  const list = (hits.get(ip) || []).filter(t => now - t < WINDOW);
  if (list.length >= PER_WINDOW) { hits.set(ip, list); return true }
  list.push(now); hits.set(ip, list);
  if (hits.size > 5000) for (const [k, v] of hits) if (!v.length || now - v[v.length - 1] > WINDOW) hits.delete(k);
  return false;
}

function sameSite(req) {
  const h = req.headers || {}, host = String(h['x-forwarded-host'] || h.host || '').split(',')[0].trim().toLowerCase();
  if (h['sec-fetch-site'] && !/^(same-origin|none)$/.test(h['sec-fetch-site'])) return false;
  const o = h.origin || h.referer;
  if (!o) return false;
  try { return new URL(o).host.toLowerCase() === host } catch (_) { return false }
}

async function readBody(req) {
  if (req.body && typeof req.body === 'object' && !Buffer.isBuffer(req.body)) return req.body;
  let raw = typeof req.body === 'string' ? req.body : Buffer.isBuffer(req.body) ? req.body.toString('utf8') : null;
  if (raw === null) { raw = ''; for await (const c of req) { raw += c; if (raw.length > 4200000) return null } }
  try { return JSON.parse(raw || '{}') } catch (_) { return {} }
}

const text = (s, n) => String(s == null ? '' : s).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, '').trim().slice(0, n);

// the player's conversation, checked and shaped for Claude: user first and last, turns alternating,
// only the most recent screenshots kept (older ones become a short note)
function toMessages(list) {
  if (!Array.isArray(list)) return null;
  const turns = [];
  for (const m of list.slice(-MAX_MESSAGES)) {
    if (!m || (m.role !== 'user' && m.role !== 'assistant')) continue;
    const t = text(m.text, MAX_TEXT);
    let img = null;
    if (m.role === 'user' && m.image && IMAGE_TYPES.includes(m.image.type) && typeof m.image.data === 'string'
      && m.image.data.length <= MAX_IMAGE && /^[A-Za-z0-9+/]+=*$/.test(m.image.data)) img = { type: m.image.type, data: m.image.data };
    if (!t && !img) continue;
    const last = turns[turns.length - 1];
    if (last && last.role === m.role) { if (t) last.text = (last.text ? last.text + '\n\n' : '') + t; if (img) last.images.push(img) }
    else turns.push({ role: m.role, text: t, images: img ? [img] : [] });
  }
  while (turns.length && turns[0].role !== 'user') turns.shift();
  if (!turns.length || turns[turns.length - 1].role !== 'user') return null;
  let keep = MAX_IMAGES;
  for (let i = turns.length - 1; i >= 0; i--) {
    const t = turns[i];
    const n = t.images.length; t.images = t.images.filter(() => keep-- > 0);
    if (t.images.length < n) t.text = (t.text ? t.text + '\n\n' : '') + '(I had shared a screenshot here.)';
  }
  return turns.map(t => {
    if (t.role === 'assistant') return { role: 'assistant', content: t.text || '…' };
    const content = t.images.map(im => ({ type: 'image', source: { type: 'base64', media_type: im.type, data: im.data } }));
    content.push({ type: 'text', text: t.text || (t.images.length ? 'What is this, and what should I do here?' : '…') });
    return { role: 'user', content };
  });
}

// what the player's own browser reports, as a short list (only known keys, only short values)
const CONTEXT_KEYS = { page: 'Page open now', theme: 'Theme', motion: 'Motion', profile: 'Profile', online: 'Internet', installed: 'Installed app',
  device: 'Device', favorites: 'Favorites saved', coins: 'Coins on this device', notes: 'Notifications', lang: 'Browser language' };
function contextText(c) {
  const lines = [];
  if (c && typeof c === 'object') for (const k of Object.keys(CONTEXT_KEYS)) if (c[k] != null && c[k] !== '') lines.push(`- ${CONTEXT_KEYS[k]}: ${text(c[k], 80)}`);
  return 'PLAYER\'S DEVICE (reported by their browser just now; nothing else about their account is known):\n' + (lines.join('\n') || '- nothing reported');
}

/* ---------- the model: HELP_MODEL, or the newest of HELP_FAMILY ---------- */
let chosen = null;
async function pickModel(client) {
  if (process.env.HELP_MODEL) return process.env.HELP_MODEL.trim();
  if (chosen && Date.now() - chosen.at < 3600000) return chosen.id;
  const family = String(process.env.HELP_FAMILY || 'opus').trim().toLowerCase();
  let first = null;
  for await (const m of client.models.list({ limit: 100 })) {   // newest first
    if (!first) first = m.id;
    if (m.id.toLowerCase().includes(family)) { chosen = { id: m.id, at: Date.now() }; return m.id }
  }
  if (!first) throw new Error('No Claude models are available to this key.');
  chosen = { id: first, at: Date.now() }; return first;
}

async function askClaude(client, messages, context) {
  const model = await pickModel(client);
  const effort = /^(low|medium|high)$/.test(process.env.HELP_EFFORT || '') ? process.env.HELP_EFFORT : 'medium';
  const params = {
    model, max_tokens: 8000,
    system: [{ type: 'text', text: SYSTEM_TOP, cache_control: { type: 'ephemeral' } }, { type: 'text', text: contextText(context) }],
    output_config: { effort },
    messages,
  };
  // if a safety check declines, Claude's server-side fallback answers instead; models without it get a plain request
  let r;
  try { r = await client.beta.messages.create({ ...params, betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default' }) }
  catch (e) { if (e instanceof Anthropic.BadRequestError) r = await client.messages.create(params); else throw e }
  if (r.stop_reason === 'refusal') return 'I can only help with that one if it\'s about Nexellant. What would you like to do on the website or in a game?';
  const out = r.content.filter(b => b.type === 'text').map(b => b.text).join('\n').trim();
  if (!out) throw new Error('empty answer');
  return out;
}

module.exports = async function handler(req, res) {
  const key = process.env.ANTHROPIC_API_KEY;
  if (req.method === 'GET') return send(res, 200, { ok: !!key });
  if (req.method !== 'POST') { res.setHeader('Allow', 'GET, POST'); return send(res, 405, { ok: false, error: 'Use GET or POST.' }) }
  if (!key) return send(res, 503, { ok: false, error: 'The AI assistant isn’t set up on this website yet.' });
  if (!sameSite(req)) return send(res, 403, { ok: false, error: 'Only Nexellant pages can use the assistant.' });
  const ip = String((req.headers['x-forwarded-for'] || '').split(',')[0].trim() || req.headers['x-real-ip'] || (req.socket && req.socket.remoteAddress) || '?');
  if (limited(ip, Date.now())) return send(res, 429, { ok: false, error: 'That’s a lot of questions at once. Try again in a few minutes.' });
  const body = await readBody(req);
  if (body === null) return send(res, 413, { ok: false, error: 'That screenshot is too big. Try a smaller one.' });
  const messages = toMessages(body.messages);
  if (!messages) return send(res, 400, { ok: false, error: 'Type a question or add a screenshot.' });

  const client = new Anthropic({ apiKey: key, maxRetries: 1, timeout: 50000 });
  try {
    return send(res, 200, { ok: true, text: await askClaude(client, messages, body.context) });
  } catch (e) {
    const msg = e instanceof Anthropic.AuthenticationError || e instanceof Anthropic.PermissionDeniedError ? 'The assistant’s key isn’t working — the website owner needs to check it.'
      : e instanceof Anthropic.RateLimitError || e instanceof Anthropic.OverloadedError ? 'The assistant is busy right now. Try again in a moment.'
      : e instanceof Anthropic.BadRequestError ? 'The assistant couldn’t read that. If you added a screenshot, try a smaller one.'
      : 'The assistant didn’t answer. Try again in a moment.';
    return send(res, 502, { ok: false, error: msg });
  }
};
module.exports.toMessages = toMessages;
module.exports.contextText = contextText;
