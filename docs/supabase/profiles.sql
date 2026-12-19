-- Nexellant profiles: run this once in Supabase (Dashboard → SQL Editor → New query → paste → Run).
-- It is safe to run again: it creates what's missing and replaces the functions.
--
-- What it adds:
--   profiles (avatar, username, bio, gaming info), who follows whom, profile comments and reactions, game-page
--   comments, a copy of Meeting Room chats (so invited people can read the whole conversation), and the "sauce?" answers.
--
-- Privacy: the tables can't be read or written directly by anyone (row level security is on and there are no
-- policies). Browsers only use the nx_* functions below, and each function checks who is asking:
--   * a profile proves it is itself with its secret key (kept on the player's device or in their account);
--   * followers get gaming information only; friends (people who follow each other) also get comments and reactions;
--   * friend codes, emails, follower lists and coins are never returned to anyone else.
-- The functions named nx_svc_* are only for Nexellant's own server (Vercel functions with the service role key).

create schema if not exists extensions;
create extension if not exists pgcrypto with schema extensions;

/* ---------------- tables ---------------- */
create table if not exists nx_profiles (
  code        text primary key,                 -- the friend code; never sent to other players
  pid         text unique not null,             -- a public id used for links and buttons
  secret_hash text not null,                    -- sha-256 of the profile's secret key
  name        text not null,
  bio         text not null default '',
  avatar      jsonb not null default '{"k":"nx","id":"icon:person"}',
  avatar_img  text,                             -- an uploaded or camera picture (a small image), only set by the server
  game        jsonb not null default '{}',      -- games played, statistics and achievements
  follows     text[] not null default '{}',     -- the codes this profile follows
  muted       text[] not null default '{}',     -- friends who may not comment
  blocked     text[] not null default '{}',     -- people who may not comment or react
  seen_at     timestamptz not null default now(),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create table if not exists nx_comments (
  id       text primary key,
  owner    text not null references nx_profiles(code) on delete cascade,   -- whose profile
  author   text references nx_profiles(code) on delete cascade,            -- null: Nexellant Helper
  helper   boolean not null default false,
  reply_to text,
  body     text not null,
  at       timestamptz not null default now()
);
create index if not exists nx_comments_owner on nx_comments(owner, at desc);
create index if not exists nx_comments_author on nx_comments(author, at desc);
create table if not exists nx_reactions (
  owner  text not null references nx_profiles(code) on delete cascade,
  target text not null,                         -- 'p' (the profile) or a comment id
  author text not null references nx_profiles(code) on delete cascade,
  emoji  text not null,
  at     timestamptz not null default now(),
  primary key (owner, target, author, emoji)
);
create table if not exists nx_game_comments (
  id     text primary key,
  game   text not null,
  author text not null references nx_profiles(code) on delete cascade,
  body   text not null,
  at     timestamptz not null default now()
);
create index if not exists nx_game_comments_game on nx_game_comments(game, at desc);
create index if not exists nx_game_comments_author on nx_game_comments(author, at desc);
create table if not exists nx_rooms (
  id      text primary key,
  name    text not null,
  icon    text not null default '🎮',
  pub     boolean not null default false,
  members text[] not null default '{}',
  v       bigint not null default 0,
  updated_at timestamptz not null default now()
);
create table if not exists nx_room_msgs (
  room text not null references nx_rooms(id) on delete cascade,
  id   text not null,
  at   bigint not null,
  c    text not null,
  n    text not null,
  t    text not null,
  primary key (room, id)
);
create index if not exists nx_room_msgs_at on nx_room_msgs(room, at);
create table if not exists nx_room_invites (
  room    text not null references nx_rooms(id) on delete cascade,
  to_code text not null,
  at      timestamptz not null default now(),
  primary key (room, to_code)
);
create table if not exists nx_sauce (
  k  text primary key,
  answer jsonb not null,
  at timestamptz not null default now()
);

alter table nx_profiles enable row level security;
alter table nx_comments enable row level security;
alter table nx_reactions enable row level security;
alter table nx_game_comments enable row level security;
alter table nx_rooms enable row level security;
alter table nx_room_msgs enable row level security;
alter table nx_room_invites enable row level security;
alter table nx_sauce enable row level security;
revoke all on nx_profiles, nx_comments, nx_reactions, nx_game_comments, nx_rooms, nx_room_msgs, nx_room_invites, nx_sauce from anon, authenticated;

/* ---------------- small helpers ---------------- */
create or replace function nx_id(n int) returns text language sql volatile as $$
  select string_agg(substr('0123456789abcdefghijklmnopqrstuvwxyz', 1 + (get_byte(b, i) % 36), 1), '')
  from (select extensions.gen_random_bytes(n) b) x, generate_series(0, n - 1) i $$;

create or replace function nx_hash(k text) returns text language sql immutable as $$
  select encode(extensions.digest(coalesce(k, ''), 'sha256'), 'hex') $$;

create or replace function nx_clean(t text, n int) returns text language sql immutable as $$
  select left(btrim(regexp_replace(regexp_replace(coalesce(t, ''), '[\u0000-\u001f\u007f​-‏ -‮]', ' ', 'g'), '\s+', ' ', 'g')), n) $$;

create or replace function nx_rude(t text) returns boolean language sql immutable as $$
  select lower(regexp_replace(coalesce(t, ''), '[^a-zA-Z]', '', 'g')) ~
    '(fuck|shit|bitch|cunt|dick|pussy|nigg|fag|slut|whore|bastard|asshole|cock|penis|vagina|porn|rape|nazi|hitler|retard|wank|twat|boob)' $$;

create or replace function nx_code_ok(c text) returns boolean language sql immutable as $$
  select coalesce(c, '') ~ '^NX-[2-9A-HJ-NP-Z]{4}-[2-9A-HJ-NP-Z]{2}$' $$;

-- the profile asking, if its key is right
create or replace function nx_me(p_code text, p_key text) returns nx_profiles language plpgsql stable security definer set search_path = public as $$
declare r nx_profiles;
begin
  select * into r from nx_profiles where code = p_code;
  if r.code is null or r.secret_hash <> nx_hash(p_key) then raise exception 'nx:auth'; end if;
  return r;
end $$;

-- how two profiles are related: me, friend (both follow each other), follower (viewer follows owner) or none
create or replace function nx_rel(v nx_profiles, o nx_profiles) returns text language sql stable as $$
  select case when v.code = o.code then 'me'
              when o.code = any(v.follows) and v.code = any(o.follows) then 'friend'
              when o.code = any(v.follows) then 'follower' else 'none' end $$;

-- what anyone allowed to see a profile sees of it
create or replace function nx_card(r nx_profiles) returns jsonb language sql stable as $$
  select jsonb_build_object('pid', r.pid, 'name', r.name, 'avatar',
    case when r.avatar->>'k' = 'img' and r.avatar_img is not null
         then jsonb_build_object('k', 'img', 'img', r.avatar_img, 'cam', coalesce((r.avatar->>'cam')::boolean, false))
         else jsonb_build_object('k', 'nx', 'id', coalesce(r.avatar->>'id', 'icon:person')) end) $$;

create or replace function nx_text_ok(t text) returns text language plpgsql immutable as $$
begin
  if t = '' then raise exception 'nx:empty'; end if;
  if t ~ '@[[:alnum:]_]' then raise exception 'nx:tag'; end if;
  if nx_rude(t) then raise exception 'nx:rude'; end if;
  return t;
end $$;

/* ---------------- my profile ---------------- */
-- create or update my profile (my avatar picture can only be set by the server, after its check)
create or replace function nx_sync(p_code text, p_key text, p_name text, p_bio text, p_avatar jsonb, p_game jsonb, p_follows text[])
returns jsonb language plpgsql security definer set search_path = public as $$
declare r nx_profiles; nm text := nx_clean(p_name, 20); v_bio text := nx_clean(p_bio, 150); f text[];
begin
  if not nx_code_ok(p_code) or length(coalesce(p_key, '')) < 20 then raise exception 'nx:auth'; end if;
  if length(nm) < 2 or nx_rude(nm) then raise exception 'nx:name'; end if;
  if nx_rude(v_bio) then raise exception 'nx:rude'; end if;
  select coalesce(array_agg(distinct c), '{}') into f from unnest(coalesce(p_follows, '{}')) c where nx_code_ok(c) and c <> p_code;
  f := f[1:50];
  select * into r from nx_profiles where code = p_code;
  if r.code is null then
    insert into nx_profiles(code, pid, secret_hash, name, bio, follows) values (p_code, nx_id(12), nx_hash(p_key), nm, v_bio, f) returning * into r;
  elsif r.secret_hash <> nx_hash(p_key) then raise exception 'nx:auth';
  end if;
  update nx_profiles set name = nm, bio = v_bio, follows = f, updated_at = now(),
    game = case when p_game is not null and jsonb_typeof(p_game) = 'object' and octet_length(p_game::text) < 30000 then p_game else game end,
    avatar = case when p_avatar->>'k' = 'nx' and coalesce(p_avatar->>'id', '') ~ '^[a-z]+:[A-Za-z0-9_ .-]{1,40}$' then jsonb_build_object('k', 'nx', 'id', p_avatar->>'id') else avatar end,
    avatar_img = case when p_avatar->>'k' = 'nx' then null else avatar_img end
  where code = p_code returning * into r;
  return jsonb_build_object('pid', r.pid);
end $$;

-- a profile page, as the viewer is allowed to see it. p_target: a pid, or '' for my own
create or replace function nx_view(p_code text, p_key text, p_target text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare v nx_profiles := nx_me(p_code, p_key); o nx_profiles; rel text; out jsonb; sees boolean;
begin
  if coalesce(p_target, '') = '' then o := v; else select * into o from nx_profiles where pid = p_target; end if;
  if o.code is null then raise exception 'nx:missing'; end if;
  rel := nx_rel(v, o);
  out := nx_card(o) || jsonb_build_object('rel', rel);
  if rel = 'none' then return out || jsonb_build_object('bio', ''); end if;
  sees := rel in ('me', 'friend');
  out := out || jsonb_build_object('bio', o.bio, 'game', o.game,
    'gameComments', coalesce((select jsonb_agg(jsonb_build_object('id', g.id, 'game', g.game, 'body', g.body, 'at', g.at) order by g.at desc)
       from (select * from nx_game_comments where author = o.code order by at desc limit 20) g), '[]'),
    'rooms', coalesce((select jsonb_agg(jsonb_build_object('id', rm.id, 'name', rm.name, 'icon', rm.icon, 'pub', rm.pub, 'n', cardinality(rm.members),
         'open', v.code = any(rm.members) or exists (select 1 from nx_room_invites i where i.room = rm.id and i.to_code = v.code and i.at > now() - interval '30 minutes'))
       order by rm.name) from nx_rooms rm where o.code = any(rm.members)), '[]'));
  if sees then
    out := out || jsonb_build_object(
      'canComment', rel = 'me' or not (v.code = any(o.muted) or v.code = any(o.blocked)),
      'canReact', rel = 'me' or not (v.code = any(o.blocked)),
      'comments', coalesce((select jsonb_agg(jsonb_build_object('id', c.id, 'body', c.body, 'at', c.at, 'helper', c.helper, 'replyTo', c.reply_to,
           'mine', c.author = v.code, 'by', case when c.helper then jsonb_build_object('name', 'Nexellant Helper') else nx_card(a) end,
           'reactions', coalesce((select jsonb_object_agg(x.emoji, x.n) from (select emoji, count(*) n from nx_reactions where owner = o.code and target = c.id group by emoji) x), '{}'),
           'myReactions', coalesce((select jsonb_agg(emoji) from nx_reactions where owner = o.code and target = c.id and author = v.code), '[]')) order by c.at)
         from (select * from nx_comments where owner = o.code order by at desc limit 120) c left join nx_profiles a on a.code = c.author), '[]'),
      'reactions', coalesce((select jsonb_object_agg(x.emoji, x.n) from (select emoji, count(*) n from nx_reactions where owner = o.code and target = 'p' group by emoji) x), '{}'),
      'myReactions', coalesce((select jsonb_agg(emoji) from nx_reactions where owner = o.code and target = 'p' and author = v.code), '[]'));
  end if;
  if rel = 'me' then
    out := out || jsonb_build_object(
      'unread', (select count(*) from nx_comments where owner = o.code and at > o.seen_at and not helper and author <> o.code),
      'friends', coalesce((select jsonb_agg(nx_card(f) || jsonb_build_object('muted', f.code = any(o.muted), 'blocked', f.code = any(o.blocked)) order by f.name)
         from nx_profiles f where f.code = any(o.follows) and o.code = any(f.follows)), '[]'),
      'blockedPeople', coalesce((select jsonb_agg(nx_card(b) order by b.name) from nx_profiles b where b.code = any(o.blocked)), '[]'));
  end if;
  return out;
end $$;

-- the people I follow (I already know their codes), with their public ids and pictures
create or replace function nx_follows(p_code text, p_key text) returns jsonb language plpgsql security definer set search_path = public as $$
declare v nx_profiles := nx_me(p_code, p_key);
begin
  return coalesce((select jsonb_agg(nx_card(f) || jsonb_build_object('code', f.code, 'friend', v.code = any(f.follows))) from nx_profiles f where f.code = any(v.follows)), '[]');
end $$;

create or replace function nx_seen(p_code text, p_key text) returns void language plpgsql security definer set search_path = public as $$
declare v nx_profiles := nx_me(p_code, p_key);
begin update nx_profiles set seen_at = now() where code = v.code; end $$;

create or replace function nx_unread(p_code text, p_key text) returns int language plpgsql security definer set search_path = public as $$
declare v nx_profiles := nx_me(p_code, p_key);
begin return (select count(*) from nx_comments where owner = v.code and at > v.seen_at and not helper and author <> v.code); end $$;

/* ---------------- comments and reactions on profiles (friends only) ---------------- */
create or replace function nx_comment(p_code text, p_key text, p_owner text, p_body text, p_reply_to text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare v nx_profiles := nx_me(p_code, p_key); o nx_profiles; rel text; b text := nx_text_ok(nx_clean(p_body, 200)); nid text := nx_id(10);
begin
  select * into o from nx_profiles where pid = p_owner;
  if o.code is null then raise exception 'nx:missing'; end if;
  rel := nx_rel(v, o);
  if rel = 'follower' or rel = 'none' then raise exception 'nx:friends'; end if;
  if rel = 'friend' and (v.code = any(o.muted) or v.code = any(o.blocked)) then raise exception 'nx:muted'; end if;
  if (select count(*) from nx_comments where author = v.code and at > now() - interval '1 hour') >= 30 then raise exception 'nx:slow'; end if;
  if coalesce(p_reply_to, '') <> '' and not exists (select 1 from nx_comments where id = p_reply_to and owner = o.code) then raise exception 'nx:missing'; end if;
  insert into nx_comments(id, owner, author, reply_to, body) values (nid, o.code, v.code, nullif(p_reply_to, ''), b);
  return jsonb_build_object('id', nid);
end $$;

-- the profile's owner deletes any comment on it; the writer deletes their own
create or replace function nx_comment_del(p_code text, p_key text, p_id text) returns void language plpgsql security definer set search_path = public as $$
declare v nx_profiles := nx_me(p_code, p_key);
begin
  if not exists (select 1 from nx_comments where id = p_id and (owner = v.code or author = v.code)) then raise exception 'nx:missing'; end if;
  delete from nx_reactions where target in (select id from nx_comments where id = p_id or reply_to = p_id);
  delete from nx_comments where reply_to = p_id;
  delete from nx_comments where id = p_id;
end $$;

create or replace function nx_react(p_code text, p_key text, p_owner text, p_target text, p_emoji text, p_on boolean)
returns void language plpgsql security definer set search_path = public as $$
declare v nx_profiles := nx_me(p_code, p_key); o nx_profiles; rel text;
begin
  select * into o from nx_profiles where pid = p_owner;
  if o.code is null then raise exception 'nx:missing'; end if;
  rel := nx_rel(v, o);
  if rel not in ('me', 'friend') then raise exception 'nx:friends'; end if;
  if rel = 'friend' and v.code = any(o.blocked) then raise exception 'nx:muted'; end if;
  if p_emoji not in ('❤️', '😂', '😮', '👍', '🔥', '🎉') then raise exception 'nx:emoji'; end if;
  if p_target <> 'p' and not exists (select 1 from nx_comments where id = p_target and owner = o.code) then raise exception 'nx:missing'; end if;
  if p_on then insert into nx_reactions(owner, target, author, emoji) values (o.code, p_target, v.code, p_emoji) on conflict do nothing;
  else delete from nx_reactions where owner = o.code and target = p_target and author = v.code and emoji = p_emoji; end if;
end $$;

-- on my own profile: mute (can't comment) or block (can't comment or react) someone, by their public id
create or replace function nx_moderate(p_code text, p_key text, p_pid text, p_what text) returns void language plpgsql security definer set search_path = public as $$
declare v nx_profiles := nx_me(p_code, p_key); t text;
begin
  select code into t from nx_profiles where pid = p_pid;
  if t is null or t = v.code then raise exception 'nx:missing'; end if;
  if p_what = 'mute' then update nx_profiles set muted = array_append(array_remove(muted, t), t) where code = v.code;
  elsif p_what = 'unmute' then update nx_profiles set muted = array_remove(muted, t) where code = v.code;
  elsif p_what = 'block' then update nx_profiles set blocked = array_append(array_remove(blocked, t), t) where code = v.code;
  elsif p_what = 'unblock' then update nx_profiles set blocked = array_remove(blocked, t) where code = v.code;
  else raise exception 'nx:what'; end if;
end $$;

/* ---------------- comments on game pages (anyone reads, profiles write) ---------------- */
create or replace function nx_gc_list(p_game text, p_code text default null, p_key text default null)
returns jsonb language plpgsql security definer set search_path = public as $$
declare me text := null;
begin
  if p_code is not null and exists (select 1 from nx_profiles where code = p_code and secret_hash = nx_hash(p_key)) then me := p_code; end if;
  return coalesce((select jsonb_agg(jsonb_build_object('id', g.id, 'body', g.body, 'at', g.at, 'mine', g.author = me, 'by', nx_card(a)) order by g.at desc)
    from (select * from nx_game_comments where game = p_game order by at desc limit 60) g join nx_profiles a on a.code = g.author), '[]');
end $$;

create or replace function nx_gc_add(p_code text, p_key text, p_game text, p_body text) returns jsonb language plpgsql security definer set search_path = public as $$
declare v nx_profiles := nx_me(p_code, p_key); b text := nx_text_ok(nx_clean(p_body, 200)); nid text := nx_id(10);
begin
  if coalesce(p_game, '') !~ '^[A-Za-z0-9 ]{2,30}$' then raise exception 'nx:game'; end if;
  if (select count(*) from nx_game_comments where author = v.code and at > now() - interval '1 hour') >= 20 then raise exception 'nx:slow'; end if;
  insert into nx_game_comments(id, game, author, body) values (nid, p_game, v.code, b);
  return jsonb_build_object('id', nid);
end $$;

create or replace function nx_gc_del(p_code text, p_key text, p_id text) returns void language plpgsql security definer set search_path = public as $$
declare v nx_profiles := nx_me(p_code, p_key);
begin delete from nx_game_comments where id = p_id and author = v.code; end $$;

/* ---------------- Meeting Rooms: a copy of each room and its chat ---------------- */
create or replace function nx_room_put(p_code text, p_key text, p_room jsonb) returns void language plpgsql security definer set search_path = public as $$
declare v nx_profiles := nx_me(p_code, p_key); r nx_rooms; v_id text := p_room->>'id'; mem text[];
begin
  if coalesce(v_id, '') !~ '^r[0-9a-z]{10}$' then raise exception 'nx:room'; end if;
  select coalesce(array_agg(distinct m), '{}') into mem from jsonb_array_elements_text(coalesce(p_room->'members', '[]')) m where nx_code_ok(m);
  mem := mem[1:10];
  select * into r from nx_rooms where nx_rooms.id = p_room->>'id';
  if r.id is null then
    if not v.code = any(mem) then raise exception 'nx:room'; end if;
    insert into nx_rooms(id, name, icon, pub, members, v) values (v_id, nx_clean(p_room->>'name', 20), left(coalesce(p_room->>'icon', '🎮'), 8),
      coalesce((p_room->>'pub')::boolean, false), mem, coalesce((p_room->>'v')::bigint, 0));
  else
    if not v.code = any(r.members) then raise exception 'nx:room'; end if;
    if coalesce((p_room->>'v')::bigint, 0) < r.v then return; end if;
    if cardinality(mem) = 0 then delete from nx_rooms where nx_rooms.id = r.id; return; end if;
    update nx_rooms set name = nx_clean(p_room->>'name', 20), icon = left(coalesce(p_room->>'icon', '🎮'), 8), pub = coalesce((p_room->>'pub')::boolean, false),
      members = mem, v = coalesce((p_room->>'v')::bigint, 0), updated_at = now() where nx_rooms.id = r.id;
  end if;
end $$;

create or replace function nx_room_leave(p_code text, p_key text, p_id text) returns void language plpgsql security definer set search_path = public as $$
declare v nx_profiles := nx_me(p_code, p_key);
begin
  update nx_rooms set members = array_remove(members, v.code), updated_at = now() where id = p_id and v.code = any(members);
  delete from nx_rooms where id = p_id and cardinality(members) = 0;
end $$;

create or replace function nx_room_msgs(p_code text, p_key text, p_id text, p_msgs jsonb) returns void language plpgsql security definer set search_path = public as $$
declare v nx_profiles := nx_me(p_code, p_key); r nx_rooms; m jsonb;
begin
  select * into r from nx_rooms where id = p_id;
  if r.id is null or not v.code = any(r.members) then raise exception 'nx:room'; end if;
  for m in select * from jsonb_array_elements(coalesce(p_msgs, '[]')) loop
    if coalesce(m->>'id', '') ~ '^[0-9a-z]{10}$' and (m->>'c') = any(r.members) and coalesce(m->>'at', '') ~ '^[0-9]{10,14}$' then
      insert into nx_room_msgs(room, id, at, c, n, t) values (r.id, m->>'id', (m->>'at')::bigint, m->>'c', nx_clean(m->>'n', 20), nx_clean(m->>'t', 300)) on conflict do nothing;
    end if;
  end loop;
  delete from nx_room_msgs where room = r.id and id in (select id from nx_room_msgs where room = r.id order by at desc offset 500);
end $$;

create or replace function nx_room_invite(p_code text, p_key text, p_id text, p_to text) returns void language plpgsql security definer set search_path = public as $$
declare v nx_profiles := nx_me(p_code, p_key);
begin
  if not exists (select 1 from nx_rooms where id = p_id and v.code = any(members)) or not nx_code_ok(p_to) then raise exception 'nx:room'; end if;
  insert into nx_room_invites(room, to_code) values (p_id, p_to) on conflict (room, to_code) do update set at = now();
end $$;

-- the whole conversation, for members and for people with a waiting invite (30 minutes)
create or replace function nx_room_chat(p_code text, p_key text, p_id text) returns jsonb language plpgsql security definer set search_path = public as $$
declare v nx_profiles := nx_me(p_code, p_key); r nx_rooms;
begin
  select * into r from nx_rooms where id = p_id;
  if r.id is null then raise exception 'nx:missing'; end if;
  if not (v.code = any(r.members) or exists (select 1 from nx_room_invites where room = r.id and to_code = v.code and at > now() - interval '30 minutes')) then raise exception 'nx:locked'; end if;
  return jsonb_build_object('id', r.id, 'name', r.name, 'icon', r.icon, 'member', v.code = any(r.members),
    'members', (select coalesce(jsonb_agg(p.name order by p.name), '[]') from nx_profiles p where p.code = any(r.members)),
    'msgs', coalesce((select jsonb_agg(jsonb_build_object('at', m.at, 'n', m.n, 't', m.t, 'mine', m.c = v.code) order by m.at) from nx_room_msgs m where m.room = r.id), '[]'));
end $$;

/* ---------------- only for Nexellant's server (Vercel functions with the service role key) ---------------- */
create or replace function nx_svc_auth(p_code text, p_key text) returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from nx_profiles where code = p_code and secret_hash = nx_hash(p_key)) $$;

create or replace function nx_svc_set_avatar(p_code text, p_img text, p_cam boolean, p_src text) returns void language plpgsql security definer set search_path = public as $$
begin
  if p_img !~ '^data:image/(webp|png|jpeg);base64,[A-Za-z0-9+/=]+$' or length(p_img) > 400000 then raise exception 'nx:img'; end if;
  update nx_profiles set avatar_img = p_img, avatar = jsonb_build_object('k', 'img', 'cam', coalesce(p_cam, false), 'src', nx_clean(p_src, 200)), updated_at = now() where code = p_code;
end $$;

-- what the "sauce?" answer needs: the question, and the picture on that profile
create or replace function nx_svc_sauce_ctx(p_comment text) returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object('id', c.id, 'body', c.body, 'helper', c.helper, 'owner', o.name, 'avatar', o.avatar, 'img', o.avatar_img,
    'answered', exists (select 1 from nx_comments x where x.reply_to = c.id and x.helper))
  from nx_comments c join nx_profiles o on o.code = c.owner where c.id = p_comment $$;

create or replace function nx_svc_reply(p_comment text, p_body text) returns void language plpgsql security definer set search_path = public as $$
declare c nx_comments;
begin
  select * into c from nx_comments where id = p_comment;
  if c.id is null or exists (select 1 from nx_comments where reply_to = c.id and helper) then return; end if;
  insert into nx_comments(id, owner, author, helper, reply_to, body) values (nx_id(10), c.owner, null, true, c.id, left(p_body, 600));
end $$;

create or replace function nx_svc_cache_get(p_k text) returns jsonb language sql stable security definer set search_path = public as $$
  select answer from nx_sauce where k = p_k $$;
create or replace function nx_svc_cache_put(p_k text, p_answer jsonb) returns void language sql security definer set search_path = public as $$
  insert into nx_sauce(k, answer) values (p_k, p_answer) on conflict (k) do update set answer = excluded.answer, at = now() $$;

/* ---------------- who may call what ---------------- */
revoke all on all functions in schema public from public, anon, authenticated;
grant execute on function nx_sync(text, text, text, text, jsonb, jsonb, text[]), nx_view(text, text, text), nx_follows(text, text), nx_seen(text, text),
  nx_unread(text, text), nx_comment(text, text, text, text, text), nx_comment_del(text, text, text), nx_react(text, text, text, text, text, boolean),
  nx_moderate(text, text, text, text), nx_gc_list(text, text, text), nx_gc_add(text, text, text, text), nx_gc_del(text, text, text),
  nx_room_put(text, text, jsonb), nx_room_leave(text, text, text), nx_room_msgs(text, text, text, jsonb), nx_room_invite(text, text, text, text),
  nx_room_chat(text, text, text) to anon, authenticated;
grant execute on function nx_svc_auth(text, text), nx_svc_set_avatar(text, text, boolean, text), nx_svc_sauce_ctx(text), nx_svc_reply(text, text),
  nx_svc_cache_get(text), nx_svc_cache_put(text, jsonb) to service_role;

-- UNO is now Last Card: its game-page comments move to the new name (safe to run again)
update nx_game_comments set game = 'Last Card' where game = 'UNO';

/* ---------------- Boat Simulation: Bottle Post ----------------
   A message in a bottle, made only of ready-made phrases (each phrase is a number the game turns into words), so
   nothing unkind can be written. A bottle drifts to another player, who can send one reply back. There are no
   accounts: each device proves it is itself with a random key it keeps, and only the key's sha-256 is stored here.
   Bottles are deleted after 90 days. Nobody can read the table; the game only uses the four nx_bottle_* functions. */
create table if not exists nx_bottles (
  id            text primary key,
  dev           text not null,                  -- sha-256 of the thrower's device key
  name          text not null,                  -- the boat's name (checked), or "A sailor"
  sticker       int  not null default 0,        -- which boat sticker (a number)
  words         int[] not null,                 -- the phrases
  thrown_at     timestamptz not null default now(),
  finder        text,                           -- sha-256 of the finder's device key
  found_at      timestamptz,
  found_seen    boolean not null default false, -- the thrower has been told it was found
  reply         int[],
  reply_name    text,
  reply_sticker int,
  replied_at    timestamptz,
  reply_seen    boolean not null default false
);
create index if not exists nx_bottles_free on nx_bottles (thrown_at) where finder is null;
create index if not exists nx_bottles_dev on nx_bottles (dev);
alter table nx_bottles enable row level security;
revoke all on nx_bottles from anon, authenticated;

create or replace function nx_bottle_ok(w int[], n int) returns boolean language sql immutable as $$
  select w is not null and cardinality(w) between 1 and n and not exists (select 1 from unnest(w) x where x is null or x < 0 or x > 63) $$;
create or replace function nx_bottle_name(t text) returns text language sql immutable as $$
  select case when nx_clean(t, 16) = '' or nx_rude(nx_clean(t, 16)) then 'A sailor' else nx_clean(t, 16) end $$;

-- throw a bottle (at most 6 a day from one device)
create or replace function nx_bottle_throw(p_dev text, p_name text, p_sticker int, p_words int[]) returns jsonb language plpgsql security definer set search_path = public as $$
declare h text := nx_hash(p_dev); nid text := nx_id(10);
begin
  if length(coalesce(p_dev, '')) < 20 then raise exception 'nx:auth'; end if;
  if not nx_bottle_ok(p_words, 4) then raise exception 'nx:empty'; end if;
  if (select count(*) from nx_bottles where dev = h and thrown_at > now() - interval '1 day') >= 6 then raise exception 'nx:slow'; end if;
  delete from nx_bottles where thrown_at < now() - interval '90 days';
  insert into nx_bottles(id, dev, name, sticker, words) values (nid, h, nx_bottle_name(p_name), least(greatest(coalesce(p_sticker, 0), 0), 63), p_words);
  return jsonb_build_object('id', nid);
end $$;

-- a bottle drifts to you: the oldest one nobody has found yet, never your own, at least a minute at sea (null: none now)
create or replace function nx_bottle_find(p_dev text) returns jsonb language plpgsql security definer set search_path = public as $$
declare h text := nx_hash(p_dev); b nx_bottles;
begin
  if length(coalesce(p_dev, '')) < 20 then raise exception 'nx:auth'; end if;
  if exists (select 1 from nx_bottles where finder = h and found_at > now() - interval '2 minutes') then return null; end if;
  select * into b from nx_bottles where finder is null and dev <> h and thrown_at < now() - interval '1 minute' order by thrown_at limit 1 for update skip locked;
  if not found then return null; end if;
  update nx_bottles set finder = h, found_at = now() where id = b.id;
  return jsonb_build_object('id', b.id, 'name', b.name, 'sticker', b.sticker, 'words', to_jsonb(b.words), 'at', b.thrown_at);
end $$;

-- write back to a bottle you found (once)
create or replace function nx_bottle_reply(p_dev text, p_id text, p_name text, p_sticker int, p_words int[]) returns void language plpgsql security definer set search_path = public as $$
declare h text := nx_hash(p_dev);
begin
  if length(coalesce(p_dev, '')) < 20 then raise exception 'nx:auth'; end if;
  if not nx_bottle_ok(p_words, 3) then raise exception 'nx:empty'; end if;
  update nx_bottles set reply = p_words, reply_name = nx_bottle_name(p_name), reply_sticker = least(greatest(coalesce(p_sticker, 0), 0), 63), replied_at = now()
    where id = p_id and finder = h and reply is null;
  if not found then raise exception 'nx:missing'; end if;
end $$;

-- news about your bottles: which were found and the replies, each told once
create or replace function nx_bottle_mail(p_dev text) returns jsonb language plpgsql security definer set search_path = public as $$
declare h text := nx_hash(p_dev); f jsonb; r jsonb;
begin
  if length(coalesce(p_dev, '')) < 20 then raise exception 'nx:auth'; end if;
  select coalesce(jsonb_agg(id), '[]') into f from nx_bottles where dev = h and finder is not null and not found_seen;
  select coalesce(jsonb_agg(jsonb_build_object('id', id, 'words', to_jsonb(words), 'reply', to_jsonb(reply), 'name', reply_name, 'sticker', reply_sticker, 'at', replied_at) order by replied_at), '[]')
    into r from nx_bottles where dev = h and reply is not null and not reply_seen;
  update nx_bottles set found_seen = true where dev = h and finder is not null and not found_seen;
  update nx_bottles set reply_seen = true where dev = h and reply is not null and not reply_seen;
  return jsonb_build_object('found', f, 'replies', r);
end $$;

revoke all on function nx_bottle_ok(int[], int), nx_bottle_name(text) from public, anon, authenticated;
grant execute on function nx_bottle_throw(text, text, int, int[]), nx_bottle_find(text), nx_bottle_reply(text, text, text, int, int[]), nx_bottle_mail(text) to anon, authenticated;
