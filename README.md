# Nexellant — gaming website

## Run locally
Serve the folder with any static web server (for example `python3 -m http.server`) and open `index.html`.
NONOTUNE and GRIDLOCK load their puzzles and mazes with `fetch` (and GRIDLOCK uses a JavaScript module), so opening
the file straight from disk (`file://`) won't load them.
The Nexellant logo intro appears first, followed by the Home Screen.

## Deploy with Vercel
1. Keep `index.html` and the `games` folder at the repository root.
2. In Vercel, import the GitHub repository and deploy with the default settings. No build command is required; this is a static HTML site.

## What's playable
- **UNO** (`games/uno.html`) — local single-player game against computer opponents.
- **VYRO** (`games/vyro/`) — a fast rolling-ball game in Beach World, with 8 Levels (checkpoints, finish arch, stars, and forks into a fast-risky or safe-slow route) and an Endless mode: steer and set your speed on a sand track over the sea, dodge waves that push you, jump gaps from ramps, keep your grip on slippery water slides (where your own waves spread out), and grab the surf board to ride the sea for 10 seconds. 4 glossy ball finishes bought with coins. Uses GRIDLOCK's copy of three.js.
- **Mind Vault** (`games/mind-vault/`) — a riddle game: open four vaults, each with 4 riddles (logic, What Am I?, patterns, codes, detective logic) and a final mystery built from their answers. Easy / Medium / Hard, hints that cost points, personal bests, and a vault door that lights up and opens.
- **PetalPop** (`games/petalpop/`) — an original flower-matching puzzle: tap a flower, tap a neighbour to swap. 30 levels on square, hexagon, diamond, circle and cross boards; special flowers (Breeze Bloom, Petal Burst, Sun Blossom, Pink Lotus, Water Lily), water drops, soil and Twistvine; stars, Nexellant coins, demos of each mechanic, separate music and sound switches, Reduced Animations. Rules are tested with `node tools/petalpop-test.mjs`.
- **JAMBOX** (`games/jambox/`) — a music studio: play instruments on 8 pads (keys or touch) — including a
  singer (🎤 Vocals) that sings your lyrics — record them one by one
  into a 2/4/8-bar loop, fix notes on a step grid, and save songs. All 7 sections are built: the studio; lyrics with
  karaoke, rhymes and song codes; the instrument shop, song coins and missions; **bands with friends** (a room
  code, one instrument each, one shared song); an AI singer (female or male) that writes lyrics and a
  melody to fit your music and sings them; an optional 3D character maker; a 3D stage where everyone's character plays
  their instrument on the beat; and song videos (Stage, MV, Lyrics, Visualizer) to download (`games/jambox/chars.js`, using GRIDLOCK's copy of
  three.js) (see `docs/DESIGN.md`).
- **NONOTUNE** (`games/nonotune/`) — a music nonogram: every row is a note, every column a beat. Includes:
  - 13 stages over four difficulties, hearts, hints, Cross out, zoom and the colour reveal with its tune;
  - coins (one wallet shared by every Nexellant game), instruments in the instrument box, play-along, guess the picture;
  - Daily Tune with streaks, a 40×40 giant mural, and the Songbook;
  - Make your own tune: a drawing editor that checks the puzzle and shares it as a link;
  - **Play with friends:** Race (2–8 players) and Duet (2 players) rooms with 4-letter room codes.
- **GRIDLOCK** (`games/gridlock/`) — a 3D maze seen through your glossy ball's eyes (all 8 sections are built):
  - hold to roll faster, A/D or ←/→ to turn, drag or Z/X/B to look around; walls stop you gently or let you slide;
  - a small map that turns with you and an expanded map (M or tap) showing only what you've seen;
  - 5 Easy, 5 Medium and 5 Hard levels that unlock in order, with best times;
  - jump (Space or ⤒) over low blocks; flat bounce pads launch you over tall ones;
  - Hard: ramps up to see-through bridges over the walls (permanent, built by a glowing switch, or moving) and ramps
    down into lamp-lit tunnels, where the exit can be; the map shows the floor you're on;
  - computer balls with glowing antennas whose colour shows their personality (red Nova races you, yellow Pixel is
    curious, blue Orbit explores, green Echo follows, purple Luma is careful) roll the maze by the same rules; bump them or land on top to bounce (Pause → Computer balls turns them off);
  - coins in the shared Nexellant wallet (finishing levels, treasure chests, coin spots, landing on computer balls) and
    one gem per level in a hidden corner, kept in a gem collection on the menu;
  - "Your ball": any colour for free, plus patterns, decorations and finishes bought with coins, with a 3D preview
    to spin and try things on before buying; your ball shows on the map, the menu and the level-complete card;
  - multiplayer: Together, Race and Team Challenge, in public lobbies (▶ Play) or private rooms with a 4-letter code,
    with Ready, a 3-2-1 countdown, the other players' balls in the maze and on the maps, and chat with quick phrases,
    a word filter and mute;
  - most levels are outside in their own world with its own sky (meadow, beach, desert sunset, night garden, snowy
    mountains, pine forest, lake at dusk, autumn hills, sky islands, blossom garden, city at night, northern lights),
    and a few are rooms (a hall, a gallery, a library); the maze itself keeps the Classic look of the site theme (Neon in dark, Terracotta in light);
  - touch buttons on phones;
  - 3D by [three.js](https://threejs.org) 0.187.0 (MIT), included in `games/gridlock/vendor/`.
    The maze generator that made the levels is `tools/gridlock/levels.py`.

- **Boat Simulation** (`games/boat-simulation/`) — free-roaming 3D boats and a submarine on an endless ocean with
  islands, weather and peer-to-peer multiplayer. It is the owner's
  [boat-simulation](https://github.com/sumayya123F/boat-simulation) game, copied in unchanged apart from a link back
  to Nexellant; it loads three.js and PeerJS from cdnjs, so it needs an internet connection.

Games marked Coming Soon are previews only. Design decisions for every game are in `docs/DESIGN.md`.

## Works offline
The site installs like an app (Install / Add to home screen) and works with no internet. `sw.js` is a service
worker that keeps every page, game and picture on the device; `nx/nx.js` (loaded by every page) registers it, adds
the install manifest (`manifest.webmanifest`, icons in `icons/`) and says when you go offline. The Supabase library is
kept in the site (`vendor/supabase.js`, supabase-js 2.110.9 bundled with esbuild, MIT) instead of loaded from a CDN.
Boat Simulation's CDN files are kept too once they have loaded online.

**After changing any site file, run `python3 tools/build-sw.py`** to rewrite `sw.js` with the new file list and
version; visitors' browsers then download the new version in the background and use it from the next page they open.

`vercel.json` turns off Vercel deployments for `claude/*` work branches, so only `main` uses the daily deployment
allowance.

## Play with friends (online rooms)
NONOTUNE's rooms, GRIDLOCK's multiplayer and JAMBOX's bands use **Supabase Realtime** (Broadcast + Presence only: no database tables, no accounts, nothing stored).
The project URL and publishable key are in `games/realtime-config.js`; both are public by design. To use another
Supabase project, change those two lines. Without a working config or connection, the game stays single-player.
Playing with friends needs the internet; everything else works offline.

## Profiles, friends, calls and AI voice
- **👤** in the site header: a **quick profile** (name + friend code like `NX-7Q4K-M2`, kept on the device; *Move to
  another device* gives a sign-in code) or an **email account** (Supabase Auth; the profile is kept in the account's
  user data, so it follows you to every device). Follow friends by code, see who is online and in which game, join
  their room, and invite them to yours. Code: `nx/social.js` (loaded only when needed by `nx/nx.js`) and
  `nx/bus.js` (Realtime channels).
- In a game room with a code (JAMBOX band, NONOTUNE room, GRIDLOCK private room) a **📨 Invite · 📞 Call** bar
  appears. Calls are voice or video, up to 8 people, browser to browser (`nx/call.js`, WebRTC with Google's public
  STUN servers; there is no TURN server, so some school or work networks can't connect).
- **🗣️ AI voice** in calls: type a line and an ElevenLabs voice says it to everyone in the call, through the Vercel
  function `api/voice.js`. The key is never in the website.

- Invites ask first: the friend gets **Accept / Decline** and the inviter sees the answer. 👤 → *Who can invite me*
  (anyone with my code, only people I follow, nobody).

## Profile pages, comments and "sauce?" (Supabase database)
The profile page (`nx/profile.js`) shows your picture, name, bio, games, achievements (`nx/achieve.js`), rooms and
comments; game pages get Comments (`nx/gamecomments.js`), and Meeting Room chats are copied for invited visitors.
These need a small database. **Set it up once:**
1. Supabase → the project → SQL Editor → New query → paste all of `docs/supabase/profiles.sql` → Run. Running it again
   later is safe.
2. Vercel → the project → Settings → Environment Variables:
   - `SUPABASE_SERVICE_ROLE_KEY`: Supabase → Project Settings → API keys → the secret service_role key. It is only
     used by `api/avatar.js` and `api/sauce.js` and never reaches the browser.
   - `ANTHROPIC_API_KEY`: the same key as the Help Assistant. It checks uploaded pictures and answers "sauce?".
   - `SUPABASE_URL` only if the project isn't the one in `games/realtime-config.js`.
3. Redeploy.

Without step 1, profiles work as before and the page says comments are coming. Without step 2, uploading pictures and
camera photos stay hidden, and "sauce?" isn't answered. Tables are closed to the browser (row level security, no
policies): pages only call the `nx_*` functions, which check the profile's secret key and decide what each person
sees. Tests: `tools/profiles/` (see the top of `server.mjs`).

## Help Assistant (Claude)
The Help page and the **?** button at the bottom-right of every website page (never inside games) open the Help
Assistant. It answers with Claude through the Vercel function `api/help.js`, can read a screenshot the player adds,
and remembers the conversation while the page is open. The key is never in the website:
- **Set it up:** Vercel → the project → Settings → Environment Variables → `ANTHROPIC_API_KEY` (from
  console.anthropic.com), then redeploy. Optional: `HELP_FAMILY` (`opus` by default, the most capable; `sonnet` or
  `haiku` cost less), `HELP_MODEL` (an exact model id), `HELP_EFFORT` (`low`, `medium` by default, `high`).
- Without the key, offline, or if Claude can't answer, the assistant uses the built-in answers in `nx/site.js`.
- What it knows: `api/_help-knowledge.js`, written by `node tools/build-help.mjs` from the real pages and games plus
  `docs/help-guide.md`. `python3 tools/build-sw.py` runs it for you, so the knowledge follows every site change.
- `package.json` only lists the Anthropic SDK for the function; the website itself has no build step.

## Nexellant's own ads
`nx/ads.js` shows ads for Nexellant's own games and features only (no ad network, no tracking, works offline): a
rotating banner on the home page, a small strip in game menus, a skippable card between rounds (at most every third
round, 3 minutes apart) and a 🎁 *Bonus +10 🪙* for a 5-second Nexellant ad (3 a day). Pages call
`NX.ads.banner(el)`, `NX.ads.slot(el)`, `NX.ads.between()` and `NX.ads.reward(el, give)`. To change the ads, edit
the `ADS` list at the top of `nx/ads.js`.

**Setup for the owner:**
1. **AI voice (calls and JAMBOX's real singing voice):** in Vercel → the project → Settings → Environment Variables, add `ELEVENLABS_API_KEY` with your
   ElevenLabs API key (Production), then redeploy. Optional: `ELEVENLABS_VOICES` = `voiceId:Name,voiceId:Name` to
   offer other voices (default: Rachel, Domi, Adam, Josh). Each line costs ElevenLabs characters (up to 200 per line,
   12 lines a minute per person).
2. **Email accounts:** in Supabase → Authentication → Sign In / Providers, make sure **Email** is enabled. In
   Authentication → URL Configuration set the **Site URL** to the site's address (for example
   `https://nexellant-game.vercel.app/`) and add it to **Redirect URLs**, so confirmation and password-reset emails
   come back to Nexellant. Supabase's built-in email sender only sends a few emails an hour; for more, add your own
   SMTP in Authentication → Emails.
3. Testing without the internet: add `?net=local` to any page (and `&as=name` to be a different person in each tab);
   friends, invites, calls and email accounts then run between tabs of one browser with a stand-in for Supabase.

## Storage on the device
Everything is saved in the browser's `localStorage`: `nexellant-coins`, `nexellant-name`, `nexellant-theme`,
`nexellant-favorites`, NONOTUNE's own `nonotune-*` keys, and GRIDLOCK's
`gridlock-progress`, `gridlock-settings`, `gridlock-treasure`, `gridlock-spots`, `gridlock-ball`, `gridlock-mp` and `gridlock-met`, and JAMBOX's `jambox-songs`, `jambox`, `jambox-day` and `jambox-char`, VYRO's `vyro`, Mind Vault's `mindvault-progress`, `mindvault-run`, `mindvault-diff` and `mindvault-settings`, the profile in `nexellant-profile`, the ad bonus count in `nexellant-adbonus` and an ad seen/tapped tally in `nexellant-ads` (an email account's sign-in is kept by Supabase under `nexellant-auth`). Only the profile (name, friend code, who you follow) is kept on an email account; coins, progress and songs stay on the device.

## Honest limitations
- UNO has no online play yet. NONOTUNE's rooms, GRIDLOCK's multiplayer, JAMBOX's bands and Boat Simulation's multiplayer are the online features.
- Accounts, friends, invites, calls and the AI voice were tested between browser tabs and separate browsers with a stand-in for Supabase and a mocked ElevenLabs; not yet against the live Supabase project or real ElevenLabs, and calls not yet across real networks.
- Meeting Rooms: public and private rooms with a Chairman, chat, Play Check, and in-game push-to-talk calls with shared game screens (`nx/rooms.js`, `nx/playcheck.js`, `nx/meetcall.js`).
- GRIDLOCK needs WebGL. Its multiplayer was tested between browser tabs (`?net=local`), not yet against the live service.
- Tested in Chromium on computer and phone screen sizes; not yet tested on every device and browser.
