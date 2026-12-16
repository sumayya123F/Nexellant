// Checks the profile database's rules through the test server (tools/profiles/server.mjs): who sees what, who may
// comment and react, rooms and invites, game comments, the picture check and "sauce?" answers.
//   node tools/profiles/db-test.mjs [http://127.0.0.1:8770]
const BASE = process.argv[2] || 'http://127.0.0.1:8770';
let fails = 0, n = 0;
const ok = (c, what) => { n++; if (!c) { fails++; console.log('FAIL', what) } };
async function rpc(fn, args, svc) { const r = await fetch(BASE + '/rest/v1/rpc/' + fn, { method: 'POST', headers: { 'Content-Type': 'application/json', ...(svc ? { Authorization: 'Bearer test-service-key' } : {}) }, body: JSON.stringify(args) });
  const j = await r.json().catch(() => null); return r.ok ? { data: j } : { err: (j && j.message) || String(r.status), status: r.status } }
const sql = q => fetch(BASE + '/__test/sql', { method: 'POST', body: JSON.stringify({ q }) }).then(r => r.json());
const setAi = o => fetch(BASE + '/__test/ai', { method: 'POST', body: JSON.stringify(o) });
const post = (p, o) => fetch(BASE + '/api/' + p, { method: 'POST', headers: { 'Content-Type': 'application/json', Origin: BASE, 'Sec-Fetch-Site': 'same-origin' }, body: JSON.stringify(o) }).then(async r => ({ status: r.status, ...(await r.json()) }));
const rnd = () => { const A = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ'; let s = ''; for (let i = 0; i < 6; i++) s += A[Math.floor(Math.random() * A.length)]; return `NX-${s.slice(0, 4)}-${s.slice(4)}` };
const key = () => Array.from({ length: 28 }, () => 'abcdefghijkmnpqrstuvwxyz23456789'[Math.floor(Math.random() * 32)]).join('');
const mk = name => ({ name, code: rnd(), key: key() });
const as = u => ({ p_code: u.code, p_key: u.key });
async function sync(u, follows, extra) { const r = await rpc('nx_sync', { ...as(u), p_name: u.name, p_bio: 'Bio of ' + u.name, p_avatar: { k: 'nx', id: 'pic:cat' }, p_game: { ach: ['gl-1'], games: [{ g: 'GRIDLOCK', n: 3 }] }, p_follows: follows.map(x => x.code), ...(extra || {}) }); u.pid = r.data && r.data.pid; return r }

const A = mk('Ann'), B = mk('Ben'), C = mk('Cat'), D = mk('Dan');
// Ann and Ben follow each other (friends); Cat follows Ann (a follower); Dan follows nobody
ok((await sync(A, [B])).data.pid, 'Ann registers'); await sync(B, [A]); await sync(C, [A]); await sync(D, []);
ok((await rpc('nx_sync', { ...as(A), p_key: key(), p_name: 'Ann', p_bio: '', p_avatar: null, p_game: null, p_follows: [] })).err.includes('nx:auth'), 'a wrong key is refused');
ok((await rpc('nx_sync', { ...as(mk('x')), p_name: 'fuck', p_bio: '', p_avatar: null, p_game: null, p_follows: [] })).err.includes('nx:name'), 'rude names refused');

// what each person sees of Ann's profile
const vB = (await rpc('nx_view', { ...as(B), p_target: A.pid })).data, vC = (await rpc('nx_view', { ...as(C), p_target: A.pid })).data, vD = (await rpc('nx_view', { ...as(D), p_target: A.pid })).data, vA = (await rpc('nx_view', { ...as(A), p_target: '' })).data;
ok(vB.rel === 'friend' && vB.comments && vB.canComment === true && vB.game.ach[0] === 'gl-1', 'a friend sees comments and gaming info');
ok(vC.rel === 'follower' && !vC.comments && !('canComment' in vC) && vC.game && vC.bio, 'a follower sees gaming info, not comments');
ok(vD.rel === 'none' && !vD.game && vD.bio === '', 'someone who doesn\'t follow sees only the name and picture');
ok(vA.rel === 'me' && vA.friends.length === 1 && vA.friends[0].name === 'Ben' && vA.unread === 0, 'my own view lists my friends');
const all = JSON.stringify([vB, vC, vD]); ok(!all.includes(A.code) && !all.includes(B.code) && !all.includes(C.code) && !all.includes('follows') && !all.includes('secret'), 'no friend codes or follow lists are given away');

// comments: friends only, no tagging, rude words, length; the owner sees a count
ok((await rpc('nx_comment', { ...as(C), p_owner: A.pid, p_body: 'hello', p_reply_to: '' })).err.includes('nx:friends'), 'followers can\'t comment');
ok((await rpc('nx_comment', { ...as(B), p_owner: A.pid, p_body: 'hey @Cat look', p_reply_to: '' })).err.includes('nx:tag'), 'no tagging');
ok((await rpc('nx_comment', { ...as(B), p_owner: A.pid, p_body: 'what a b i t c h', p_reply_to: '' })).err.includes('nx:rude'), 'rude words are blocked');
const c1 = (await rpc('nx_comment', { ...as(B), p_owner: A.pid, p_body: 'x'.repeat(300), p_reply_to: '' })).data;
ok(c1 && c1.id, 'a friend comments');
ok((await rpc('nx_unread', as(A))).data === 1, 'the owner has 1 new comment');
await rpc('nx_seen', as(A)); ok((await rpc('nx_unread', as(A))).data === 0, 'seen clears the count');
const v2 = (await rpc('nx_view', { ...as(B), p_target: A.pid })).data; ok(v2.comments[0].body.length === 200 && v2.comments[0].mine && v2.comments[0].by.name === 'Ben', 'comments are cut to 200 and show the writer');
// reactions
ok(!(await rpc('nx_react', { ...as(B), p_owner: A.pid, p_target: 'p', p_emoji: '❤️', p_on: true })).err, 'a friend hearts the profile');
ok(!(await rpc('nx_react', { ...as(A), p_owner: A.pid, p_target: c1.id, p_emoji: '😂', p_on: true })).err, 'the owner reacts to a comment');
ok((await rpc('nx_react', { ...as(C), p_owner: A.pid, p_target: 'p', p_emoji: '❤️', p_on: true })).err.includes('nx:friends'), 'followers can\'t react');
ok((await rpc('nx_react', { ...as(B), p_owner: A.pid, p_target: 'p', p_emoji: '💩', p_on: true })).err.includes('nx:emoji'), 'only the short emoji list');
const v3 = (await rpc('nx_view', { ...as(B), p_target: A.pid })).data; ok(v3.reactions['❤️'] === 1 && v3.myReactions[0] === '❤️' && v3.comments[0].reactions['😂'] === 1, 'reactions are counted');
// moderation: mute stops comments, block also stops reactions; author and owner delete
ok(!(await rpc('nx_moderate', { ...as(A), p_pid: B.pid, p_what: 'mute' })).err, 'mute');
ok((await rpc('nx_comment', { ...as(B), p_owner: A.pid, p_body: 'hi', p_reply_to: '' })).err.includes('nx:muted'), 'a muted friend can\'t comment');
ok((await rpc('nx_view', { ...as(B), p_target: A.pid })).data.canComment === false, 'and sees it');
await rpc('nx_moderate', { ...as(A), p_pid: B.pid, p_what: 'unmute' }); await rpc('nx_moderate', { ...as(A), p_pid: B.pid, p_what: 'block' });
ok((await rpc('nx_react', { ...as(B), p_owner: A.pid, p_target: 'p', p_emoji: '🔥', p_on: true })).err.includes('nx:muted'), 'a blocked friend can\'t react');
ok((await rpc('nx_view', { ...as(A), p_target: '' })).data.blockedPeople[0].name === 'Ben', 'the owner sees who is blocked');
await rpc('nx_moderate', { ...as(A), p_pid: B.pid, p_what: 'unblock' });
ok((await rpc('nx_comment_del', { ...as(C), p_id: c1.id })).err.includes('nx:missing'), 'others can\'t delete a comment');
const c2 = (await rpc('nx_comment', { ...as(B), p_owner: A.pid, p_body: 'second', p_reply_to: '' })).data;
ok(!(await rpc('nx_comment_del', { ...as(B), p_id: c2.id })).err, 'the writer deletes their own comment');
ok(!(await rpc('nx_comment_del', { ...as(A), p_id: c1.id })).err, 'the owner deletes any comment');
ok((await rpc('nx_view', { ...as(B), p_target: A.pid })).data.comments.length === 0, 'both are gone');
ok(!(await rpc('nx_comment', { ...as(A), p_owner: A.pid, p_body: 'note to self', p_reply_to: '' })).err, 'the owner can comment on their own profile');
ok((await rpc('nx_unread', as(A))).data === 0, 'your own comments don\'t count as new');

const G = 'Test ' + Math.random().toString(36).replace(/[^a-z]/g, '').slice(0, 8);
// game comments: anyone reads, profiles write, shown on the writer's profile to followers
ok((await rpc('nx_gc_add', { ...as(C), p_game: G, p_body: 'Love the mirrors' })).data.id, 'a profile comments on a game');
ok((await rpc('nx_gc_add', { ...as(C), p_game: G, p_body: 'ask @Ann' })).err.includes('nx:tag'), 'no tagging on game pages');
const gl = (await rpc('nx_gc_list', { p_game: G })).data; ok(gl.length === 1 && gl[0].by.name === 'Cat' && !gl[0].mine && !JSON.stringify(gl).includes(C.code), 'a guest reads game comments without codes');
ok((await rpc('nx_gc_list', { p_game: G, ...as(C) })).data[0].mine === true, 'the writer sees it as theirs');
await sync(A, [B, C]);   // Ann follows Cat back: friends
ok((await rpc('nx_view', { ...as(A), p_target: C.pid })).data.gameComments[0].body === 'Love the mirrors', 'game comments show on the profile');
ok(!(await rpc('nx_gc_del', { ...as(C), p_id: gl[0].id })).err && (await rpc('nx_gc_list', { p_game: G })).data.length === 0, 'the writer deletes a game comment');

// rooms: members and people with a waiting invite read the conversation; others see a lock
const room = { id: 'r' + Math.random().toString(36).slice(2, 12).padEnd(10, '0'), name: 'Ann & Ben', icon: '🎲', pub: false, members: [A.code, B.code], v: Date.now() };
ok((await rpc('nx_room_put', { ...as(C), p_room: room })).err.includes('nx:room'), 'someone outside can\'t make a room for others');
ok(!(await rpc('nx_room_put', { ...as(A), p_room: room })).err, 'a member saves the room');
const rm = await rpc('nx_room_msgs', { ...as(A), p_id: room.id, p_msgs: [{ id: 'm000000001', at: Date.now() - 5000, c: A.code, n: 'Ann', t: 'hello room' }, { id: 'm000000002', at: Date.now(), c: B.code, n: 'Ben', t: 'hi Ann' }, { id: 'm000000003', at: Date.now(), c: D.code, n: 'Dan', t: 'not a member' }] }); ok(!rm.err, 'messages are copied ' + (rm.err || ''));
const rv = (await rpc('nx_view', { ...as(C), p_target: A.pid })).data.rooms; ok(rv.length === 1 && rv[0].open === false && rv[0].name === 'Ann & Ben', 'a follower sees the room locked');
ok((await rpc('nx_room_chat', { ...as(C), p_id: room.id })).err.includes('nx:locked'), 'and can\'t read it');
ok(!(await rpc('nx_room_invite', { ...as(A), p_id: room.id, p_to: C.code })).err, 'a member invites Cat');
ok((await rpc('nx_view', { ...as(C), p_target: A.pid })).data.rooms[0].open === true, 'the invite unlocks the room');
const ch = (await rpc('nx_room_chat', { ...as(C), p_id: room.id })).data; ok(ch.msgs.length === 2 && ch.member === false && ch.members.includes('Ben') && !JSON.stringify(ch).includes(A.code), 'the invited person reads the whole conversation, no codes');
await sql(`update nx_room_invites set at = now() - interval '31 minutes'`);
ok((await rpc('nx_room_chat', { ...as(C), p_id: room.id })).err.includes('nx:locked'), 'the invite runs out after 30 minutes');
ok(!(await rpc('nx_room_leave', { ...as(B), p_id: room.id })).err && (await rpc('nx_room_chat', { ...as(B), p_id: room.id })).err.includes('nx:locked'), 'leaving a room');

// server-only functions need the service key
ok((await rpc('nx_svc_set_avatar', { p_code: A.code, p_img: 'data:image/png;base64,AAAA', p_cam: false, p_src: '' })).status === 404, 'the browser can\'t set a picture directly');
const PNG = 'data:image/png;base64,' + Buffer.from('fake picture ' + Date.now()).toString('base64');
await setAi({ avatar: 'no' });
const r1 = await post('avatar', { code: A.code, key: A.key, img: PNG, cam: false, src: '' }); ok(r1.ok === false && /phone number/.test(r1.error), 'an unsuitable picture is refused with a reason');
ok((await rpc('nx_view', { ...as(A), p_target: '' })).data.avatar.k === 'nx', 'and isn\'t kept');
await setAi({ avatar: 'ok' });
ok((await post('avatar', { code: A.code, key: key(), img: PNG })).status === 403, 'a wrong key can\'t upload');
ok((await post('avatar', { code: A.code, key: A.key, img: PNG, cam: false, src: 'drawn by my cousin' })).ok === true, 'a good picture is accepted');
const va = (await rpc('nx_view', { ...as(B), p_target: A.pid })).data.avatar; ok(va.k === 'img' && va.img === PNG, 'everyone who sees the profile sees the picture');
await sync(A, [B, C], { p_avatar: { k: 'img' } }); ok((await rpc('nx_view', { ...as(B), p_target: A.pid })).data.avatar.k === 'img', 'syncing keeps the uploaded picture');

// sauce?
const ask = async (u, owner, body) => { const c = (await rpc('nx_comment', { ...as(u), p_owner: owner.pid, p_body: body, p_reply_to: '' })).data; const r = await post('sauce', { code: u.code, key: u.key, id: c.id }); return { c, r } };
await setAi({ asks: true, found: null });
let s = await ask(B, A, 'sauce?'); let cm = (await rpc('nx_view', { ...as(B), p_target: A.pid })).data.comments;
let rep = cm.find(x => x.replyTo === s.c.id); ok(s.r.answered && rep && rep.helper && /couldn't confirm/.test(rep.body) && /Added by Ann, who credits: drawn by my cousin/.test(rep.body), 'an unknown upload: couldn\'t confirm, with the credit');
const looks = (await fetch(BASE + '/__test/ai').then(r => r.json())).calls.filter(c => /find where/.test(c.sys)).length;
await setAi({ found: { what: 'the character Zed', url: 'https://example.org/zed' } });
s = await ask(B, A, 'where is that pic from'); cm = (await rpc('nx_view', { ...as(B), p_target: A.pid })).data.comments; rep = cm.find(x => x.replyTo === s.c.id);
ok(rep && /couldn't confirm/.test(rep.body), 'the same picture is looked up once (the first answer is kept)');
ok((await fetch(BASE + '/__test/ai').then(r => r.json())).calls.filter(c => /find where/.test(c.sys)).length === looks, 'no second web search');
await setAi({ asks: false }); s = await ask(B, A, 'nice score today!'); ok(s.r.answered === false, 'ordinary comments get no answer');
s = await ask(B, A, 'gg'); ok(s.r.answered === false, 'short chat isn\'t even sent to the AI');
await setAi({ asks: true });
s = await ask(A, C, 'sauce?'); cm = (await rpc('nx_view', { ...as(A), p_target: C.pid })).data.comments; rep = cm.find(x => x.replyTo === s.c.id);
ok(rep && /cat character from JAMBOX/.test(rep.body) && /\[Open JAMBOX\]\(#\/game\/JAMBOX\)/.test(rep.body), 'a Nexellant picture is answered from the records');
ok((await post('sauce', { code: A.code, key: A.key, id: s.c.id })).answered === false, 'each question is answered once');
await sql(`update nx_profiles set avatar = '{"k":"img","cam":true}', avatar_img = '${PNG}' where code = '${C.code}'`);
s = await ask(A, C, 'who took that photo?'); cm = (await rpc('nx_view', { ...as(A), p_target: C.pid })).data.comments; rep = cm.find(x => x.replyTo === s.c.id);
ok(rep && rep.body === 'A photo Cat took with their camera on Nexellant.', 'a camera photo');
ok(!(await rpc('nx_comment_del', { ...as(C), p_id: rep.id })).err, 'the owner can delete the Helper\'s answer');
// a fresh upload with a clear match
const PNG2 = 'data:image/png;base64,' + Buffer.from('another picture ' + Date.now()).toString('base64');
await post('avatar', { code: B.code, key: B.key, img: PNG2, cam: false, src: '' });
s = await ask(A, B, 'sauce'); cm = (await rpc('nx_view', { ...as(A), p_target: B.pid })).data.comments; rep = cm.find(x => x.replyTo === s.c.id);
ok(rep && rep.body === 'This looks like the character Zed. Source: https://example.org/zed', 'a clear match gives the source link');

console.log(fails ? `${fails} of ${n} FAILED` : `ALL ${n} PASS`); process.exit(fails ? 1 : 0);
