# Nexellant — Design Notes

The single place where every approved decision is written down, so nothing gets
lost or reinvented. Update it whenever a decision is made or changed.

**Legend**
- ✅ **Decided** — approved by the owner. Build it this way.
- 💡 **Suggested** — Claude's recommendation, *not yet approved*.
- ❓ **Open** — still to be decided.
- ❌ **Rejected** — considered and dropped (kept here so it isn't suggested again).

Ideas that came from ChatGPT only count as decided where the owner agreed to them.

---


## The Vision for Nexellant (owner, December 2026) ✅

Nexellant is not an ordinary mini-game site and must never become a copy of a popular gaming website. The goal is
a platform that becomes popular in its own right. Every decision is measured against this:

- ✅ **Originality** — our own games, mechanics, characters, art and sound. No recreations of existing games.
- ✅ **Quality** — finished, polished, tested on computers and phones; nothing half-built ships.
- ✅ **Creativity** — ideas players haven't seen before, within the owner's approved designs.
- ✅ **Visual identity** — a recognisable Nexellant look (glossy, bright, dark neon / light terracotta), not a template.
- ✅ **Replayability** — reasons to come back: endless levels, collections, daily rewards, friends.
- ✅ **Fairness** — no pay-to-win; purchases and decorations are looks only; computer players are clearly marked.
- ✅ **Completeness** — every game has How to Play, saving that never resets player data, sound settings and clean UI.

Claude flags anything that does not fit this vision (💡/❓) instead of building it.

## 1. The website

### Categories and games ✅

| Category | Games |
|---|---|
| Cards | Last Card (was UNO), Solitaire, Spider, Pyramid |
| Fights | The Kingdom of Shadows |
| Puzzle | Tic Tac Toe, Memorix, **Mind Vault** (playable), **PetalPop** (playable) |
| Arcade | Ping Pong, GRIDLOCK, **VYRO** (playable) |
| Music | JAMBOX, Sonic Quest, NONOTUNE |
| Strategy | Chess, Checkers |
| Adventures | Battle Tower |
| Escape Room | The Library |
| Simulation | Boat Simulation |

- ✅ "Memory Match" was renamed **Memorix**.
- ✅ **Battle Tower** is the tower defense game; the separate "Tower Defense" entry and the
  "Defense" category were removed.
- ✅ **Spider** stays.
- ✅ "Grislock" was a typo — the name is **GRIDLOCK**.
- ❓ Checkers was placed in Strategy by default (not explicitly confirmed).
- ❓ Exact game name: "The Library" or "Library"?
- ❓ Should Mind Vault stay in Puzzle or move to Adventures?
- ❌ "United Nations Organization" — this is UNO.

### Site-wide open questions ❓
- Remove `Nexellant.zip` from the repository? (It is published with the site.)
- Replace the browser's pop-up search box with one in the site's own design?
- Online multiplayer, accounts, friends and chat need a backend; the site is static today.
  💡 Use Supabase (free tier), as the owner's *Sunday Driver 2* already does — no server of our own.

### Website redesign (December 2026) — owner's "Website Design and Development Requirements"
Built on branch `claude/vibrant-hopper-mam5ze`, shown on a Vercel preview, **not merged without the owner's approval**.
- ✅ **Opening:** always the Nexellant logo intro → homepage → choose a game → the game opens. A reload replays the
  intro; coming back from a game (Back) skips it. The installed app also opens on the homepage.
- ✅ **Homepage:** fills the screen; slow layered waves and soft gradients behind a short welcome; calm scrolling.
  Last Card (was UNO) is featured first. The catalogue shows all 20 games; unfinished games open a **preview page** (art, what it
  is, "Being made for Nexellant", similar games) instead of a "Coming soon" button.
- ✅ **Categories:** Card games, Fights, Puzzle, Arcade, Music, Strategy, Adventures, Escape Room, Simulation.
- ✅ **Themes:** dark = dark blue, white, subtle glow; light = light background, red accents, soft shadows. Site-wide,
  saved (`nexellant-theme`), applied before the page paints.
- ✅ **Header:** ☰ on the left, logo centred, then on the right Search, Favorites, Theme and the Coins wallet (owner's
  choice). Search opens a speech-bubble field whose tail points at the icon; tapping the icon again closes it.
- ✅ **Sidebar order:** Home · My Rooms · Friends + Invite Friends (grouped) · Settings · Update (with Check for
  updates, separate from Settings) · … · Profile (an icon, never a photo) · Help (under Profile).
- ✅ **Help** (was "How to Use"): topics plus a Help Assistant that answers questions about Nexellant and each game,
  on the device, with buttons to the right page. It is separate from any general AI assistant.
- ✅ **Settings** (sidebar): Appearance (theme, motion), Notifications (little notes on/off), Privacy and invites,
  App and offline (install, updates), Data. Everything is saved and applies everywhere.
- ✅ **Accounts are optional.** Guests play everything; they can't be found by name and see no Follow, Invite or Share
  buttons (rooms and friends pages explain that a profile is needed).
- ✅ **Follow** shows stats (following, followers, rooms). Followers are seen by name only, never their code.
- ✅ **Invites respect permission:** "Who can invite me" (anyone with my code / only people I follow / nobody). The
  button says why it's unavailable, and nothing is sent without permission. Every invite asks Accept/Decline first.
- ✅ **Meeting Rooms** (owner's "Meeting Rooms, Calls, Video Calls, and Play Check" + "Additional Meeting Room and
  Gameplay Call Requirements", December 2026). One room system (`nx/rooms.js`); no duplicate:
  - 💡 **Placement:** sidebar **Meeting Rooms** (find public rooms, see private ones locked, create, join with a code)
    right under **My Rooms** (the rooms you're in). Both open the same room page. ❓ Owner to confirm this placement.
  - ✅ Up to 10 members including offline ones (the Chairman can pick 2–10); a member can be in up to 4 rooms. The room
    stays while it has members (the creator can leave) and is deleted when the last member leaves.
  - ✅ **Public** rooms can be found and joined by anyone with a profile. **Private** rooms need the code; non-members
    see only the name, locked 🔒. Rooms are listed while one of their members is online (no database).
  - ✅ **Chairman (Boss) 👑:** the creator first. Only the Chairman renames the room, chooses public/private and the size,
    shares or renews the code, hands the role on, and starts calls. Not every member is an administrator. If the
    Chairman leaves, the longest-standing member takes over. Any member changes the icon, and the room is told.
  - ✅ **Room chat** with the room code at the top for members, the member list with online status (and the game
    they're playing), invites, and the 🎲 Play Check button. Announcements (joins, icon, Chairman) appear in the chat.
    💡 Messages are kept on each member's device (last 150); members who were away catch up from a member who is online.
  - ✅ **Play Check** (`nx/playcheck.js`): any member types "Play Check" in the chat (or taps 🎲). Nexellant picks one
    game at random: 💡 Rock Paper Scissors, Dice Duel or Quick Tap. Every member who is online plays, wherever they are
    on Nexellant (it comes to them inside a game too). A tie replays the **same** game between the tied players until
    one wins. The winner becomes Chairman, announced in the room. 💡 The member who started it runs the rounds; if they
    go offline, it stops and anyone can start again. Players who don't play in time are out of that round.
  - ✅ **Calls only while playing:** started by the Chairman from the room button inside a game (voice, or video).
    Everyone gets Accept / Decline; only those who accept join; declining doesn't affect chat or play. Members on the
    website get the same question, and Accept opens the Chairman's game. Leaving a call keeps you in the room; the
    Chairman's **End call** shows "The call has ended." to everyone, and the chat stays.
  - ✅ **Walkie-talkie voice:** push-to-talk, one speaker at a time (the button says who is talking), and the speaker's
    avatar glows. You speak in the voice chosen in **Profile → My call voice** (ElevenLabs speech-to-speech through
    `/api/voice?sts=`, the key stays on Vercel). Nobody is given a voice: without one, the call shows
    "[Chairman] called the group! Select a voice." 💡 "My own voice (no AI)" can be chosen on purpose. Messages are up to
    10 seconds and play one after another.
  - ✅ **Video calls = game screens only, never cameras.** Your game stays the main screen; the others' games appear as
    small screens along the side (right by default; ⇄ moves them left, – hides them), clear of the room button.
    💡 Games drawn on a canvas share automatically; for other games, "Share my game" asks the browser to share the tab
    (desktop browsers; phones can watch but may not share those games).
  - 💡 **Room settings** (each member, this device): voice messages play automatically or on tap; read the chat aloud in
    the sender's voice; pause the game's sound while someone talks; voice volume; plus the call voice. ❓ The owner's
    "agreed" music and automatic-read controls were never pasted — these are Claude's version until they are.
- ✅ **Ads (corrected):** short, labelled "Ad · Nexellant", never shaped like navigation. One ad per page view — no
  rotating banner. After a round, now and then (every 4th round, at most every 5 minutes), a small card in the corner
  that never covers the game and goes after 8 seconds. **Ads for bonus coins are removed.** Reward ads give a **free
  hint** in Mind Vault and NONOTUNE (4 seconds, 3 a day). Notifications stay occasional and can be turned off.
- ✅ **Install:** Settings → Install gives the browser's install prompt, or step-by-step instructions (iPhone, other
  browsers). The service worker stays; Update compares the installed version with the newest.

---

## 2. Last Card (was UNO) — playable

Our own colourful card game, from the owner's brief (December 2026). Files: `games/lastcard/` (engine.js rules,
ai.js computer players, net.js connections, sound.js, game.js screens). Tests: `tools/lastcard/` (engine, rooms,
offline). The old link `games/uno.html` forwards to it.

- ✅ **Name:** Last Card, with our own logo and cards (not UNO's name, logo or look). The call button is **"Last card!"**.
- ✅ **Logo:** bold glossy 3D "LAST CARD", each letter red/yellow/green/blue, on a small fan of our cards. Dark theme:
  white neon glow; light theme: soft red glow.
- ✅ **Cards:** our own design: a colour card with a white frame, a big white symbol, small corner symbols and a shine;
  wild cards have a four-colour diamond (no white tilted oval).
- ✅ **Home:** choose **Classic** or **Team**, each with its own explanation and setup. ❌ The Dare mode (removed by the owner).
- ✅ **How to Play** teaches both modes, every card, calling, catching and drawing; a **Tutorial** button at the bottom
  starts a guided practice game where Nexellant says what to do next.
- ✅ **Common rules:** 7 cards; match colour or number; Skip, Reverse (2 players = Skip), Draw Two, Wild, Wild Draw
  Four. You may draw instead of playing; a drawn card that fits may be played, otherwise pass. "Last card!" call;
  anyone can Catch! before the next player acts, and the forgetter draws 2.
- ✅ **Game length:** Quick round (default) or Play to 500. The winner scores the cards left in other hands: numbers
  face value, action cards 20, wilds 50.
- ✅ **Classic:** official rules (Wild Draw Four only with no card of the current colour, no challenge, no piling), 2–5 players.
- ✅ **Team:** Wild Draw Four any time; piling (+2 on +2, +4 on +2 or +4; the first who can't add draws the pile).
  2–5 teams, uneven allowed, up to 10 players, teammates seated apart, two decks above 6 players. Players tap a team
  to join, or the host taps Shuffle teams. Badges: Comet ☄ purple, Bloom ✿ pink, Moon ☾ silver, Acorn ❖ brown,
  Night ★ dark (never a card colour). A team wins when **all** its players are out, and scores the other teams' cards.
- ✅ **Coaches:** finished players leave the turn order, see teammates' cards, tap to suggest a card (it glows), chat,
  and once per round use **Take two** to lift 2 cards out of a teammate's hand (back into the deck).
- ✅ **Room vs room:** the host taps "Team up against another room", types its code or picks a room looking for a
  match; 2–5 rooms, 10 players; each room is one team and its chat stays private as the team chat.
- ✅ **Online rooms** (Supabase Realtime like GRIDLOCK, no new keys): Make a room → Public (in the list; others tap it
  and wait for the host to press Start) or Private (code). The host can add computer players; if the host leaves the
  next player becomes host; someone who leaves has their cards shuffled back into the deck and the game goes on.
  ✅ **A dropped connection isn't leaving** (owner, after a rematch: "I cannot play"; switching from the browser to another
  app for a moment had cost the seat after 3 seconds, which ended a two-player game). Someone who drops out now has
  **45 seconds** to come back to their seat; the host sees "… lost connection. Waiting up to 45 s…" and "… is back.".
  Pressing Leave or closing the tab sends a goodbye first, so those cards still go back at once. Tested in
  `tools/lastcard/drop-test.js`.
  💡 The host's device runs the rules and sends the whole table to everyone, so anyone can take over as host.
- ✅ **Turn timer** chosen by the host (or you, against computers): Off/10/20/30 s; on time-out a card is drawn and
  play moves on. Off by default against computers, 20 s suggested for public rooms.
- ✅ **Chat:** 💬 opens a table chat and a private Team tab, never covering your cards, with GRIDLOCK's safety (word
  filter, quick phrases, mute, rate limit).
- ✅ Pass and play and nearby play stay.
- ✅ **Computer players:** one level: legal and sensible (keep wilds, pick the colour held most, stop near-winners,
  catch forgotten calls, help their team, follow a coach's tip).
- ✅ **Look and sound:** smooth moving cards, special-card bursts, colour ripple for wilds, draw and discard piles,
  direction ring, turn glow; original WebAudio sounds and music with separate switches.
- ✅ **Coins:** win vs computers 10, win online 20, team win 15 each, Play to 500 win 40; up to 10 coin games a day.
  None in pass and play or the tutorial.
- 💡 Game-page comments written under "UNO" move to "Last Card" with the line at the end of
  `docs/supabase/profiles.sql`; favorites and play history move over on their own.

---

## 3. Memorix — Puzzle

- ✅ The **memory matching** game.
- ✅ **One single, complete game** (not a collection of mini-games).
- ❓ Everything else — design still to come.
- ❌ "Word Quest" word-clue game (ChatGPT's mix-up; that idea became Mind Vault).

---

## 4. Mind Vault — Puzzle

A riddle-solving game: the player enters a series of locked vaults, each holding a mystery.

- ❌ "Cluebound" — a suggested name for the word-clue game; it was folded into Mind Vault.

### Feel ✅
Mysterious, clever and futuristic — **never scary**.

### Main screen ✅
- Title **MIND VAULT**, tagline **"EVERY MYSTERY HAS A KEY"**
- "ENTER THE VAULT — Your next mystery awaits."
- Buttons: **Start Playing**, **My Scores**, **Settings**

### Difficulty ✅
Chosen when starting a new game:
- **Easy** — straightforward riddles and simple logic
- **Medium** — tricky clues and more thinking
- **Hard** — complex mysteries and challenging logic

❓ How difficulty relates to the vaults (separate riddle sets per difficulty?). 💡 For now: same vaults, difficulty changes help and points — see *Playable version* below.

### Challenge types ✅
**Logic** (reasoning) · **What Am I?** (object from clues) · **Patterns** (what comes next) ·
**Codes** (decode messages) · **Mysteries** (combine clues) · **Detective logic** (who did it)

### Answers, hints and scoring ✅
- Players **type** their answers; code puzzles get a separate **code-entry box**;
  some riddles are multiple choice.
- **Hints** are available but reduce the points earned.
- Points and a **personal best** score.

### Vault structure ✅
- Each vault: **4 riddles + 1 final mystery**. Riddle answers become clues for the final mystery.
- The vault door changes as you play: **each correct answer lights up one section**;
  solving the final mystery **opens the door with a satisfying animation**.
- Vaults unlock in order; a progress screen shows completed vaults.

### Vault 01 — The Entrance ✅
Introduces the riddle types.

| # | Riddle | Answer | Notes |
|---|---|---|---|
| 1 | The Missing Number: 2, 4, 8, 16, ? | **32** | |
| 2 | The Three Boxes (A: "not here", B: "in A", C: "not in B"; only one true) | **Box B** | Verified unique |
| 3 | The Secret Word: keys but no locks, space but no room, you can enter but not walk inside | **Keyboard** | |
| 4 | The Odd One Out: Triangle, Square, **Pentagon**, Cube | **Cube** | ✅ Circle replaced by Pentagon so only the cube fits; real 3D cube drawn — `games/mind-vault/shapes/` |

**Final mystery — The Four-Digit Lock → 2286** ✅
1. The **last digit** of the answer to Riddle 1 → 2
2. The number of the box with the key (A=1, B=2, C=3) → 2
3. The number of letters in the answer to Riddle 3 → 8
4. The number of **faces** on a cube → 6

(💡 Wording fixed from ChatGPT's version: "the final number" was 32 — two digits — and
"sides" could mean edges, 12.)

### Vault 02 — The Hidden Workshop ✅
Mission: find the missing **crystal** that powers the workshop's central machine.
Introduces **detective logic**. The final mystery is not a combination lock.

| # | Riddle | Answer | Notes |
|---|---|---|---|
| 1 | The Three Inventors — Alex: "Bella took the crystal." Bella: "Charlie took the crystal." Charlie: "Bella is telling the truth." Only one is truthful. | **Bella** | 💡 Keep this original wording; it was already correct (ChatGPT's "fix" was unnecessary) |
| 2 | The Strange Clock: 3:00→15, 4:00→20, 5:00→25, 6:00→? | **30** | |
| 3 | The Silent Message: `8 – 5 – 12 – 16` (A=1, B=2…) | **HELP** | 💡 ChatGPT wrote 2–5–12–16, which spells "BELP" |
| 4 | ❓ Missing from the pasted chat | | |

**Final mystery** → **Drawer B** (the crystal is in one of three drawers).
❓ The clues are missing from the pasted chat — verify when found.
**Ending:** the crystal rises from the drawer and returns to the machine; the whole workshop lights up.

- ❌ Earlier name "The Forgotten Code".
- 💡 Keep the crystal story throughout (the intro once mentioned "who changed the machine's settings").

### Vault 03 — The Lost Observatory ✅
Star patterns, hidden codes and a telescope mystery.

| # | Riddle | Answer | Notes |
|---|---|---|---|
| 1 | 3, 6, 12, 24, ? | **48** | 💡 Same doubling idea as Vault 01 — replace with e.g. 1, 3, 6, 10, 15 → **21** |
| 2 | The Astronomer's Code: 1 – 3 – 5 – 7 – 9 | **25** | 💡 The note gives the method away; hide it, e.g. "the password is the total light of all five stars" |
| 3 | The Missing Planet: Mercury … Uranus, ? | **Neptune** | |
| 4 | "I can show you distant stars… I have a long tube, but I am not a tunnel." | **Telescope** | 💡 Title "The Telescope's Secret" gives the answer away — rename, e.g. "The Long Tube" |

**Final mystery — as written by ChatGPT:** `48 + 25 − 8 + 1` → **66**.
💡 Suggested fix: don't show the equation; give clues instead — "Start with the number from the
first riddle. Add the astronomer's password. Subtract the missing planet's position from the Sun.
Add the number of letters in the final answer." → 48 + 25 − 8 + 9 = **74**
(or **47** if Riddle 1 becomes 21). 💡 Rename "Star Crystal" (crystal repeats Vault 02), e.g. Star Map.

- ❌ Earlier name "The Hidden Truth".

### Vault 04 — The Ancient Library (in progress)
Mission: find the legendary book ***The First Secret***, hidden for hundreds of years.

| # | Riddle | Answer | Notes |
|---|---|---|---|
| 1 | The Missing Letters: A, C, E, G, ? | **I** | |
| 2 | The Three Books — Red is not first; Blue is before Green; Green is not last | **Green Book** (order: Blue, Green, Red) | 💡 Good candidate for a hint |
| 3–4 | ❓ Not yet designed | | |

❓ Name clash with the separate Escape Room game **The Library** — related, or rename the vault?

### Playable version (December 2026) — `games/mind-vault/index.html`
Built from the decisions above. The ✅ riddles and answers are used exactly as approved.
Where the notes had gaps, Claude filled them; each choice is marked 💡 and can be changed.

- **Screens:** main screen (exactly as ✅) → difficulty → vault list (progress screen, vaults unlock in order) → inside a vault → vault opened. Plus My Scores and Settings.
- **Inside a vault:**
  - The four riddles can be solved in any order (as in the original chat).
  - The final mystery unlocks after all four, and shows a clue notebook of the answers found.
  - Each correct answer lights one section of the door. The final answer spins the wheel and slides the door aside with light behind it.
- **Answers:**
  - Typed answers ignore capitals, punctuation and "a / an / the". Sensible variants are accepted (e.g. GEAR / cog).
  - Codes use one box per character.
- 💡 **Difficulty** (was ❓). Same vaults; difficulty changes how much help you get and how much you earn:
  - **Easy:** every riddle shows answer options.
  - **Medium:** as designed (some riddles multiple choice, the rest typed).
  - **Hard:** no options; everything is typed.
  - Points ×1 / ×1.5 / ×2.
- 💡 **Points:**
  - A riddle is worth 100 and the final mystery 200, times the difficulty multiplier.
  - Each hint costs 25% of a riddle's worth, and each wrong answer 10%. You always keep at least 20%.
  - Personal best is kept per vault and per difficulty.
- 💡 **Coins** (shared Nexellant wallet): +10 / +20 / +40 the first time a vault is opened on Easy / Medium / Hard.
- 💡 **Progress:**
  - A vault unlocks for every difficulty once the one before it is opened.
  - A half-finished vault is remembered.
- 💡 **Settings:** sound effects, light theme (shared with the site), reset progress.
- Nexellant's own ads: a strip and a reward on the main screen, and now and then one after a vault opens.

**Gaps Claude filled 💡:**
- **Vault 02, Riddle 4 — The Turning Teeth** (What Am I?):
  - "I have teeth, but I never bite. I turn all day without going anywhere. Lock me together with my friends, and a machine begins to move." → **Gear**.
- **Vault 02 final — The Three Drawers** (answer ✅ Drawer B). The drawers: A stamped 30 with a gear handle, B stamped 30 with a gear handle, C stamped 25 with a round handle. Clues:
  1. Bella's key only fits B and C.
  2. The drawer is stamped with the clock's 6:00 number (30).
  3. The HELP message is on Drawer C, which the thief did not use.
  4. The handle is shaped like Riddle 4's answer.
  - → only **B** fits.
- **Vault 03:** the 💡 suggestions above were applied.
  - The astronomer's note no longer gives the method away ("the total light of all five stars").
  - Riddle 4 is retitled **The Long Tube**.
  - The final mystery uses clues instead of showing the sum: 48 + 25 − 8 + 9 = **74**. It is called **The Star Map**.
  - Riddle 1 keeps **48** (✅).
- **Vault 04, Riddle 3 — The Shifted Word** (Codes): "TFDSFU", every letter moved one step forward → **SECRET**.
- **Vault 04, Riddle 4 — The Spine Without Bones**: "I have a spine, but no bones. I have leaves, but no branches. I can tell a whole story without saying a word." → **Book**.
- **Vault 04 final — The Shelf Code:**
  - Position of Riddle 1's letter in the alphabet (I = 9), the letters in SECRET (6), and the Green Book's place (2nd) → **962**.
  - Ending: *The First Secret* opens to one line, "Every mystery has a key."
- A "More vaults are coming" card follows Vault 04.

---

## 5. GRIDLOCK — Arcade

> **GRIDLOCK is built in 8 sections** (see the table under "Decisions (December 2026)"). The headings below are
> topics of the design, not build sections.

A **first-person maze game**. You are a glossy ball rolling through the maze to reach its destination.

> **Scope rule ✅ — GRIDLOCK is a maze-navigation game, not a ball adventure game.**
> **Every new feature must make GRIDLOCK a better maze game.** No feature overload.
> Jumping and bounce pads stay, but only as **occasional mechanics in suitable levels**, never the focus.

### Core identity ✅
- Navigate artistic maze layouts and reach the **destination**.
- Find routes through walls and corridors.
- Cross bridges and multi-level pathways.
- Discover and activate switches.
- Compete or cooperate in multiplayer.
- Earn coins through gameplay.
- Customise your glossy ball.
- See the maze through the first-person ball-eye camera.
- **Look and feel:** artistic, clean and modern — **not realistic, scary or unnecessarily complicated**.

### Mazes ✅
- **Wall layout:** walls form pathways, some narrow; every level has its own arrangement.
- **Bridge-over-walls layout** (Hard difficulty · multiplayer): bridges sit **above** the walls, so paths
  cross over each other on two levels.
- **Bridges — all three types, mixed across levels** so players don't know what to expect:
  **permanent** (always crossable) · **activatable** (flip a **switch** or solve a small challenge) ·
  **moving** (rotates or shifts, changing which paths are open).
  💡 Introduce each type once early on, then mix them freely.
- **Jumping:** only over **obstacles made for it** (small gaps). **Walls can never be jumped** — that's cheating.
- **Bounce pads** (occasional): launch higher than a jump to cross bigger gaps or reach shortcuts; free;
  work for humans and AI; a level can have several; **small, medium and large**, chosen per level.
  💡 A pad never carries a ball over a maze wall — only across gaps, up to bridges or onto designed shortcuts.
- **Visibility:** players on a bridge see players underneath and vice versa; bridges never completely hide
  the lower paths.

### Maze environments ✅
- Each environment changes the maze's **colours, wall look, floor design and atmosphere** — visual only;
  gameplay never changes.
- **The first environment is "Classic", and it follows the site theme:**
  - **Dark theme → Neon:** dark navy floors, clean glowing blue walls, subtle light effects.
  - **Light theme → Terracotta:** warm terracotta walls, a light background and soft shadows.
- **Classic is the default for everyone**, and it **switches automatically** when the player changes between
  dark and light — no separate environment setting.
- 💡 Each player sees their own theme's version, even in multiplayer (it's visual only).
- 💡 Coins, AI antenna tips and switches must stand out clearly in both versions.
- ❓ ChatGPT's GRIDLOCK sections 1–7 (Stars, GRIDLOCK Coins, Ball Decoration Shop, Level Replay, …)
  weren't pasted yet.

### Difficulty and progression ✅
- Levels get harder through **cleverer wall layouts, trickier pathways and bridge arrangements** —
  **not** by piling on extra mechanics.
- 💡 Tools for harder mazes: bigger mazes, more dead ends and branches, loops, similar-looking corridors,
  bridges introduced in stages (none → permanent → switch → moving), switches that must be used in order.
- ✅ Levels unlock one after another (round 1); ✅ no Stars (see "Decisions (December 2026)").

### Camera and looking around ✅
1. The camera is your **ball's eye** (first person).
2. You **never see your own ball** while playing — only on the mini-map.
3. You see other players' balls, including on bridges above and paths below.
4. The camera follows your movement and **turns smoothly**.
- **Look around (like *Sunday Driver 2*):** swipe on a touchscreen or drag with the mouse.
  💡 Borrowed from Sunday Driver: 360° left/right plus tilt up/down; looking never changes where you roll;
  while rolling the view glides back ~1 s after you let go, while stopped it stays put; **Z / X** look
  left/right, **hold B** to glance behind; drags starting on a button never turn the camera.

### Mini-map ✅
- **Small map** in a corner (simplified, nearby) and an **expanded map** (larger area); switch any time.
- **Never the exact full maze.** Unexplored areas stay hidden; **explored areas stay on the map**.
- Shows walls, paths, bridges (both levels), switches, players and your position.
- **Players on the map:** every map shows **every player**, in every mode (see grilling round 2).
- **Rotates with you** — your direction is always up. ChatGPT's master list says "by default".
  ✅ No fixed-map setting — answered in grilling round 1 ("The mini-map always rotates with you").
- 💡 A small compass marker. 💡 Pause while the expanded map is open in single-player (not in multiplayer).
- ❌ Showing the entire layout (replaced).

### Controls and movement ✅
- **Keyboard:** W forward · S backward · **A / D turn** (the view turns; no sideways strafing). **Arrow keys** too.
- **Touch:** on-screen **directional buttons** with the same actions.
- **No joystick** in GRIDLOCK (too hard) — the joystick belongs in the driving simulation.
- Every control method feels equally responsive; nobody is forced to use one.
- **Jump:** **Space** on the keyboard, a **jump button** on touchscreens. Jump height is always the same;
  jumping is free (no coins).
- **Momentum:** after you let go the ball rolls a little and gradually slows down; you can still steer.
  Smooth — never slippery or frustrating.
- **Walls:** head-on → **gentle stop**; at an angle → **slide along it**. No passing through walls, no getting
  unfairly stuck in corners; collisions stay predictable.

### Balls and looks ✅
- All balls are **smooth, glossy spheres**.
- **Players choose their ball colour** (free) — any colour, including unusual ones like brown; **coins buy decorations and patterns** (stripes, patterns…).
  You see your own ball on the mini-map and in menus; others see it in the maze.
  💡 A preview screen to admire your ball.
- **Same colour in one match:** the later player's ball gets a **slightly different shade** for that match only.
- **Visual style** (concept image [`concepts/gridlock-ai-vs-player.png`](concepts/gridlock-ai-vs-player.png)):
  **gold coins with a star**, a maze in **blue tones**.

### AI balls ✅
- AI balls make the maze feel alive — not decoration — in **single-player and multiplayer**.
- **How many:** GRIDLOCK **chooses automatically**, and **never too many**.
- Personalities: **Explorer** (tries different pathways) · **Careful** (avoids risky routes) ·
  **Competitive** (races to the destination) · **Curious** (explores switches and bridges) ·
  **Friendly** (sometimes follows other balls).
- Same movement, collision and jumping rules as players; they use bridges and switches; no cheating;
  they don't follow you everywhere. Players can still enjoy the maze without AI.
- **The antenna:** every AI ball has a thin, **slightly zigzagging / bent antenna** with a **small round tip
  that glows gently**, visible from every angle. **No robot face.** Human balls have **no antenna**.
- **No name tags, labels or badges above any ball** — AI or human. The antenna alone marks an AI ball.
- ✅ **A computer ball's colour tells you its personality** (owner, December 2026): **yellow = Curious** (owner).
  💡 The rest: **red = Competitive** (Nova), **blue = Explorer** (Orbit), **green = Friendly** (Echo),
  **purple = Careful** (Luma). The colour belongs to the personality, not the name, so any future ball with the same
  personality has the same colour. It's taught three ways: a "Computer balls" legend on the menu, a hint the first
  time you come near each personality ("Yellow ball: Pixel, the curious one…", once ever, saved as `gridlock-met`),
  and the pause menu listing the balls in the current maze. The antenna tip glows in the same colour.
- 💡 Name them Nova, Pixel, Orbit, Echo (like UNO's computer players).
- 💡 The antenna stays upright while the ball rolls; it can never be bought; AI balls get a matching
  mini-map marker.

### Coins ✅
- **Stepping on AI balls earns coins**; the AI ball bounces playfully; each AI ball has a **reward cooldown**.
- **Stepping on human players gives no coins** — they can still bounce off each other for fun.
- **Earning coins — four ways:** completing levels · discovering hidden areas · stepping on AI balls ·
  finding special coin spots. Balanced so nobody has to grind.
- **Spending coins:** ball decorations and patterns.

### Multiplayer ✅
- **Joining — both**, as in *Sunday Driver 2*:
  **open world** (press Play, no code, shared public maze) and **private rooms with a code**.
  💡 As in Sunday Driver: a player cap per copy with overflow into "copy 2, 3…"; 4-letter codes, 2–8
  players, the creator is the host.
- **Three modes, chosen before you start playing** (like *Sunday Driver 2*'s game rooms, where the host
  picks the mode in the lobby):
  1. **Together** — everyone explores the same maze and tries to reach the exit.
  2. **Race** — the first ball to reach the exit wins.
  3. **Team Challenge** — players cooperate to activate switches, solve maze challenges and find paths.
  💡 Keep Together and Team Challenge distinct: Together is relaxed (no winner, no timer, help if you like);
  Team Challenge levels are **built to need teamwork** (e.g. one ball holds a switch while others cross).
- **Mode selection screen:** three cards — **Together** ("Explore together"), **Race** ("Reach the exit
  first"), **Team Challenge** ("Solve challenges together"). After choosing, players enter **that mode's
  lobby** before the maze begins.
- **Every mode's lobby offers two ways in:** **Play** — join a public lobby with whoever is online, no code
  (this is the open world) — and **Play with Friends** — create or join a private room with a code.
- **Ready system:** choose a mode → enter the lobby → each player presses **Ready** when prepared to start.
  💡 Once everyone is Ready (and the minimum player count is met), a short 3-2-1 countdown starts the maze.
  💡 Public lobbies also start after a short wait timer, so one idle player can't hold everyone up;
  in private rooms the host can start once everyone is Ready.
- **Players per match:** **Together** up to **8** · **Race** **2–6** · **Team Challenge** **2–4**
  (a maze is tighter than Sunday Driver's cities, so corridors don't get jammed).
- **Co-operative:** cross bridges together, take different levels and meet on the other side, help each other
  activate bridges.
- **Collisions:** balls **gently push each other aside**; nobody is eliminated, damaged or loses progress;
  players can **move around each other**; no uncontrollable bouncing.
- **Who's who:** no name tags. **Chat** is how players talk, ask questions and find out names.
  💡 Each chat message shows the username next to a dot in the ball's colour; names next to coloured dots on
  the expanded map; colour-coded event messages ("🟠 Sam flipped a switch!"); a lobby screen showing each
  ball with its name.
- 💡 **Chat safety (as in Sunday Driver):** short typed messages plus quick phrases, a word filter,
  per-player mute, a Chat on/off setting; usernames, never real names, with a first-time safety tip.
- 💡 **Technology:** Supabase Realtime on the free tier, as Sunday Driver uses — no server of our own.

### Grilling decisions ✅ (round 1)
- **Levels:** one list of hand-built levels that **unlock one after another**, getting harder gradually, in
  **Easy, Medium and Hard** sections. Bridge levels start in the Hard section.
- **Destination:** every maze ends at a **glowing exit gate**, hidden on the mini-map until you've seen it.
- **Single-player has no way to lose:** reaching the exit always completes the level, even if an AI ball gets
  there first.
- **Missed jump:** you drop to the floor below and keep playing — no restart, no penalty.
- **AI behaviour with players:** Explorer may gently bump · Careful avoids players · Competitive may bump
  while racing · Curious approaches and bounces playfully · Friendly happily bounces. Nobody loses anything.
- **Jumping onto things:** you may jump onto **balls** and onto **obstacles**. **Never over or onto walls.**
- **Coins are GRIDLOCK-only for now**, saved on the device (moving to an account once Nexellant has sign-in).
- **The mini-map always rotates with you** — no setting for a fixed map.
- **Race ending:** the first ball to the exit is announced the winner; everyone else gets **30 more seconds**
  to finish for placings, then results.
- **Team Challenge ending:** complete only when **every player** reaches the exit.

### Grilling decisions ✅ (round 2)
- **Speed:** the **longer you hold forward, the faster you roll**, up to a top speed (tap to creep, hold to
  speed up). Keyboards and most phones can't sense how hard a key is pressed.
- **Bridge edges:** **mixed** — some bridges have edges, some have open sides, not tied to difficulty.
  Falling off works like a missed jump: drop to the floor below and keep going.
- **Seeing through bridges — both ways:** players on a bridge can see players **underneath** it (shown faintly
  through the bridge), and players underneath can see players **on** the bridge above.
- **Nobody is ever hidden on the map — in any mode, Race included.** Every map shows every player; no map
  only shows you.
- **15 levels to start:** 5 Easy, 5 Medium, 5 Hard.
- **Replays:** any finished level can be replayed; **coins for finishing a level are paid only the first time**
  (AI-ball and coin-spot coins still count, with their cooldowns).

### Grilling decisions ✅ (round 3)
- **Joining a match that has already started:** **not allowed in any mode** — newcomers wait until the
  current match finishes (like Sunday Driver's game rooms). Keeps races and challenges fair.

### Was open (grilling round 3) — settled for section 8 💡
- These were settled by Claude while building section 8 (see "Build section 8 details"); the owner can change any of them:
  players beyond the small map's area · shared explored areas · multiplayer mazes · AI balls per mode · coins in multiplayer.
- ❌ An older table fragment that stood here was replaced by later decisions: "one speed" → **hold to speed up**
  (round 2); "bridges have low edges" → **mixed edges** (round 2); "coins GRIDLOCK-only?" → **one shared Nexellant
  wallet** (owner, in NONOTUNE's coin decisions — this replaces round 1's "GRIDLOCK-only for now").

### Decisions ✅ (December 2026) — and the 8 build sections
- ✅ **No Stars** — coins and unlocking levels already reward progress, so GRIDLOCK stays a clean maze game.
- ✅ **Together ends when everyone has reached the exit** (or the host ends it). Each ball that gets there gets a
  ✓ and can keep rolling around or watch.
- ✅ **Built in 8 sections** (owner: "8 sections. Start with section 1"). Each section is playable on its own:
  | Section | What it adds | Status |
  |---|---|---|
  | **1. Rolling through a maze** | Ball-eye camera, hold-to-speed-up rolling with momentum, A/D turning, look-around, walls (gentle stop / slide), glowing exit gate, Classic look (Neon in dark · Terracotta in light), touch buttons, the **5 Easy levels** unlocking in order | ✅ built |
  | **2. Mini-map** | Small and expanded maps, rotating with you, explored areas only, exit hidden until seen | ✅ built |
  | **3. Jumps and pads** | Jump (Space / jump button), blocks to jump over or onto, bounce pads, the **5 Medium levels** | ✅ built |
  | **4. Bridges, switches and the underground** | Two-level paths above and below: permanent, switch and moving bridges with mixed edges, falling to the floor below, seeing through bridges; **underground ways** with ramps; the **5 Hard levels** | ✅ built |
  | **5. AI balls** | Nova, Pixel, Orbit, Echo… with antennas and the five personalities | ✅ built |
  | **6. Coins and treasures** | Level, AI-ball, coin-spot and hidden-area coins in the shared Nexellant wallet; **treasure chests and a gem in every level**; replays | ✅ built |
  | **7. Ball looks** | Free colours, decorations and patterns shop, ball preview | ✅ built |
  | **8. Multiplayer** | Together, Race and Team Challenge; Play and Play with Friends lobbies, Ready, chat | ✅ built |

### Build section 1 details 💡 (as built)
- **Where:** `games/gridlock/` (page, `levels.json`, three.js 0.187.0 in `vendor/`, MIT licence kept). Linked from
  the Arcade category as Available. Preview: `docs/concepts/gridlock-section1.png`.
- **Rolling:** hold ▲ / W / ↑ and speed builds up to a top speed of 7 (about 1.5 s); let go and the ball coasts
  to a stop. ▼ / S / ↓ rolls back slowly (top speed 3.5). ⟲ ⟳ / A D / ← → turn with a short ease-in.
- **Walls:** head-on you stop gently with a soft thud; at an angle you slide along and lose only a little speed.
- **Looking around:** drag or swipe on the view · Z / X look left and right · hold B to look behind. While rolling
  the view glides back to the front after a second; while stopped it stays where you left it.
- **Exit gate:** a glowing gold ring with a light pool on the floor; rolling through it finishes the level.
- **The 5 Easy levels:** First Roll (5×5) · Twin Halls (7×6) · The Courtyard (7×7, open courtyard) · Mirror Steps
  (9×7) · Blue Gardens (9×9, open courtyard). Mirror-symmetric layouts with a few loops, start at the bottom,
  gate at the top. Made with `tools/gridlock/levels.py` (fixed seeds, minimum route length per level), then
  saved as plain text maps in `levels.json`; preview `docs/concepts/gridlock-easy-levels.png`.
- **Progress:** levels unlock in order; best time per level (`gridlock-progress`). Sound and touch-button
  settings in the pause menu (`gridlock-settings`). Touch buttons show on phones and tablets automatically.
- **Classic look:** Neon (navy walls with faint glowing scan lines and blue top edges, dark grid floor) in the dark
  theme; Terracotta (orange walls with thin brick lines, soft shadows, cream floor) in the light theme. Switching
  the theme in the menu changes it at once.
- **Pausing:** Esc, the ⏸ button, or leaving the tab or window pauses the clock.
- **No WebGL:** a short message explains that 3D can't run on that browser, instead of a blank screen.
- **Medium and Hard** show as locked notes until section 4.

### Jumps, blocks and pads ✅ (December 2026)
- ✅ **Sections 3 and 4 swapped** (owner said "Continue" after Claude recommended it): jumps, pads and the Medium
  levels come first; bridges and switches arrive together with the Hard levels, where bridge levels start.
  Switches only work bridges, so they moved with them.
- ✅ **Jump obstacles are blocks** (owner: "Anything like a block or something"): low blocks you jump **over or
  onto**. No trenches, so in the Medium levels there's nothing to fall into — a missed jump just bumps the block.
- ✅ **Bounce pads are flat, like ordinary floor** (owner: "They're normal like ordinary floors"): flush with the
  floor, no spring sticking up; rolling onto one launches you.
  💡 A faint ring pattern on the tile, so players can learn to spot pads without them shouting.
- ✅ **Medium worlds:** Claude's choice (owner: "Anything"). 💡 Snowy mountains · a gallery (the room level, Medium 2)
  · pine forest · a lake at dusk · autumn hills.
- 💡 **Three kinds of block:** a **hurdle** (a low bar across the corridor, 0.5 m) and a **low block** (a whole cell,
  0.6 m) can be jumped over or onto (the jump is about 1 m, the ball 1.4 m across); a **tall block** is too high to jump and always has a **pad** in front of it.
  Blocks look different from walls (their own colour and glowing edges) and are lower than walls.
- 💡 **Pad sizes, one per level:** small (Medium 1–2), medium (3–4), large (5) — a bigger pad comes with a taller
  block (1.2 m, 1.6 m, 2 m). A pad's launch can rise above the walls for a moment (a quick look over the maze), but walls still stop
  the ball — nobody ever passes over a wall.
- 💡 Obstacles sit on straight stretches of the way to the exit and are **mirrored like the walls** (otherwise the
  mirrored route would be a free way round). The corridor is walled on both sides for a whole cell before and after
  each one, so however you reach it (the mazes have loops) you come straight at it with room for a run-up.
- 💡 A pad's bounce reaches right up to its tall block, so a short landing just bounces you again — straight up the
  block's face and onto it. Nobody gets stuck between a pad and its block.
- 💡 In the air you keep your speed and can still turn; brushing a wall doesn't slow you, only a head-on hit stops you.
- 💡 **The 5 Medium levels:** Snowy Pass (🏔️ snowy mountains, falling snow) · The Gallery (🖼️ the room: paintings
  on the walls) · Pine Trail (🌲 pine forest, mushrooms) · Duskwater (🌅 a lake at dusk with reeds and a far shore) ·
  Amber Hills (🍂 autumn trees, golden hills, hay bales). Mazes 9×9 to 13×11. Preview
  `docs/concepts/gridlock-medium-levels.png` (purple = blocks, green = pads) and `docs/concepts/gridlock-medium.png`.
- 💡 The first Medium level shows a hint about jumping and pads; the ⤒ jump button appears on phones only in levels
  with blocks. The map shows blocks you've seen (purple) and pads (rings).

### Underground ways and treasures ✅ (December 2026)
- ✅ **Underground ways** (owner: "don't forget the underground way and treasures"). The underground is an
  **ordinary part of the maze**, one floor down — it can hold treasures, the exit, anything (owner: "Like ordinary,
  the underground could have treasures, the exit, etc").
- ✅ **Treasures: both** coin **chests** and **one special gem in every level** (owner: "Both").
- ✅ **How you get down, and when it's built: Claude's choice** (owner: "Dunno your choice", "Your choice").
  - 💡 **Ramps:** a gentle ramp in a corridor rolls you down into a tunnel and another rolls you back up. You can see
    them coming and roll either way, so the underground is never a trap — even when the exit is down there.
  - 💡 **Built in section 4** together with bridges (both are two-level paths, above and below the maze floor), and
    **treasures in section 6** together with coins. Still 8 sections.
  - 💡 Underground: tunnels lit by lamps along the walls, the sky shut out; the mini-map shows the floor you're on.
  - 💡 Chests: glowing, in dead ends and underground; rolling into one opens it and pays coins into the shared
    wallet **once per chest**. Gems: one per level, a different gem each level, kept in a gem collection on the
    GRIDLOCK menu (no coins). Each level card shows chests found and whether its gem is found.

### Build section 4 details 💡 (as built, December 2026)
- **Two floors and the bridges over them.** In every Hard level the ground is split into parts with **no way between
  them on the floor**: you cross over the walls by a bridge or underneath them by a tunnel. Finding the way up or
  down is the puzzle, so the levels stay maze levels.
- **Ramps:** straight, two cells long, walled on both sides and open only at one end, like a dead end of the maze —
  so you always see them coming and can roll back down. Lines across them show the slope. Ramps up always have
  glass rails (you're above the walls near the top).
- **Bridges:** see-through decks 3.2 m up, above the 2.4 m walls, so you look out over the whole maze while you
  cross (everything nearby goes on your map) and balls underneath can see you. **Edges are mixed:** of each
  mirrored pair of bridges one has glass rails and the other has open sides. Rolling off works like a missed jump —
  you drop to the floor below and keep going. Bridges only ever pass over the parts they join, so a fall never skips
  part of the maze.
- **The three kinds, introduced in order:** permanent (Hard 1) · built by a switch (Hard 3) · moving (Hard 4) —
  then mixed in Hard 5.
  - **Switches:** a glowing pink button in the floor with a beam of light above it, so you can spot it from a
    distance and from bridges. Rolling over it turns it green with a chime. It builds its bridge (shown until
    then as a dashed pink outline, with glowing bars across the ramp tops) or opens a gate across a way down. It
    stays on for the rest of the run. Each switch works the bridge on its own side; in Hard 5 the switches are
    used in order (the first one's bridge leads to the second).
  - **Moving bridges:** a green part of the deck slides one cell sideways and back. Every 10 seconds it stays in
    line for 5 seconds, then slides out, leaving a gap too long to jump. It carries you if you're on it. You wait at
    the top of the ramp until the way lines up. The two of a mirrored pair take turns.
- **The underground:** ramps down (3.6 m) into tunnels with walls of their own, lamps along the walls and a ceiling
  that shuts out the sky. The daylight fades as you go down and a lantern lights the way around you. It's an
  ordinary part of the maze: in Hard 2 and Hard 5 the **exit gate is down there**. When you finish below ground,
  the camera looks slowly around the tunnel instead of rising over the maze.
- **The map shows the floor you're on** (GROUND / UNDERGROUND on the small map, and on the expanded map). Each floor
  has its own explored areas. Ramps show as chevrons pointing up, bridges as orange strips (dashed pink until their
  switch is pressed, the moving part green and moving), switches as pink or green dots, and closed gates as pink bars.
- **The 5 Hard levels** (13×13 at most, mirror-symmetric, made by `tools/gridlock/levels.py`):
  | Level | World | What's new |
  |---|---|---|
  | 1. Skyway | ☁️ Sky islands — the maze on a floating island; more islands and a sea of clouds below | Permanent bridges |
  | 2. Deep Roots | 🌸 Blossom garden — cherry trees, falling petals, stone lanterns | Ramps down to the tunnels; the exit is underground |
  | 3. Switchback | 🌃 City at night — lit-up towers, a ring road, street lamps | Bridges built by switches |
  | 4. Clockwork | 🌌 Northern lights — rippling aurora over snowy pines | Moving bridges |
  | 5. The Grand Library | 📚 Library (the room) — bookshelves from floor to a 7 m ceiling | A switch builds a bridge, a second switch opens the way down to the exit |
  Preview: `docs/concepts/gridlock-hard-levels.png` (ground floor on top, underground below; bridges orange, moving
  parts green, ramps grey, ways down green, switches pink) and `docs/concepts/gridlock-hard.png`.
- Each Hard level's first hint explains what's new. Space still jumps; the ⤒ button only shows in levels with blocks.

### Build section 5 details 💡 (as built, December 2026)
- **Five computer balls, one per personality** (Luma is new, for the fifth):
  | Ball | Colour | Personality | What it does |
  |---|---|---|---|
  | **Nova** | red | Competitive | Races you to the exit from the start, setting off when you do. It finds and presses the switches it needs on the way. When it gets there it slips into the gate ("Nova reached the gate first — keep going, there's no losing here!", once), and a few seconds later starts a new race from the start. |
  | **Pixel** | yellow | Curious | Visits switches (unpressed ones only after the first 45 seconds, so you get the first go at the puzzle), ramps, bridges, pads and blocks, and now and then rolls over to you and does a few happy hops before going off again. |
  | **Orbit** | blue | Explorer | Rolls to far-off places it hasn't been yet, trying different ways. |
  | **Echo** | green | Friendly | Follows you (or another computer ball) for 10–15 seconds, a few metres behind, hopping when it's close; then goes its own way for at least 20 seconds. |
  | **Luma** | purple | Careful | Slowest; keeps away from you, and avoids open-sided and moving bridges when there's another way. |
- **How many** (never too many): none in Easy 1, so you learn the controls alone · 1 in the rest of Easy · 2 in Medium
  and Hard 1–3 · 3 in Hard 4–5. They start somewhere else in the maze (Nova at the start); which one appears where
  is set per level. **Pause → Computer balls** turns them off.
- **Same rules as you:** the same rolling, turning, top speed, jumping, pads, ramps and bridges. They find their way
  on the floors you can reach (bridges, ways down), jump low blocks with a run-up, take bounce pads onto tall blocks,
  wait at the top of a ramp until a moving bridge lines up long enough to cross, and press switches by rolling over
  them (the hint says so: "Nova rolled over a switch. A bridge has appeared."). If they're stuck they back up and
  find another way; if they fall off a bridge they carry on from where they land.
- **Looks:** glossy, in their colour, with a light stripe and spots so you can see them roll; a thin, slightly
  zigzag dark antenna with a softly pulsing glowing tip. It stays upright, leans a little when they speed up or
  slow down, and wobbles after a bounce. No faces or name tags.
- **Meeting them:** balls bump each other (both are pushed apart and slow down, with a soft knock). **Land on top of
  one** and you bounce up with a "boing" while it squishes — this is where the coins for stepping on AI balls go in
  section 6. Their sounds get quieter with distance.
- **Map:** each one is a dot in its colour with a little antenna, where you've explored; faint when it's on the
  other floor.
- You can never lose in single-player: Nova reaching the gate first changes nothing.
- Easy 2, where the first one (Echo) appears, opens with a hint: balls with an antenna are computer balls.
- Preview: `docs/concepts/gridlock-ai-balls.png`.

### Build section 6 details 💡 (as built, December 2026)
- **One shared wallet:** coins go into `nexellant-coins`, the same wallet NONOTUNE uses. It shows as 🪙 on the GRIDLOCK
  menu and under the pause button while you play; every coin you get pops up as "+n" beside it.
- **The four ways to earn, and how much:**
  | Way | Coins | How often |
  |---|---|---|
  | Finishing a level | Easy 10 · Medium 25 · Hard 50 | The first time only (replays pay the other kinds) |
  | Treasure chests | Easy 5 · Medium 8 · Hard 12 each | Once per chest, ever |
  | The hidden corner (where the gem is) | 10 | Once per level, ever |
  | Coin spots (gold coins with a star, floating and spinning) | 1 each | Each fills up again an hour after you take it |
  | Landing on a computer ball | 2 | Each ball pays at most every 30 seconds (it still bounces you) |
  A first run through a level with everything found pays about 33 (Easy), 63 (Medium) or 100 (Hard).
- **Where things are:** worked out from each maze, so they never move. The **gem** is in the level's **hidden
  corner**, the dead end furthest off the way to the exit (and not near the start). **Chests** (2 in Easy, 3 in
  Medium and Hard) are in other dead ends, spread out, with at least one in the tunnels when a level has them; in a
  small maze a chest may stand against a corridor wall instead, always leaving room to roll past. **Coin spots** (3, 4
  and 4) are along side ways, and in the Hard levels one more floats over each bridge.
- **Chests:** wooden with gold bands and a glowing lock, a soft golden glow on the floor around them. Roll into one
  and the lid swings open with a chime. They're solid (you bump into them) and stay open in later runs.
- **Gems:** one per level, each different — Ruby, Topaz, Emerald, Sapphire, Amethyst · Moonstone, Garnet,
  Aquamarine, Citrine, Opal · Jade, Peridot, Tourmaline, Lapis, Diamond — spinning above a glow. Rolling into it
  plays a sparkle and puts it in the **gem collection** on the menu (15 slots; unfound ones show a "?" in the gem's
  colour). Once found it shows as a faint ghost in later runs.
- **Level cards** show chests found (🧰 1/3) and whether the gem is found (💎). The level-complete box adds the
  coins from the run and what was found. The map shows chests (gold, dim once open), coin spots and the gem where
  you've been.
- **Computer balls:** ~~landing on one pays (with "Boing! +2 coins from Echo.")~~ ❌ removed (owner, December 2026: "Remove the coins that you can earn from the AI balls. Just bounces on top of them is fine"): landing on one only bounces you. They never head for a chest's cell.
  Up on a ramp or a bridge a computer ball takes most of a bump itself, so it can't knock you off.
- Preview: `docs/concepts/gridlock-treasure.png` (a gem in its corner, a chest, a coin spot, the gem collection).

### Build section 7 details 💡 (as built, December 2026)
- **"Your ball" screen**, opened from a card on the menu (it shows your ball and what it's wearing). A 3D preview
  spins slowly; drag it to turn it any way. Four tabs: **Colours · Patterns · Decorations · Finish**.
- **Colours are free:** 19 swatches (brown included) plus **Any colour** (the device's colour picker), for the
  **ball colour** and a **second colour** that patterns and decorations use.
- **Shop prices** (coins from the shared Nexellant wallet; everything bought is kept):
  | Kind | Items (price) |
  |---|---|
  | Patterns | Plain (free) · Belt 20 · Stripes 30 · Two-tone 30 · Polka dots 35 · Beach ball 40 · Checks 45 · Zigzag 50 · Stars 60 · Swirl 70 · Marble 90 · Galaxy 120 |
  | Decorations | None (free) · Star 25 · Heart 25 · Lightning 30 · Flower 35 · Paw print 35 · Number 8 40 · Crown 50 |
  | Finish | Glossy (free) · Pearl 60 · Metallic 80 · Glitter 100 |
  Everything adds up to about 1,080 coins, roughly what finishing all 15 levels with their chests and gems pays, so
  players can buy a few things early and most of it by the end without grinding.
- **Try before you buy:** tapping an item you don't own puts it on the preview, with "Buy and wear" (greyed out, with
  how many more coins you need, if the wallet is short) and "Take it off". Leaving the screen takes off anything not
  bought. Each item's tile shows your own ball wearing it.
- **Decorations** are painted on two sides of the ball, with a rim in the ball's colour so they stand out even on a
  pattern in the same colour. Finishes keep the ball a **smooth, glossy sphere** (Pearl adds a soft rainbow sheen,
  Metallic reflects, Glitter sparkles). There's no antenna for sale, so human balls never look like computer balls.
- **Where your ball shows:** the menu card, the mini-map and big map (your ball in the middle, with a pointer for
  the way you face), and the level-complete card. You still never see it while playing; other players will see it in
  the maze (section 8, which uses the same ball builder).
- **Same colour in one match:** a helper already picks a slightly lighter or darker shade when a later player's
  colour is too close to an earlier one; section 8 uses it, for that match only.
- Saved on the device as `gridlock-ball` (colours, what you wear, what you own).
- Preview: `docs/concepts/gridlock-ball-looks.png` (the Your ball screen and ten example looks).

### Build section 8 details 💡 (as built, December 2026)
- **Service:** Supabase Realtime (Broadcast + Presence only: no tables, nothing stored), through the site's shared
  `games/realtime-config.js`, as NONOTUNE's rooms use. The nickname is the site's own (`nexellant-name`). Without a
  connection the lobby says it can't reach the service and the rest of GRIDLOCK works as before.
  For testing on one computer, `?net=local` links tabs of one browser instead.
- **Getting in:** menu → **Multiplayer** → three mode cards → that mode's lobby. Pick a nickname (with a safety tip),
  then **▶ Play** (a public lobby; when a copy is full or already playing you go to "Public lobby 2, 3…") or
  **👥 Play with Friends** (create a room with a 4-letter code, or type one in). A room keeps the host's mode, so
  friends can join from any mode's lobby.
- **Lobby:** each player's ball, name and Ready state, a Mute button for everyone else, and chat. In a room the
  **host** (whoever made it) picks the maze from all 15 levels or an Endless level and presses **Start** once everyone is Ready. A public
  lobby starts by itself when everyone is Ready, or **20 seconds** after enough players are Ready (then without the
  others), on a random maze. A 3-2-1 countdown starts every match. Late arrivals wait for the next match.
- **In the maze:** you see the other players' balls (their own looks; a too-similar colour gets another shade for the
  match), bump gently (pushes move a little at a time, so nobody goes through a wall), bounce when you land on
  someone (no coins), and see switches flipped by anyone. Pause and the big map **don't** stop the match.
  Everyone starts side by side in the start cell. A bar at the bottom shows who has reached the gate.
- **Modes:** **Together** ends when everyone has reached the gate (each gets a ✓ and can keep rolling), or when the
  host ends it from the pause menu. **Race:** the first to the gate wins, the others get 30 seconds for places, then
  results. **Team Challenge:** the gate is **sealed** (dimmed) until the team has pressed all the **gold gate
  switches** (2–4, one per player, spread far apart in the maze, chosen the same for everyone), then every player has to
  reach it. Each mode ends with a results card (places and times) and **Back to the lobby**.
- **Settled questions 💡:**
  - *Players beyond the small map:* a smaller dot pinned to the edge of the small map in their direction; the big
    map shows everyone with their name.
  - *Explored areas:* **shared** in Together and Team Challenge (what anyone has seen shows on everyone's map);
    your own in Race.
  - *Mazes:* the 15 single-player levels, or any Endless level from 1 to 999 (see §36); you don't need to have unlocked them.
  - *Computer balls:* in **Together** only, the level's usual ones, moved by the host's game and copied to everyone;
    none in Race (fair) or Team Challenge (the team's own job).
  - *Coins:* coin spots, chests and gems work as in single-player (computer balls only bounce you, no coins) (your own save). A match pays
    Together **10** for reaching the gate, Race **30 / 20 / 10** by place, Team Challenge **25** each when complete,
    for up to **10 matches a day** (`gridlock-mp`). No first-finish level coins and no unlocking in multiplayer.
- **Chat (as in Sunday Driver):** typed messages up to 140 characters, quick phrases (Hi!, Follow me, This way!,
  Found a switch!, Wait for me, Thanks!, Good game!), a word filter, a 1.5-second gap between messages, Mute per
  player, Chat on/off. In the maze press **T** / Enter or 💬; the last few lines fade at the bottom left. Events show
  with the player's colour dot ("Ben pressed a gate switch!", "Ana reached the gate! ✓").
- Preview: `docs/concepts/gridlock-multiplayer.png` (a room lobby, another player's ball and chat, race results,
  the big map with names).
- Not tested against the live Supabase service from the build machine (no network access there); tested with two
  and three players through `?net=local`.

### Build section 2 details 💡 (as built)
- **Small map:** round, top-right under the clock (140 px; 116 px on phones), showing about 15 m around you.
  It turns with you — ▲ in the middle is the way you're facing — and a red **N** on the rim points north.
- **Expanded map:** **M** or tapping the small map. It shows everything you've explored, still turning with you,
  and **pauses the clock** (single-player). Close with M, Esc, the button or tapping outside.
- **What counts as explored:** what your ball has **seen** — straight lines of sight from the ball, several times a
  second, stopping at walls — plus the cells right around you. Explored areas stay for the rest of that run.
- **The exit gate** appears on the map (a gold ring) only once you've seen it.
- On narrow screens the first-level hint moves below the small map so they never overlap.
- Preview: `docs/concepts/gridlock-map.png`.

### Worlds — outside with the sky, a few rooms ✅ (December 2026)
- ✅ **Most levels are outside:** open sky and scenery all around, so looking up or over the walls shows the world.
- ✅ **A random few are rooms** (indoors with a ceiling), not on a fixed pattern (owner: "Randomly few").
  💡 3 of the 15: Easy 4 (hall), Medium 2 (gallery) and Hard 5 (library).
- ✅ **The sky depends on the world you're in**, not on the site theme (owner).
- ✅ **The scenery is different in every level** (owner) — visual only; gameplay never changes.
- 💡 **What the site theme still changes:** only the maze itself — its walls and floor stay Classic (Neon in dark,
  Terracotta in light), standing on a platform in the world. The sky, light and scenery come from the world.
- 💡 **The 5 Easy worlds:**
  | Level | World | Sky and scenery |
  |---|---|---|
  | 1. First Roll | Meadow | Morning blue sky, sun, clouds; green hills and round trees |
  | 2. Twin Halls | Beach | Bright sky; sand, sea to the horizon, palm trees |
  | 3. The Courtyard | Desert | Sunset sky in orange and pink; dunes, flat-topped rocks, cactuses |
  | 4. Mirror Hall (was Mirror Steps) | 🏠 Room | A big hall: ceiling with lamp panels, tall walls with windows of light |
  | 5. Blue Gardens | Night garden | Starry sky with a moon; dark hills, blue glowing flowers and lanterns |
  💡 Medium and Hard worlds (built later): snowy mountains, gallery, pine forest, lake at dusk, autumn hills · sky
  islands, blossom garden, city at night, northern lights, library.
- 💡 **Built (December 2026)** for the 5 Easy levels: a painted sky dome with a sun (or a moon and stars at night),
  drifting clouds, ground to the horizon (an island in the sea for the beach), and low-poly scenery: hills and round
  trees with flowers · palm trees, rocks and far islands · dunes, flat-topped red rocks and cactuses · dark hills,
  trees, glowing blue flowers and lanterns. Scenery is tall enough to show over the maze walls. The room has tall
  walls with bright arched windows and a ceiling of lamp panels. Each level card shows its world (🌳 🏖️ 🌵 🏠 🌙).
- 💡 Preview: `docs/concepts/gridlock-worlds.png`.
- 💡 **Finishing a level** lifts the camera above the maze, slowly circling it, so the whole world shows behind the
  "complete" box (in the room it stays under the ceiling).


### New coin, gem shapes and sound (December 2026)
- ✅ **Coins and gems look like the owner's reward designs** (owner: "the image on top is how i want the coins and gems to be").
  - **Coin:** the gold "Classic Luxe" design, the standard coin in the image: a glossy gold **octagon** with a raised, bevelled rim around a slightly lower face. Every facet catches the light, and a diagonal streak of light crosses each face. **No star** ✅. **Coins stand still** ✅ (no spinning, no bobbing). They face along the corridor so you see them face-on, with a soft gold glow under them. 💡 Easy to switch to the blue "Crystal Core" if that was the one meant.
  - **Gems:** the five shapes from the image: brilliant cut (Sapphire, Garnet, Diamond), teardrop (Amethyst, Moonstone, Opal), emerald cut (Emerald, Aquamarine, Jade), ruby diamond (Ruby, Peridot, Lapis) and a crystal cluster (Topaz, Citrine, Tourmaline). Gem names and colours are unchanged. They are glossy and faceted, with a twinkle beside them. The gem collection on the menu shows each gem's own shape.
  - ✅ **Glowing and shining like the image** (owner: "Make it glowing and shining like the image i gave you"): coins are brighter gold, with a glowing halo around the edge, a brighter light streak and a twinkle that flashes now and then. Coins still don't move. Gems glow in their own colour, with a halo, three twinkles flashing in turn and a stronger glow on the floor.
  - ✅ **Exactly like the image** (owner: "Make it look excatly like the image (you can take the image and put it in gridlock"): the coin and the gems are now cut out of the owner's reference picture and shown as flat pictures that always face you (`games/gridlock/img/coin.webp`, `gem-<name>.webp`). This replaces the 3D coin, its halo and twinkles, and the 3D gems. Sapphire, Amethyst, Emerald, Ruby and Citrine (the golden gem) are the picture as it is. 💡 The other ten gems are the same pictures in their own colours, so every level still has a different gem. The gem collection on the menu shows the same pictures. Coins still don't move. The gem still floats up and down, and the collect animations, rewards and saves are unchanged.
  - 💡 **Chest like the picture**: the 3D chest (it has to open) is now purple and gold like the one in the picture, with gold trim, a pink jewel on the lock and a purple glow on the floor.
  - ✅ **All six coins** (owner: "All the coins are yellow. Where are the rest?"): every coin of the design sheet is in the game, cut out of the picture: Classic Luxe (gold), Crystal Core (blue), Neon Edge (purple), Aurora (cyan, with the ring), Ruby Shine (pink) and Silver Glow. 💡 They're mixed along the coin spots (each spot shows the next design), each with a floor glow in its own colour, and every one is worth the same, one coin, so rewards and the wallet don't change. Separate currencies (as the sheet's labels suggest: upgrades, unlocks, decorations…) would be a new feature: ❓ open, for the owner to decide.
  - ✅ **Endless levels** (owner: "make the levels endless"): a new menu section after Hard. After Hard 5 the levels never run out. 💡 Each endless level is made in the browser from its number (so Endless 7 is the same maze for everybody, every time): the same mirror-symmetric mazes as Easy and Medium (a JavaScript copy of `sym_maze` and the obstacle placing in `tools/gridlock/levels.py`), with hurdles, low blocks and bounce pads, growing from 9×9 to 15×13 cells. Each one has a world (they take turns), a name, chests, a gem, coin spots and 1–3 computer balls. Rewards are like Medium: 25 coins for the level, 8 per chest. Finishing one opens the next, and the menu shows the newest six. Endless levels are single-player (multiplayer keeps to the 15 levels), and their gems give coins but aren't added to the 15-gem collection.
  - Rewards, collecting, chests, the wallet and saved progress are unchanged ✅.
- ✅ **GRIDLOCK's own sound** (owner: a distinct, polished sound for every event, nothing startling or piling up).
  - 💡 Glassy bells tuned to **D major**, with soft wood and air sounds, all through one gentle room and a limiter.
    The same sound never stacks on itself.
  - Coin: two quick bell notes. Gem: a rising four-bell shimmer. Chest: a wooden creak, a warm chord and a sprinkle of bells.
    Gate switch: a click and an unlock chime, plus a whoosh when it opens a gate or the last gate switch. Level complete: a short four-chord cadence.
    A computer ball reaching the gate: two distant bells. Jump, jump pad, landing, bumps, bouncing on a ball and moving bridges each have their own sound.
    The match countdown has ticks and a "go" chime. Menu buttons give a soft click. Wearing or buying a ball look has its own sound.
    Warnings (sealed gate, lost connection) use a gentle two-note "uh-oh".
  - The existing Sound on/off setting works as before. GRIDLOCK has no music, so there is no separate music control.

---


## 6. VYRO — Arcade

A **separate game** inspired by ball-slope gameplay — **not part of GRIDLOCK**. It gives fast rolling,
slopes and big jumps their own home, so GRIDLOCK stays a pure maze.

- ✅ **Name: VYRO** — short, distinctive and futuristic. (No existing game uses exactly this name; similar:
  *Wander Vyrosa*, *VectorSoldier V.RO*, *Vyrox*.)
- ✅ A fast-paced rolling-ball game: navigate slopes, avoid obstacles, survive as long as possible.
- ❓ Category — placed in **Arcade** by default.
- ✅ **Two main modes:** **Endless** — survive as long as possible · **Levels** — specially designed slope
  courses with finish lines. 💡 Build Endless first.
- ✅ **Camera: third-person chase camera** behind the ball, so players see the slope ahead.
- ✅ **Feature rule:** no features just to make the game bigger — **every special feature must make VYRO
  more fun or more distinctive**.
- ✅ **Reactive ball surface:** glows slightly when gaining speed, a soft ripple on landing, a short light
  trail at high speed — still a smooth glossy sphere, no face. 💡 Glow and trail in the ball's own colour.
- ✅ **No clichés:** **no classic striped ball** and **no dark neon track** — the look most ball-slope games use.
  (This also keeps VYRO clearly different from GRIDLOCK's Neon environment.)
- ✅ **Guiding rule: VYRO must feel more special than other ball-slope games** — its own identity, not a
  copy of *Slope* or similar games.
- 💡 Camera ideas that add feel without adding mechanics: the camera leans into turns, tilts with the slope,
  and the view widens slightly with speed.
- ✅ **Visual identity:**
  - **Ball:** a smooth, glossy, beautifully shaded sphere with **original material finishes**; recognisable as
    VYRO's ball even outside the game. No stripes.
  - **World:** artistic, flowing tracks with interesting shapes and colours.
  - **Lighting:** soft reflections and atmospheric light — **not excessive neon**.
  - **Effects:** reactive glow, landing ripples, speed trails.
- ❓ Track style: **sculptural** (curved slopes, floating platforms, sweeping turns, surprising shapes —
  ChatGPT's recommendation) or realistic racing tracks?
  💡 Whatever the shapes, the track ahead must always be readable at speed, so crashes feel fair.
- ✅ **Different worlds:** VYRO has several worlds, each with its own look and its own hazard.
  - **Beach World:** waves move dynamically; **your movement disturbs the water and creates waves**;
    **hitting a dangerous wave pushes your ball off course — or off the track**; players must time their
    movements carefully. 💡 Waves rise with a visible build-up so they can be read and dodged.
    **Your waves spread outward from where the ball touches the water** (so they can come back at you from
    the sides or ahead — waves trailing behind a forward-rolling ball could never be dangerous).
    💡 Sharper steering and higher speed make bigger waves.
    Waves travel across the water surface and must **look natural — never like a sudden explosion**.
    **All waves are dangerous** — there are no harmless ripples.
    **A wave's push matches its size:** even small waves push the ball slightly; bigger waves push much harder
    and can throw it off the track. The water is always something players must respect.
    **Falling into the water depends on the mode:**
    - **Levels:** the ball **respawns at the last checkpoint** — no restarting the whole level for one splash.
    - **Endless:** there are no checkpoints — **falling ends the run** and the score is final.
    **Surf tool (✅ owner's idea):** a special tool lets the ball **surf on the waves**. While it is active the
    roles flip: the **water becomes your sloping board**, and the **real track becomes the thing you avoid**.
    ✅ **Limited use — players must find and collect it on the track** (not available all the time, so the
    waves stay dangerous). ❓ How long it lasts.
    ❓ What happens if you touch the real track while surfing.
    ❓ What happens when it runs out while you are over the water.
    💡 Claude: a glowing pickup on the track; lasts about 10 seconds with a visible countdown; touching the
    track while surfing counts like a fall (checkpoint in Levels, run over in Endless); when it runs out, a
    final wave lifts the ball back onto the track, so the tool can never drop you into the sea by itself.
    **Water slides (✅):** Beach World uses **slippery water slides instead of tunnels**.
    ✅ **Full player control on slides:** the player controls **direction and speed**, takes sharp turns and
    must avoid falling off. Slides are **slippery**, so steering takes skill (less grip, the ball drifts).
    ✅ **Multiple exits on some slides** — players choose their route. Only where the routes **really
    differ**: e.g. **safe-and-slow vs. risky-and-fast**, or one exit leading to the **surf tool**. The split
    must be **visible early** so players can choose at speed, not guess. Other slides keep one exit.
  - **Mountain World:** high slopes, winding paths and dramatic drops.
  - **Sky World:** floating platforms, cloud paths and open skies.
  - These are the **first** worlds, not the complete collection.
  - ❓ Does every world get its own special mechanic like Beach World's surfing? (ChatGPT: yes.)
    💡 Claude: yes, as one pattern — **each world's hazard comes with a collectible tool that turns that
    hazard into a help** (waves → surf tool). Finish Beach World completely before designing the next one.
- ❓ **Basic controls:** water slides already give **full control of direction and speed** — does the rest of
  the track work the same way? 💡 Claude: yes, the same controls everywhere (slides just have less grip),
  so players never learn new controls mid-level. GRIDLOCK keeps its occasional jumps and pads.

### Endless mode — Beach World (built December 2026 💡 details) — `games/vyro/index.html`
Endless was built first, as the notes suggest. Everything ✅ above is in; the details below are Claude's choices and can be changed.
- **Controls** (was ❓):
  - The same controls everywhere: ◀ ▶ steer and ▲ ▼ faster / slower; keys A/D or ←/→ and W/S or ↑/↓.
  - Slides just have less grip, so the ball drifts.
  - On phones, steering is bottom-left and speed bottom-right. Page zoom is blocked while playing.
- **Track style** (was ❓): sculptural and readable.
  - A sand causeway rises from the sea and winds and rolls over gentle hills, with coral-coloured edges so it reads at speed.
  - Never dark neon: a warm daytime beach with a soft sun and a turquoise sea.
- **Track parts:**
  - **Sand hills.**
  - **Low causeways**, just above the water, where the waves wash over.
  - **Water slides:** turquoise, slippery, and your own waves come from here.
  - **Ramps:** striped, they boost you to a safe jumping speed, then a **gap over the sea**.
- **Waves:**
  - Rogue waves rise out of the sea beside low causeways and slides with a visible mound before they spread in a ring.
  - Each wave pushes in proportion to its size; small waves nudge, big ones can throw you off.
  - On slides your own waves spread outward from where you touch the water at almost your speed. Braking or winding curves let them catch you.
  - Sharper steering and more speed make bigger waves.
- **Falling in the sea ends the run** (Endless rule ✅).
  - Rocks don't end the run: they bump you sideways and halve your speed.
- **Surf tool:** a glowing board on low causeways or slides, about every 500 m or more. The 💡 rules from above were used:
  - It lasts 10 s, with a timer bar.
  - Wave slopes speed you up or slow you down like a board.
  - Touching the track while surfing ends the run.
  - When it runs out, a final wave carries you back onto the track.
- **Ball:**
  - A glossy sphere, no stripes, with 4 finishes: **Pearl** (free), **Sea Glass** 60, **Coral** 120 and **Sunset** 200 coins.
  - It glows while gaining speed, ripples on landing, and leaves a soft trail in its own colour above about 85 km/h.
- **Camera:** chase camera that leans into turns, tilts with the slope and widens with speed (💡 ideas above).
- **Score and difficulty:**
  - Score = metres + 25 per shell + surfing bonus (double on wave crests).
  - Coins = score ÷ 150 at the end of a run. Best score is saved.
  - Difficulty grows with distance: faster cruising speed, narrower track, bigger and more frequent waves, slipperier slides.
- Nexellant's own ads on the start card, and now and then after a run.

### Levels mode and split routes — Beach World (built December 2026 💡) — `games/vyro/index.html`
The owner said "continue with your own design", so these details are Claude's choices and can be changed.
- **8 hand-planned levels** (💡): First Roll, Low Tide, Slide Away, Big Air, Catch a Board, Two Ways, Rising Sea and The Long Tide.
  - Each level is a fixed plan of track parts, laid out from its own seed, so a level is the same every time you play it.
  - Lengths run from about 350 m to 1,150 m. Each level unlocks when the one before is finished.
- **Checkpoints** (✅ idea): a teal arch at least every 170 m.
  - Falling in the sea puts you back at the last checkpoint and the clock keeps running.
  - A coral **FINISH** arch ends the level.
- **Stars** (💡):
  - ★★★ for finishing fast with no falls; ★★ for a decent time; ★ for finishing.
  - Coins: 15 for the first finish and 5 for each new star.
  - The finish card shows the time, falls, your best and buttons for Next level, Retry and Levels.
- **Split routes** (the ✅ "multi-exit slides" idea, 💡 form): the track forks like a Y into two routes that join again later.
  - A **fast, risky** route: a narrow water slide that winds, with a speed boost and shells.
  - A **safe, slow** route: a wide sand path, a little slower.
  - Signs above each side ("⚡ FAST · RISKY" / "SAFE · SLOW") show which is which before the fork.
  - Splits appear in Levels from level 6 and now and then in Endless too.
- **Fairness tweaks**: jumps start with a short straight run-up so you never take off sliding sideways; slides grip a little more at high speed.
- Test results: an automated test driver finished all 8 levels with and without holding boost, without falling.
- ❓ **Next:** Mountain and Sky Worlds.

---

## 7. NONOTUNE and 8. JAMBOX — moved to Nexellant Music
These two music games, and every note about them, now live in their own website, **Nexellant Music**
(repository `sumayya123F/nexellant-music`, its own `docs/DESIGN.md`). See section 21.

## 9. Other games

- **Boat Simulation** (Simulation) — ✅ it is the owner's own boat game, repository **sumayya123F/boat-simulation**
  (owner: "This is the boat simulation I was talking about"). Its design notes are `boat.md` in that repository.
  💡 Copied into `games/boat-simulation/` (from its commit 5707c0a), plus a "← Nexellant" link on the start card.
  ✅ Since December 2026 Nexellant's copy is fixed and improved here, and the boat repository is left as it was
  (see section 38). It now has touch controls, so it plays on phones too.
- **PetalPop** (Puzzle) — see section 13. **Sonic Quest** (Music), **Checkers** (Strategy),
  **The Library** (Escape Room) — ❓ design to come.
- **Solitaire, Spider, Pyramid, Tic Tac Toe, Chess, Ping Pong** — standard games; ❓ any special rules or twists?
- **The Kingdom of Shadows, Battle Tower** — ❓ design to come. (JAMBOX: see section 8.)

## 10. Accounts, friends, calls and offline

**Owner's points ✅** (December 2026):
- "The website doesn't have the sign in option and the follow and invite friends."
- "Make this web fully offline." Then, asked what that means: **"Works online and offline too."**
- Sign-in, asked which kind: **"Both. Plus ai voice from elevenlabs for calls in games."** (Both = a profile with
  a friend code, and email and password accounts.)
- Calls, asked voice or video: **"Both options."**
- Rooms, chairman and meeting rooms: ✅ built from the owner's requirements (see section 1, Meeting Rooms); earlier note:
  arrives ("You do't know? Maybe i didn't send you that from chatgpt yet").
- "Immediately open pr and merge once you're finished."

### Offline (💡)
- The site installs like an app (**Add to home screen** / **Install**) and keeps every page, game and picture on
  the device, so all games and JAMBOX work with no internet. Anything that needs other people (bands,
  multiplayer, friends, calls) says "You're offline" and comes back when the internet does.
- Updates: a new version downloads in the background and is used the next time the site opens.
- The Supabase library is kept in the site (`vendor/supabase.js`) instead of loaded from a CDN.
- **As built (💡):** `sw.js` keeps the whole site (24 files) on the first visit and answers from the device first,
  so pages open instantly and offline. A note at the bottom says "📴 You're offline. Your games still work" and
  "📶 Back online". The app icon is a glowing **N**. Boat Simulation's two CDN files are kept when they first load
  online (that copy of the game is left unchanged). `vercel.json` stops Vercel deploying the `claude/*` work
  branches: their many pushes had used up the day's deployments ("Deployment rate limited") so `main` couldn't
  deploy.

- ✅ Owner, after VYRO went live: "Vyro is still not playable. Only mind vault."
  - Cause: the offline copy served pages from the device first. A new version only took over on a later visit, so the old home page (VYRO "Coming Soon") kept showing.
  - 💡 Fixed: when online, every page and file now comes fresh from the network and refreshes the copy. The copy is only used offline, or when the network takes more than 4 s (pages) or 8 s (files).
  - Devices still on the old offline copy switch to this one on their next visit.
  - VYRO also shows a message on its start card if it can't start (no 3D graphics, or a file failed to load) instead of doing nothing.

### Sign-in and profile (💡)
- **👤 Sign in** in the site header. (As built: in games it is reached from the room bar instead, so it never covers game controls.) Two ways:
  - **Quick profile**: a name, a picture (your JAMBOX character, or 👤) and a **friend code** like `NX-7Q4K-M2`.
    No password; it lives on this device. **Move to another device** gives a sign-in code to paste there.
  - **Email and password** account (Supabase Auth): the same profile, kept on the account, so it follows you to
    every device. Coins stay per device. The owner turns on email sign-in in Supabase (steps in the README).
- Signing out keeps your games and songs on the device.

### Follow and invite friends (💡)
- **Friends** page: follow someone by their friend code; see who is online and which game they're in.
  Unfollow any time. Up to 50 follows.
- **Invite**: in a game room (JAMBOX band, NONOTUNE room, GRIDLOCK multiplayer) **Invite friends** sends an
  invite to friends who are online; they see **"Ana invites you to JAMBOX — Join"** on any Nexellant page.
  You can also copy an invite link.
- Only people who know your friend code can see when you're online.

### Calls in games (💡)
- In a game room, **📞 Call** joins a call with everyone in the room: **voice** or **video** (camera optional,
  switch any time), mute, camera on/off, leave. Up to 8 people, directly between players. Calls need the
  internet and may not connect on some school or work networks.

### AI voice in calls (💡)
- In a call, **🗣️ AI voice**: type a line and pick a voice; an ElevenLabs voice says it to everyone in the call.
- The ElevenLabs key must never be in the website. It is kept on Vercel (an environment variable the owner adds)
  and a small Vercel function (`api/voice.js`) speaks to ElevenLabs. Without the key the button says AI voice
  isn't set up yet. Needs the internet.

### Build plan (💡)

  | Section | What | Status |
  |---|---|---|
  | **1. Offline** | Installable app, everything kept on the device, Supabase library in the site | ✅ built |
  | **2. Singer voice** | Female and male, a more human AI singer voice | ✅ built |
  | **3. AI singer** | The "add a singer?" offer, AI lyrics and melody that fit the music | ✅ built |
  | **4. Song videos** | Stage, MV, Lyrics and Visualizer videos | ✅ built |
  | **5. Sign-in** | Quick profile with friend code, email accounts, move to another device | ✅ built |
  | **6. Friends** | Follow, online friends, invites into game rooms | ✅ built |
  | **7. Calls** | Voice and video calls in game rooms | ✅ built |
  | **8. AI voice** | ElevenLabs voice lines in calls through a Vercel function | ✅ built |
  | Rooms, chairman, meeting rooms | Built (section 1, Meeting Rooms) | ✅ |

### As built: sign-in, friends, calls and AI voice (💡)
- **Where:** the **👤** button in the site header opens Profile and friends (a green number shows how many friends
  are online). In a game, the **room bar** (**📨 Invite · 📞 Call**) appears only while you're in a room with a
  code: a JAMBOX band (in the band bar), a NONOTUNE room (bottom corner; small, in the puzzle's top row while
  playing) and a GRIDLOCK private room (bottom corner; small, under 💬 during a match). Public GRIDLOCK lobbies
  don't get it: those are strangers. On phones the bar shows icons only.
- **Quick profile:** a name (rude names are refused), a friend code like `NX-7Q4K-M2` and your JAMBOX character
  as your picture. **Move to another device** gives an `NXP-…` sign-in code; paste it under **Sign-in code**.
- **Email account:** Supabase Auth with email and password (create, sign in, forgot password, the email links come
  back to the site). The profile (code, name, who you follow) is kept in the account's user data, so there are
  still **no database tables**. Signing out of an email account keeps the profile on the account; signing out of a
  quick profile removes it from the device (the panel asks first and suggests copying the sign-in code).
- **Friends:** follow by code (up to 50), see **Online / Playing JAMBOX · room LRKC / Offline**, **Join** their
  room, **Invite** them to yours, unfollow with ✕. Being online works through a Realtime channel named after your
  code, so only people who know your code can see you. Typing in the panel isn't lost when a friend's status
  changes.
- **Invites:** a card **"Ben invites you to play JAMBOX · room LRKC — Join · Follow back · Not now"** on any
  Nexellant page, at most one every 15 seconds from the same person; links only ever lead to Nexellant pages.
  Invite links (`#band=CODE`, `#room=CODE`) open the game and join the room (or ask for a nickname first).
- **Calls:** voice or video, mute, camera on/off at any time, minimise (▾; the call keeps going), leave. Up to 6
  people, browser to browser (WebRTC), signalled over the room's Realtime channel. Leaving the room ends the call.
  No TURN server: most home networks connect, some school or work networks won't.
- **AI voice:** in a call, **🗣️ AI voice** → type a line (up to 200 letters) → pick a voice → **Say it**: everyone
  in the call hears it (it goes into your call audio, so it works even with no microphone or while muted).
  Voices: Rachel (calm), Domi (bold), Adam (deep), Josh (young); the owner can change the list with
  `ELEVENLABS_VOICES`. `api/voice.js` keeps the key on Vercel, only answers Nexellant pages, allows 12 lines a
  minute per person, swaps rude words for "beep", and uses ElevenLabs' fast Flash v2.5 model.
- **Tested here:** two and three people in one browser and in separate browsers (with a stand-in for Supabase):
  profiles, follow, online status, invites, joining from an invite, moving a profile, email sign-up / sign-in /
  wrong password / reset-password and confirm-email returns, voice and video calls with fake camera and
  microphone (connected both ways, video arrives, mute, camera on, quick leave and rejoin), and the AI voice
  heard by the other person (silent while muted, clear sound while the AI line plays). **Not tested here:** the
  real Supabase service and real ElevenLabs (this workspace can't reach them), and calls across real networks.


## 11. Round 4: one singer voice, invites that ask, Nexellant's own ads

**Owner's points ✅** (December 2026):
- "The female and male voices goes random not precise." Asked what that sounds like: **"The male and female
  voices change and not always the same voice."**
- "The permission": **"There is a q that asks cause there is someone who wants to invite you and you accept or not."**
- "The website's ads (remember that the ads are only about nexellant's web)." Asked where: **all** of them —
  a home banner, a card between rounds, a small strip in game menus, and a bonus-coins promo.

### Singer voice (built, 💡 details)
- The cause: every new song started as ♀ Female whatever you had chosen, so the singer kept switching. Now
  **♀ Female / ♂ Male is one choice for all your songs** (remembered on the device, and used by the ✨ AI singer
  too). A band still sings with its vocals player's voice.
- Each note now has the same vibrato speed and a steady, tiny drift instead of a random one, so it sounds like
  one singer from note to note.

### Invites ask first (built, 💡 details)
- An invite is a question in the middle of the screen: **"Ben invites you to play JAMBOX — Do you want to join?
  ✅ Accept · Decline"**, with **Follow them back** when you don't follow them yet. It ends after 60 seconds;
  Escape means Decline. Several invites wait their turn.
- The inviter sees the answer on the Invite button (**Waiting… → Accepted ✓ / Declined / No answer / Invites
  off**) and in a note ("✅ Ana accepted your invite — they're on the way!"). They can try again later.
- New setting in 👤 → **Who can invite me**: anyone with my friend code (default) · only people I follow ·
  nobody. When you've turned invites off, the inviter is told "isn't taking invites right now".

### Nexellant's own ads (built, 💡 details)
- **Only Nexellant**: JAMBOX, NONOTUNE, GRIDLOCK, UNO, Boat Simulation, *Play with friends* (get your friend
  code; hidden once you have a profile), *Install — works offline* (hidden once installed) and *Coming soon*.
  A game never advertises itself. No other companies, no tracking, nothing sent anywhere (a small tally of seen /
  tapped stays on the device), and they work offline. Each is labelled **NEXELLANT AD**.
- **Home banner**: under the hero, changes every 7 seconds (pauses while you point at it), with dots.
- **Menu strip**: a small ad in the menus of JAMBOX (home), NONOTUNE (home), GRIDLOCK (levels) and UNO (setup).
  Never during play.
- **Between rounds**: a full-screen card with **Skip in 3s → Skip ✕**, after a GRIDLOCK level, a NONOTUNE
  tune (never in rooms with friends), a UNO game, or leaving a JAMBOX song. At most every third round, at least
  3 minutes apart, and never in your first minute.
- **🎁 Bonus +10 🪙**: on the home page, NONOTUNE's home, the JAMBOX instrument shop and GRIDLOCK's ball shop.
  A 5-second Nexellant ad, then **Collect +10 🪙** (or **No thanks**). 3 a day. Coins go into the shared
  Nexellant wallet.
- Boat Simulation is left unchanged (its copy comes from the boat repository), so it has no ads.

### Real singing voice (round 4, built 💡)
- Owner ✅: "The voice is not a voice. It is a sound only." The built-in singer is made of synthesizer sounds in the
  browser, and that can't sound like a person.
- Now JAMBOX sings with a **real AI voice** (ElevenLabs): each lyric line is spoken once by a singer voice (♀ Rachel
  / ♂ Josh), with the time of every letter; the page cuts it into the song's syllables and tunes each one to its note
  (PSOLA, which keeps the voice's own sound), stretches it to the note's length and adds a singer's vibrato on long
  notes. Bars with notes but no words are sung on "la".
- A line is asked for once and kept on the device, so songs you've heard keep the real voice offline.
- The bar under the Vocals pads says **🎙️ Real AI voice · getting the voice ready… 1/3 lines / ready ✓**, or why it
  can't (not set up yet, offline), with **Use the built-in voice** to switch back. Without the ElevenLabs key on
  Vercel, or with no internet for a new line, the built-in voice sings.
- Videos wait until the voice is ready. Very high notes (above about F5) are sung an octave lower.
- Tested here with a stand-in speech voice (this workspace can't reach ElevenLabs): every syllable lands on its note.

## 12. GRIDLOCK on phones: no stuck zoom, jump on the left

- ✅ Owner: "Sometimes when I play a level, it immediately gets zoomed and I cannot pinch to unzoom."
  - Cause: a double tap could zoom the page, and inside a level every touch goes to the game, so pinching back out was impossible.
  - 💡 Fix:
    - The viewport now has `maximum-scale=1`, which also stops iOS zooming into text boxes; inputs are at least 16px.
    - Inside a level, page zoom gestures, double taps and two-finger page moves are blocked.
    - Starting a level, or any zoom detected while playing, snaps the page back to 1×.
- ✅ Owner: the ⤒ jump button belongs on the left side.
  - 💡 It sits beside ⟲ ⟳ on the bottom left. On very narrow phones (≤360px) it goes above them, and the chat log moves up out of its way.

## 13. PetalPop — Puzzle (playable, `games/petalpop/`)

✅ Owner: the full "PetalPop: Complete Game Design and Development Specification" (December 2026). An original
flower-matching puzzle with its own look: not Candy Crush, not Lily's Garden, no garden renovation, no story, no characters.
There was no earlier PetalPop code to keep (only the catalogue card), so this is the first build.

Files: `engine.js` (rules, no drawing), `levels.js` (30 levels), `endless.js` (the endless levels after them), `demos.js` (the demonstrations), `index.html` (everything you see and hear).
Tests: `node tools/petalpop-test.mjs` (rules, shapes, levels, every demo); `node tools/petalpop-calibrate.mjs` (plays every level with simulated players).

### Built as specified (✅)
- **Look:** glossy flowers with petals, a centre, a stem and leaf, and a small gold star underneath every piece. Six kinds that differ
  in shape as well as colour (pink six-petal, yellow many-petal, blue heart-petal, violet tulip, orange four-petal, mint bell). Soft pastel
  background, no faces or characters.
- ✅ Owner: **the two home screens** (the owner's pictures), drawn in the game so they fit any screen:
  - **Main menu:** pink sky with clouds and sparkles, a lilac windmill, lavender and big flowers in the corners; gear (and ?) top left, gold flower coin
    pill with + top right; the logo, a big pink ▶ PLAY with sparkle dashes, "— Continue playing —", then My Items, Workshop, Levels, Settings.
    The big pink corner flower blooms open once (about 2.6 s), the windmill turns slowly and a few petals drift (all still with Reduced Animations).
    PLAY continues at the next level not yet passed.
  - **Level map:** a garden with a pink castle, trees, a winding cobblestone path, flowers, rocks and a wooden fence; home button and small logo top left,
    coin pill and gear top right; a wooden sign with the garden's name; levels are glossy five-petal flower badges with their number, three stars
    (gold when earned) and a stem; the next level glows; locked levels are pale with a lock. Bottom left a tip ("Complete Level 4 to earn 3 stars!"),
    bottom right a pink My Items button. Landscape on computers, a tall winding path on phones. Font: Fredoka (open licence, bundled for offline play).
- ✅ Owner: **the PetalPop logo** (the owner's image: cream and pink lettering, a pink lotus, daisies and a vine). Used as the title on the home
  screen (it pops in once; still with Reduced Animations), on the site's PetalPop cards and game page, and a crop of its pink flower is the tab icon.
  💡 The faint outer glow was tinted light pink and its ragged edge faded so it sits cleanly on light and dark pages (`logo.webp`, `logo-sm.webp`, `icon.png`).
- **Swapping:** tap a flower (its neighbours are outlined), tap a neighbour: they swap. Tapping a non-neighbour selects it instead.
  Keyboard: arrow keys move, Enter or Space taps.
- **Invalid swap:** both flowers slide back, no move used, no points, board exactly as before, and a note says so. Tested.
- **Matches:** 3 clear; 4 make a special flower; 5 make a stronger one; L and T shapes make their own special. New flowers drop in.
- **Simultaneous patterns:** only the strongest counts: one special flower and one pattern bonus per moment (every matched flower still clears).
  Order: five in a line > L/T > four > three.
- **Five board shapes, each with its own neighbours and lines**, introduced one at a time (square at level 1, hexagon 5, diamond 9, circle 13, cross 16):
  - Square: 4 neighbours, rows and columns.
  - Hexagon: real hexagonal cells, 6 neighbours, matching along 3 lines (6 directions); flowers fall straight down.
  - Diamond: a lattice turned on its corner: diamond cells, 4 neighbours, lines run corner to corner; flowers fall straight down.
  - Circle: rings of cells around a golden centre: match around a ring (rings wrap all the way round) or along a spoke;
    flowers settle toward the centre and new ones come in from the outside.
  - Cross: only the plus shape exists; arms are 3 or 4 wide, so long lines only fit across the middle.
- **Pink Lotus:** rare; drawn as a layered pink lotus on a lily pad (not a recoloured flower). Lotus Bloom: pink ripples; clears every flower
  within two steps and collects water drops within three steps without clearing those flowers.
- **Water Lily:** white and blue on a blue-green pad. Collects every water drop on the whole board; clears nothing else. Different from the Lotus.
- **Water and soil:** on the board, collected automatically when a match or a special flower clears them, and they feed level goals and special flowers (below).
- **Twistvine:** holds a space; three buds show its progress; each match (or special flower effect) right next to it opens one bud; after three it unwinds
  and disappears. Matches elsewhere don't count. Flowers fall past it.
- **Stars and coins:** 1 star = level passed, 2 and 3 for higher scores; a star bar shows the targets. Coins in Nexellant's shared purse (`nexellant-coins`).
- **Levels:** 30, each new idea on its own; every level reached stays open to replay; progress saved (`petalpop-progress`).
- **Animations:** short (a swap 0.15 s, a clear 0.2 s, falls up to 0.35 s), no screen shake, no flashing.
- **Settings (saved, `petalpop-settings`):** Music on/off, Sound effects on/off (separate), Reduced Animations (starts on if the device asks for reduced motion).
  Reduced Animations: no petal particles, no flying drops, no drifting text, a still home flower, effects about half as long. The game plays the same.
- **Instructions:** How to play covers selecting, swapping, matching, special flowers, shapes, water, soil, Twistvine, stars and coins, each with ▶ demos.
  The first time a mechanic or shape appears, a short demonstration plays before the level (and the ? button replays it).

### Claude's choices where the specification left details open (💡 — please confirm or change)
- 💡 **Special flower effects:** four in a line → **Breeze Bloom** (clears its whole line, in the direction it was made);
  L/T → **Petal Burst** (clears everything within two steps); five → **Sun Blossom** (no colour; swap it with a flower to clear every flower of that colour).
  Specials caught in another special's effect go off too.
- 💡 **How the Pink Lotus appears:** when a flower carrying a water drop is cleared on a soil patch, a Lotus grows there. That keeps it rare and ties water and soil together.
  It is used by swapping it with any neighbour.
- 💡 **How the Water Lily appears:** collected drops fill a watering can (6 or 7 drops); a full can grows a Water Lily. Swap it to use it.
- 💡 **Water drops** ride on some flowers (a small blue drop) and move with them. **Soil** patches stay in their place under the flowers; clearing a flower on one plants it (it turns green with a sprout).
- 💡 **What counts as "nearby" for Twistvine:** a match that touches the Twistvine's space or one of its neighbours. Two separate matches next to it at once count as two.
  A special flower's effect reaching it counts as one; the Water Lily does not count.
- 💡 **Simultaneous matches:** "only the strongest counts" is read as one special flower per moment, even when two separate patterns form far apart.
- 💡 **Level goals:** reach the 1-star score; some levels also ask for water drops, soil or all Twistvines. A level with goals ends as soon as they are done,
  and each spare move adds 60 points. Score-only levels play all their moves.
- 💡 **Scores:** 20 per flower, pattern bonus 60 / 120 / 200 (four / L-T / five), drop 40, soil 60, Lotus 100, Twistvine 150; each chain step scores ×1.5, ×2 …
- 💡 **Coins:** the same as VYRO's levels: 15 the first time a level is passed, plus 5 for every new star (so up to 30 per level). Replaying for the same stars pays nothing.
- 💡 **Star scores and moves** were set by playing every level with simulated players: a random player passes most early levels; the late levels are harder.
- 💡 The game has no multiplayer; it can be picked in Meeting Rooms and My Rooms like Mind Vault. A Nexellant ad card may appear between levels (same rule as other games).

- 💡 **Map pages:** five levels per garden, six gardens: Blooming Garden (1–5), Dewdrop Meadow (6–10), Twistvine Hollow (11–15), Lotus Lake (16–20),
  Sunpetal Hills (21–25), Castle Gardens (26–30). Arrows, a swipe or the arrow keys change garden; each has its own sky colour.
- 💡 **Tapping a level** opens a small card first (board shape, moves, goals, best stars, anything new) with Play.
- 💡 **My Items** shows your seeds, your basket and what you have grown so far (see §34).
- ✅ **Workshop**: makes seeds from your basket or coins (see §34; was "coming soon").
- 💡 **The coin +** explains how coins are earned (no shop or purchase).

### Questions for the owner (❓)
- ✅ What should **My Items** and the **Workshop** be? Answered in §34 (seeds). ❓ Should the **coin +** open a shop?
- ❓ Are the garden names right, and is five levels per garden the intended size?
- ❓ Are the special flower effects and names above right, or were others agreed (for example a different power for the L/T flower)?
- ❓ Should the Pink Lotus come from something else (for example only from certain matches), and should the Water Lily come from the watering can?
- ❓ Simultaneous matches: one special per moment for the whole board, or one per separate group of flowers?
- ❓ Board transformations (expanding, splitting, rotating or connecting sections) were "can be explored": not built yet. Which one first, if any?
- ✅ More than 30 levels: levels never run out (§34).
- ✅ Owner pictures received and built: the logo, the main menu and the Blooming Garden level map. (No other pictures needed.)


## 14. Help Assistant with Claude (December 2026)

The owner's brief "Nexellant Help Assistant — AI Helper and Implementation Brief".

- ✅ A real AI assistant powered by Claude, for the whole website: navigation, games (rules, controls, mechanics),
  troubleshooting, settings, guests and profiles, saved progress, friends, Meeting Rooms, invites and calls.
- ✅ Screenshots: the player adds one (picture button, paste or drop) and asks; Claude reads it and doesn't ask them to
  describe it. Answers come as short steps, remember the whole conversation, and avoid "I don't know" dead ends.
- ✅ Accurate: never invents buttons, features, settings or mechanics; says it can't see live account data.
- ✅ The key stays on the server (`ANTHROPIC_API_KEY` in Vercel, used only by `api/help.js`). Errors are handled
  gracefully. Minimal, opens and closes easily, desktop and phone, dark and light, and never inside games.
- 💡 Where it lives: the Help page's assistant now uses Claude, and a round **?** button at the bottom-right of every
  other website page opens the same conversation in a small panel (✕ or Esc closes it). Hidden on the Help page and
  inside a room, where the chat box sits at the bottom.
- 💡 Knowledge that follows the site: `tools/build-help.mjs` opens the real website and every playable game in a
  browser and writes down what they show (menus, help and how-to-play screens), plus the hand-written
  `docs/help-guide.md`. `tools/build-sw.py` runs it, so every site update refreshes it.
- 💡 What Claude is told about the player is only what their own browser reports: the page open, theme, motion,
  guest or profile, online, installed, device size, favorites and coins counts. Nothing is stored.
- 💡 Fallback: no key, offline or an error → the previous built-in answers, with one short line saying why.
- 💡 Model: the newest Claude Opus by default (`HELP_FAMILY` / `HELP_MODEL` change it), with Claude's server-side
  refusal fallback turned on; 20 questions per person per 5 minutes; screenshots resized to 1568 px JPEG.
- ❓ Cost: Opus gives the best answers; `HELP_FAMILY=sonnet` or `haiku` costs less if traffic grows. Owner's choice.
- ❓ Should the ? button also appear inside games (for example in their pause menus)? Not built: the brief says not to
  interfere with games.

## 15. GRIDLOCK — complete brief (December 2026)

The owner's full GRIDLOCK brief (sections 1–12). Already built and kept: first-person view without your own ball,
small map plus big map that never shows unexplored parts, glossy faceless balls, patterns/finishes/decorations for
coins (looks only), computer balls with antennas and no name tags, WASD + arrows, touch buttons (no joystick),
bridges, tunnels, switches, moving bridges, endless levels, approved octagonal coin (no star, no spin), gems separate
from coins, dark neon and light terracotta themes, chat, pause and results screens.

- ✅ **Keys and locked gates** (brief: "harder stages may include an exit that requires finding a key"): Hard 2,
  Hard 5 and every third Endless level. The golden key (gold bow, cyan gem; it sways and bobs, never spins) sits
  in a far dead end; the gate stays dim and says it is locked until you pick the key up. Shown on the map once seen.
- ✅ **Custom colours**: any colour with the picker or by typing a hex code (#3af, 33aaff or #33aaff). Free.
- ✅ **Up to 8 players**: Together and Race up to 8 (Race was 6), Team Challenge stays at 4.
- ✅ **Separate Music and Sound switches**, on the menu (🎵 🔊) and in the pause menu, saved.
- 💡 **Music**: original calm, slow chords with a soft pentatonic bell melody; each level picks its own tempo
  (76–85 bpm) from its id. Stops in the pause menu, the menu and on completion.
- 💡 **Rolling sound**: a soft rumble that follows your speed (part of sound effects).
- ✅ **How to Play** overlay from the menu and the pause menu: goal, keyboard, touch, map, keys, bridges, coins,
  chests, gems, computer balls, multiplayer, sound.
- Tested in the real game (Playwright, Chromium): movement and turning, walls without getting stuck, map filling and
  big map, coin spot, chest, gem, computer balls on Level 2, completing a level, wallet and progress kept after reload
  (other saved data untouched), touch ▲ button on a phone, two players on the local test network (race start, position
  sync, finish seen by the other), keys (21 checks), sound switches (8 checks), How to Play and hex (11 checks).

---

## 16. VYRO — complete brief (December 2026)

The owner's full VYRO brief (sections 1–11). It is a separate, original ball-slope game: no copy of another game's
tracks, characters or look.

**✅ Built from the brief**
- **Controls**: a smooth floating touch joystick (it appears where your thumb lands, steers left/right, up is faster
  and down is slower, and it recentres when you let go), plus WASD and the arrow keys. The old buttons are still in
  Settings → Touch controls.
- **Physics**: momentum on slopes, rolling that matches the speed, soft bumps off rocks, and jumps with a straight run-up.
- **Three worlds**, chosen on the home screen:
  - 🏖 **Beach**: rolling waves; a limited surf tool lets you ride them for a short time; slippery water slides; split
    routes.
  - 🏔 **Mountain**: avalanches that cover one side of the path. Cracks always appear on that side about 28 m first,
    and the ice rumbles. Blue snow-glide lanes are faster and slippery, and they leave a groove trail behind the ball.
  - ☁ **Sky**: tailwinds (gold streaks, pushing you forward) and crosswinds (coral streaks plus a ⚠ CROSSWIND sign,
    pushing you sideways in gusts). They look different so you can tell them apart.
- **No Easy/Normal/Hard**: each world's levels get harder bit by bit. After the hand-made levels (8 Beach, 6
  Mountain, 6 Sky), new levels keep being made from the same rules, so there's always a next level.
- **Checkpoints you light**: a checkpoint arch lights up when you roll through it (not when you fly over it). A fall
  takes you back to the last lit checkpoint; with none lit yet, the level restarts.
- **Modes**: Endless shows your current and best distance for each world. Levels shows which levels you've finished,
  with a world picker.
- **Ball Studio**: a glossy ball that reflects the world it's in. Turn it by dragging. Since §37 it is the **same ball
  and the same shop as GRIDLOCK's** (the notes below are how VYRO's own studio worked before that).
  - ✅ **Like GRIDLOCK** (owner: "i want it to be like gridlock where you can choose your own color and styles"). Tabs:
    **Colour · Pattern · Decoration · Finish**, and anything you don't have yet can be **tried on first** (Buy and
    wear / Take it off; leaving the studio takes off what you only tried).
  - Colours, free: the finish's own colour, GRIDLOCK's 19 swatches (brown included), **Any colour** (the picker) and
    **Hex** (#3fa9ff, 3fa9ff or #3af), plus a **second colour** that patterns and decorations use. Saves with the
    earlier free colours (Sky, Mint…) keep the same colour as a code.
  - Special colours for gems, as before: Ruby 3, Gold Leaf 4, Aurora 5, Opal 6, Galaxy 8.
  - Patterns: 💡 GRIDLOCK's that aren't stripes, for coins: Two-tone 30, Polka dots 35, Checks 45, Swirl 70; and the
    gem ones as before: Ripples 3, Marble 4, Starlight 5, Facets 6, Petals 7. (Belt, Stripes, Beach ball and Zigzag stay
    GRIDLOCK-only, because of VYRO's ✅ no-striped-ball rule.)
  - Decorations for coins: Star 25, Heart 25, Lightning 30, Flower 35, Paw print 35, Crown 50 (💡 no Number 8: it would
    look like a pool ball), painted on two sides in the second colour, with a rim so they always stand out.
  - Finishes for coins, as before: Pearl, Gloss, Sea Glass 60, Coral 120, Sunset 200, Mirror 300.
- ✅ **Pickups are coins** (owner: "the things you collect, treat them as coins excluding the gem"): every shell
  (Beach), snow crystal (Mountain) and star (Sky) is **1 coin**, paid as you roll over it and counted in a 🪙 box at the
  top. 💡 Once per run: one that comes back after a fall doesn't pay again, and the practice run pays nothing. Distance
  coins in Endless no longer count the pickups' score bonus (they are paid as coins instead). Gems stay gems.
- **How to Play** button on the home screen: 8 illustrated pages, skippable, and you can open it again any time.
  **Try it** starts a guided practice run (steer, speed up, slow down, a checkpoint, a rock, a jump, the finish).
  It also opens by itself the first time.
- **Saving**: with a Nexellant profile, VYRO progress (levels, distances, ball, gems, tutorial done) is saved on the
  device. A guest's progress lasts only while the tab is open; the home screen tells guests this. Making a profile
  later keeps what you did in that tab. Settings (sound, music, volumes, touch, graphics) are always kept.
- **Look and sound**: bright and glossy, nothing scary. Each world has its own effects (spray, snow, wind streaks).
  Each world also has its own gentle music. Music and sound have separate switches and volume sliders.

**💡 Claude's choices (change any of them)**
- **Gems**:
  - in Endless, one about every 650–900 m;
  - in Levels, one per level, about halfway or on the risky side of a split, counted only the first time.
- Endless keeps the earlier ✅ rule: a fall ends the run (no checkpoints in Endless).
- If an avalanche hits you, it slows you to about half speed and pushes you aside. It doesn't end the run.
- The tutorial practice always uses the Beach world, then puts you back in your own world.

**❓ Open**
- The coin wallet is shared by every Nexellant game, and for guests it is still kept on the device. Should guest
  coins also last only while the tab is open?

**Tests** (Playwright, Chromium, desktop and phone size)
- An automated driver finished all 20 hand-made levels and 3 generated ones without falling.
- Endless reached 1,500 m in each world with no errors.
- 34 feature checks passed. They cover:
  - How to Play;
  - checkpoints (lighting, respawn, restarting with none lit, flying over doesn't count);
  - cracks before the avalanche;
  - snow-glide speed and both winds;
  - gems counted once;
  - Studio purchases and drag;
  - guest and profile saving;
  - settings;
  - the practice run;
  - the phone joystick.

---

## 17. Logos and icons for every playable game (December 2026)

✅ Owner: "make a logo and an icon for each game like JAMBOX and PetalPop." JAMBOX and PetalPop keep the owner's own logos.
💡 Claude drew original logos for the other playable games, in the same glossy style: chunky 3D lettering with a coloured glow and a picture of the game above it.

- **GRIDLOCK**: a glossy blue ball in a neon isometric maze with a glowing exit.
- **VYRO**: a wave, snowy mountains and clouds (the three worlds). The O is the glossy ball, with speed lines.
- **NONOTUNE**: a picture-puzzle grid whose filled squares make a ♪, with its number clues.
- **Mind Vault**: a round vault door with a glowing ? dial, number clues and a golden key. In the game, only the
  lettering is used, under the game's own progress door.
- **UNO**: a fan of four glossy cards (our own card design) with red, gold and blue letters. It is not the official
  UNO logo.
- **Boat Simulation**: a sailboat on a little sea with the sun, plus "BOAT" with a "SIMULATION" ribbon.

✅ Owner: "They're all alike. Maybe make some has differ font like petalpop … and jambox having the words bent". 💡 Each
logo now has its own lettering:
- GRIDLOCK: glowing neon tubes (Audiowide), gently bent.
- VYRO: a fast racing italic (Racing Sans One), letters tilting and rising up the slope.
- NONOTUNE: letters built from glossy puzzle squares, NONO in gold over TUNE in pink, each letter at a different
  height like the notes of a tune.
- Mind Vault: engraved gold capitals (Cinzel), bent.
- UNO: thick white sticker letters (Bowlby One), each tilted and bouncing on a curve.
- Boat Simulation: a handwritten "Boat" (Pacifico) over a curved ribbon that says SIMULATION.

**Where the logos are used**
- On the website's game cards and game pages (`logo-sm.webp` and `logo.webp`).
- As the title on each game's start screen.
- `icon.png` (192 px) is each game's browser-tab icon.

UNO's and Boat Simulation's files are in `games/art/`. Boat Simulation's own folder is not changed, so its game tab
keeps its current icon.

The logos are drawn by `tools/logos/gen.js` (rendered by `tools/logos/render.js` with free Google Fonts).
❓ The owner can send their own pictures for any of these, as they did for JAMBOX and PetalPop, and they will replace
these.
❓ Preview games (not playable yet) keep their emoji cards until they are built.

## 18. Profiles: the profile page, achievements, comments and "sauce?" (December 2026)

✅ Owner brief: one continuous profile page with the avatar, username and bio at the top, then the gaming identity
(games played, achievements, progress, statistics). Followers see gaming information only, never personal information.
Friends can comment and react with hearts and emojis; followers can't. "sauce?" gets an answer that names the picture
and gives its source when it can be verified. No tagging and no unnecessary notifications. Profile stays the last item
in the ☰ menu. Dark and light themes, phones and computers. Guests are never asked to make a profile.

Decisions from the grilling (✅ owner):
- **P1** A small Supabase database. The owner pastes `docs/supabase/profiles.sql` into Supabase once.
- **P2** Friends are people who follow each other. Each friend has a "Can comment on my profile" switch.
- **P3/P5** The avatar can be one of Nexellant's pictures (the standard figure, the JAMBOX characters, each game's
  icon), an uploaded picture, or a photo from the camera. Everyone who sees the profile sees it.
- **S2** Uploaded pictures and photos are checked by the AI first. It refuses unsuitable pictures and pictures that show
  personal details such as an address or phone number. Photos of people are allowed. Upload and Camera only appear once
  the check is switched on.
- **P4** Followers see the avatar, name, bio, games, achievements, statistics, your comments on games and your rooms.
  Rooms they aren't invited to show a 🔒. Members, and people with an invite from the last 30 minutes, can open the
  room and read the whole conversation. Never shown to anyone: email, friend code, who you follow or who follows you,
  online status, coins. Friends also see comments and reactions.
- **P7** 💡 Claude designed the achievements (20). They're worked out from what the games already save, so the games
  didn't change:
  - Nexellant: First Steps (play a game), Explorer (4 games), Globetrotter (7 games).
  - GRIDLOCK: First Exit, Maze Runner (10 mazes), Labyrinth Master (30), Treasure Hunter (5 chests).
  - VYRO: Rolling, World Traveller (a level in all three worlds), Long Ride (1,000 m in Endless), Gem Collector (5 gems).
  - NONOTUNE: First Tune, Melody Maker (10 puzzles).
  - Mind Vault: Safecracker, Vault Master (all 4 vaults).
  - PetalPop: First Bloom, Blooming Garden (30 stars).
  - JAMBOX: First Song, Songwriter (5 songs), On a Mission (5 missions).

  Earned ones come first, then 4 to aim for; "Show all 20" lists the rest.
- **P8** Rude words are blocked, comments have up to 200 letters, and "@name" tagging is refused. The owner deletes any
  comment, and writers delete their own. The owner can turn a friend's comments off, or block them (no comments, no
  reactions). Reactions are ❤️ 😂 😮 👍 🔥 🎉. There are no pop-ups, only a small number on Profile in the menu (new
  comments; the Helper's answers don't count). It clears when you open your profile.
- **S1** Help stays under Profile, slightly indented.
- **S3 "sauce?"** A friend asks in their own words. Nexellant Helper answers under the question, for everyone who
  sees the comments:
  - Nexellant pictures are answered from Nexellant's records, with a button to the game.
  - Camera photos: "A photo [name] took with their camera on Nexellant."
  - Uploads: the AI looks at the picture and searches the web. It gives a link only when it clearly matches; otherwise
    "I couldn't confirm where this picture comes from. Added by [name]", plus the uploader's own credit if they gave
    one.

  Each picture is looked up once (the answer is kept), and the owner can delete the answer.
- **S4** Every game page has a Comments section. Anyone can read it, people with a profile write. Your game comments
  also show on your profile.
- **S5** Meeting Room chats are copied to the database: a member's device copies the messages it has when the room
  is opened, and new messages after that. Room codes are never shown.

How it works:
- `nx/profile.js` is the page, `nx/achieve.js` the achievements, `nx/db.js` the database calls, and
  `nx/gamecomments.js` the game-page comments. `nx/rooms.js` copies rooms, chats and invites to the database.
- **Security:** the browser can't read or write the database's tables. It can only call the `nx_*` functions, which
  check who is asking with the profile's secret key and then decide what that person may see. The key is made on the
  device, and travels with the sign-in code and the email account. Other people only ever see a public profile id,
  never a friend code. The server functions `api/avatar.js` (the picture check) and `api/sauce.js` (the answers) use
  the Supabase service key and the Claude key, which are never in the website.
- Until the database is set up, profiles work as before. The profile page shows the picture, name, bio, games and
  achievements from the device, and says that comments come on when the database is switched on.
- ❓ Known limit: a profile is put in the database the first time it is used after this update. Someone who knew a
  friend's code could, in theory, register that code first. Opening Nexellant once with each existing profile closes
  this.
- Tests: `tools/profiles/` has a test server that answers like Supabase from a real local Postgres, with a stand-in
  for Claude. `db-test.mjs` (64 checks of who may see and do what) and `ui-test.js` (39 checks in a browser as four
  people, on a computer and a phone) both pass.

## 19. GRIDLOCK: halls of mirrors (December 2026)
Owner's choices (grilling, December 2026):
- ✅ **M1 = A, a hall of mirrors.** GRIDLOCK stays a maze game: mirrors and glass make the maze harder to read, not a
  new kind of game.
- ✅ **S6 = C, both.** Ordinary levels stay. Mirror levels come more and more often as you go on. (A mirror level first
  mixed ordinary, mirror and glass walls; since §31 it has no ordinary walls.)
- ✅ **T1:** a mirror shows the maze behind you, the computer balls, other players and **your own ball**. Your own ball
  is still never drawn on screen otherwise (the view stays first-person).
- ✅ **T2:** a few glass walls in each mirror level, more in harder levels. Glass shines faintly and makes a "tink" when
  you bump it. You can see through glass, but not roll through it.

How it works (`games/gridlock/index.html`):
- **Which levels:** Easy 1–3 never; Easy 4 ("Mirror Hall") always, to meet it; then each level has a fixed chance that
  grows with the level number, up to 7 in 10 (the same levels every time). Today that is Easy 4, Easy 5, Medium 4,
  Hard 3, Hard 4 and most Endless levels. The level list marks them 🪞 Hall of mirrors.
- **Glass:** 2 in Easy, 3 in Medium, 4 in Hard, up to 6 in Endless. Only thin walls between two open spaces become
  glass (so there is always something to see behind it), never next to the start or exit, and spread apart. Glass
  still counts as a wall for rolling and for the computer balls.
- **Mirrors:** about half of the straight runs of wall faces. The nearest one or two mirrors you are facing show a live
  reflection (one on phones, to keep them smooth); mirrors further away look like polished silver. A thin light frame
  and a soft moving sheen tell a mirror from an open corridor.
- **Map:** mirrors are silver lines, glass is light blue.
- 💡 The mirror and glass mix is picked automatically for each level; nobody draws it by hand.
- Tests: 28 checks on a computer and a phone (which levels, badge, hint, glass stops the ball, mirrors reflect, no
  errors); the earlier key, gameplay and How to Play tests still pass.

## 20. Fully offline: nearby play and same-device play (December 2026)
Owner: "Make it fully offline even the sign in and multiplayer". Owner's choices:
- ✅ **Multiplayer with no internet = both ways:**
  - **Nearby play:** phones and computers on the same Wi-Fi, or on one phone's hotspot (mobile data can be off),
    connect straight to each other. To join, you scan the host's QR code, then the host scans yours. No server and
    no internet. (Browsers can't link phones over Bluetooth, and players far apart still need the internet.)
  - **Same-device play:** when there's only one device, players share it.
- ✅ **All four multiplayer games:** GRIDLOCK, NONOTUNE, JAMBOX and UNO (UNO gains multiplayer for the first time).
  NONOTUNE and JAMBOX later moved to Nexellant Music (section 21) and took their offline play with them.
- ✅ **Sign-in stays as it is:** quick profiles and sign-in codes already work offline; email sign-in needs the
  internet.
- ✅ **Save and send later:** comments, reactions, room chat messages and follows written offline are kept on the
  device, marked "waiting", and sent as soon as the internet is back.
- 💡 Same-device play in each game:
  - GRIDLOCK: split screen for 2 (Together or Race), each with their own keys or touch buttons.
  - UNO: pass and play for 2–4 people (computer players can fill the table); your hand is hidden while the device is
    passed.
- 💡 Nearby play needs a camera on both devices to scan the codes. Invites and calls still need the internet.
- 💡 UNO with friends (on UNO's start screen):
  - Pass and play: choose **People on this device** (2–4) and how many computer players join. Before each person's
    turn a **Pass the device** cover hides the cards, and the next person taps to see their hand.
  - Calling UNO: when someone has one card left there is a short moment to call UNO before anyone can catch them.
  - Nearby (**📶 Play nearby**): one person taps Host nearby and shows a QR code, everyone else taps Join nearby.
    Players join only while the table waits in the lobby, not in the middle of a game.
- 💡 GRIDLOCK with no internet (in Multiplayer):
  - Nearby: 📶 Host nearby / 📶 Join nearby in all three modes. The host's device is the room; it picks the maze and
    presses Start, and can add players with ➕ Add players. If the host leaves, the game ends for everyone. Nearby
    needs a nickname, the same as online.
  - Split screen for 2 (Together and Race): wide screens split left and right, tall screens top and bottom (phones
    play best sideways). Player 1 uses W A S D, Space, Z X B and their own saved ball; Player 2 uses the arrow keys and
    Enter and picks a colour. Each half has its own small map; there is no big map. Treasure and the key are shared.
    A Race ends the moment the first ball reaches the gate; Together ends when both are there.
  - Split-screen coins go into this device's wallet: +10 when both make it in Together, +30 for a Race win, counted
    in the same daily limit as online matches. No level progress is saved from split screen.
  - When offline, the online buttons stay visible but are switched off, with "📵 Needs the internet — use Nearby or
    This device instead."
- ❌ (replaced in §28) **Phones (owner: "people on touch screens cannot turn left and right"):** a quick tap on ⟲ ⟳ now turns a full
  corner (a quarter turn); holding turns freely and stops where you let go. 💡 Only on touch: keyboard A/D still turn
  freely, so people at a computer can nudge their aim.
- 💡 Save and send later: waiting items show "⏳ Waiting to send" and go out by themselves when the internet is
  back (and every 2 minutes while online). Pages you visited are kept, so a profile you opened before can be read
  offline, with a note that it may be out of date.

## 21. Nexellant Music: the music games get their own website (December 2026)
Owner: "Create a new website that has all the music games including the coming soon and remove the full music
category in nexellant". Owner's choices:
- ✅ **Name:** Nexellant Music. ✅ **A new game, BeatFlow**, joins it (shown as coming soon).
- ✅ **A new repository:** `sumayya123F/nexellant-music`, its own Vercel project and its own address.
- ✅ **Games there:** JAMBOX and NONOTUNE (playable), Sonic Quest and BeatFlow (coming soon).
- ✅ **Keep all the shared features** there: profiles, friends, rooms, calls, help assistant, offline play, ads.
- ✅ **Remove the music category from Nexellant completely:** no Music category, no music game cards, ads,
  achievements, help answers or links, and no mention of Nexellant Music on Nexellant.
- 💡 Removed from Nexellant: `games/jambox`, `games/nonotune`, their tests, concept pictures, ads, achievements
  (First Tune, Melody Maker, First Song, Songwriter, On a Mission), the profile statistics "Tunes solved" and
  "Songs made", and their entries in Meeting Rooms, search, help and the sitemap. "Globetrotter" now asks for 6
  different games instead of 7.
- 💡 The animal and robot profile pictures stay on Nexellant as Nexellant's own pictures (they began as JAMBOX
  characters).
- 💡 Coins, saves and achievements from the music games stay in the browser on Nexellant's address; Nexellant Music has
  its own address, so it starts with its own wallet and saves.

## 22. Music waits until you turn it on (December 2026)
Owner: "In every game, I enter the game and the music comes immediately. I want to turn it on first, then the music
will come. Keep the sound effects as is."
- ✅ Background music starts **off** in GRIDLOCK, VYRO and PetalPop (the games with background music). Sound effects
  are unchanged: on from the start, with their own switch.
- 💡 Players who had saved settings from before start with music off once too. The game remembers music as on only
  after the player turns it on themselves (`musicPick` in each game's saved settings).
- 💡 In GRIDLOCK, turning music on from the 🎵 button starts it right away during a level.
- Test: `tools/music/off-test.js` (26 checks).

## 23. GRIDLOCK: three phone and multiplayer fixes (December 2026)
Owner: "yes fix those three GRIDLOCK problems".
- ✅ **No sideways scroll on phones:** the menu's top row was wider than a phone screen (429 px on a 390 px phone), so
  phones zoomed out and the page slid sideways. On screens up to 520 px wide the small GRIDLOCK title in the top row
  is hidden (the big logo is right below it) and the buttons are a little narrower.
- ✅ **Theme button no longer cut off:** on phones it shows just ☀️ or 🌙 (computers still show "Light" / "Dark"), and
  it is fully on screen and tappable from 320 px up.
- ✅ **Other players' balls roll the right way:** they rolled backwards in online and nearby games. They now roll the
  way they actually move, forwards, backwards or sliding along a wall, like the computer balls.
- Test: `tools/gridlock/phone-roll-test.js` (23 checks).

## 24. "sauce?" is answered by people, not AI (December 2026)
Owner: "I (or any people) could be the one answering people who ask 'sauce?' instead of AI" (so the website doesn't
need a paid AI key for it).
- ✅ **People answer:** under a "sauce?" question on a profile, the profile's owner sees **💬 Answer this** and the
  owner's other friends see **💬 I know! Answer**. Answers appear under the question, with the same rules as comments:
  friends only, friendly words, 200 letters, no tagging; the owner can delete any of them. They also work offline
  (sent later).
- ✅ **No AI:** Nexellant Helper no longer searches the web or uses Claude to read the question.
- 💡 Nexellant Helper still adds a short note from Nexellant's own records, which is free and instant: which
  Nexellant picture it is (with a button to the game for a game icon), "a photo [name] took with their camera", or
  for an upload "[name] uploaded this picture and credits: …. [name] or a friend can answer where it comes from."
- 💡 A question counts as "sauce?" when it uses plain words: sauce, source, src, or "where/who … pic/picture/photo/
  pfp/avatar/image/drawing/art". There's no Answer button under your own question.
- 💡 Followers who aren't friends can't see comments, so they can't answer, the same as before. The profile's owner
  sees new answers in their Profile number like other comments; the person who asked sees them next time they open
  the profile.
- The picture check for uploads and camera photos still needs `ANTHROPIC_API_KEY`. Without it, players choose
  Nexellant's own pictures.
- ✅ **Kept as is** (owner, December 2026): answers stay under the question on the profile. ❌ A private one-to-one
  "sauce?" chat was offered and not wanted. Nexellant Helper's short note needs `SUPABASE_SERVICE_ROLE_KEY` (no AI, not
  paid); without it there's simply no note, and people still answer.

## 25. More call voices (December 2026)
Owner: "There was only 3 voices. I want more."
- ✅ **More voices:** the voice list (Profile → My call voice, calls, Meeting Rooms) now shows every voice in the
  website owner's ElevenLabs account: the ready-made ones and any the owner adds from ElevenLabs' Voice Library. Voices
  the owner added come first, then the ready-made ones, in A to Z order.
- 💡 Each voice gets a friendly name from what ElevenLabs says about it, for example "Sarah (soft, woman)". The list
  is checked once an hour, so it costs nothing per player and adding a voice in ElevenLabs shows up within an hour.
- 💡 If the key can't read the account's voices (it needs the Voices: Read permission), ElevenLabs doesn't answer, or
  the key isn't set yet, a built-in list of 22 ElevenLabs ready-made voices is shown instead of 4.
- 💡 A voice someone saved earlier (Rachel, Domi, Adam, Josh) keeps working, even if it isn't in the account's list.
- ✅ The owner can still choose the list by hand with `ELEVENLABS_VOICES`; then only those voices are offered.
- Voices are free to choose; only speaking uses ElevenLabs letters (free plan: about 10,000 a month).

## 26. Call screens don't cover the map (December 2026)
Owner: "The mini screen is in the right not left where you cannot see the map. Also the word that says waiting for
people... is also in the right and blocks the map."
- ✅ **Left side first:** in a video call, the other players' small game screens (and "Waiting for the others to
  join…") now start on the left. Most games keep their map at the top right (GRIDLOCK's round map).
- 💡 **Never on top of the game:** the screens move down below anything the game shows in that corner (coins, map,
  buttons) and stop above the controls lower down. They also stay clear of the open room menu. This works in every
  game without changing the games.
- ✅ ⇄ still moves them to the other side and is remembered. 💡 On that side they go under the map instead of over it.
- 💡 If there isn't room on the chosen side (a phone held sideways, between the map and the ▲▼ buttons), they use the
  other side until there is; if there's no room anywhere, only their small – and ⇄ buttons show.

## 27. GRIDLOCK: racing computer balls need a key too (December 2026)
Owner: "I want the AI balls to also get the key first before going to the exit, but I still want to be able to collect
the key myself even if the AI balls collect it first."
- ✅ On a level with a locked gate, the racing computer ball (Nova) rolls to the key first, then heads for the gate
  (pressing switches on the way if the level needs them). Without a key the gate doesn't let it finish.
- ✅ The key stays where it is: Nova takes a key of its own, and you can still collect it yourself, before or after
  Nova. Your gate stays locked until you do.
- 💡 Nova carries a small golden key above its antenna, and a note says "Nova found a key 🔑 and is heading for the
  gate. The key is still there for you!" (only while you haven't got yours).
- 💡 Only the racing ball goes to the gate; the other computer balls explore, follow or keep away as before, so they
  don't need a key. Each time Nova starts again from the start it needs a new key.

## 28. GRIDLOCK: ⟲ ⟳ turn only while you hold them (December 2026)
Owner: "When I just tap the left or right button once and not hold, it turns 360 degrees. I want it to turn the time
you tap the button, like if you hold it for long, it will turn all the way around."
- ✅ ⟲ and ⟳ turn only while they're pressed and stop the moment they're let go: a quick tap turns a little, a longer
  hold turns further, and holding long enough turns all the way round. This replaces the quarter turn on a tap (§20).
- 💡 The turn eases out over a moment (a few degrees) so it doesn't jerk to a stop. A and D on a keyboard already
  worked this way; split screen's Player 2 buttons work the same.

## 29. Sign up with a Nexellant code, no password (December 2026) — ❌ replaced by §30
Owner: "In the email, I want sign up, not sign in. And I want the sign up to be for Nexellant, not real Apple passcode.
I want the code to be for Nexellant only, not using Apple or anything else."
- ✅ **Sign up first:** the Email tab (Profile page and the 👤 pop-up) starts with **Sign up**: email, name, Sign up.
  "I already have an account" switches to Email me a code. The pop-up's title is "Sign up".
- ✅ **A Nexellant code, no password:** Nexellant emails a code (6 numbers); typing it in finishes signing up, or signs
  you back in. With no password box, the phone (Apple Passwords / passkeys) and browsers have no password to offer, and
  the boxes ask them not to fill anything in. The code works for an hour; Send a new code and Use another email are
  there. The link in the email still works too. Old accounts made with a password sign in with a code the same way.
- 💡 The email's words come from two Supabase templates; docs/supabase/email-templates.md has the text ("Your
  Nexellant sign-up code"). The owner pastes them once in Supabase → Authentication → Emails → Templates.
- 💡 The third tab is now called **Other device** (it takes the move code from another device), so it isn't confused
  with signing in.
- ❌ Passwords and "Forgot password?" are gone from the sign-up form.

## 30. Accounts like Duolingo's: any email and your own password (December 2026)
Owner: "Instead of making a true email, just make it random like Duolingo. No real email needed. Just your own email,
your own new password." Asked whether to keep the Quick profile: "Yes, replace it."
- ✅ **Sign up:** Profile page and the 👤 pop-up have **Sign up · Sign in · Other device**. Sign up asks for your name,
  any email (even a made-up one), a password you make up (6 or more letters) and the password again. **Sign in**: the
  email and password. The account follows you to every device.
- ✅ **No emails at all:** Nexellant never sends anything, so no code, no SMTP and no email templates. Supabase's
  "Confirm email" must be **off** (docs/supabase/sign-up.md); while it's on, sign-up says so in plain words.
- ✅ **Quick profile replaced:** new people can't make one any more. Quick profiles people already have keep working,
  and their page offers **Turn it into an account** (email and password), keeping the same friend code and friends.
- 💡 **Change password** on the Profile page for accounts. There's no "Forgot password?": with a made-up email nothing
  can be sent, so sign-up says "Remember your password: Nexellant can't send it to you."
- 💡 The boxes ask phones and browsers not to fill anything in, so the password is the one you make up yourself.
- 💡 Signing up needs the internet. Once signed in, the profile works offline as before.
- ✅ **Photos:** uploading your own picture is unchanged. It needs the picture check (ANTHROPIC_API_KEY) and
  SUPABASE_SERVICE_ROLE_KEY; the owner chose to keep the check and add the keys later. Until then everyone, with or
  without an account, picks one of Nexellant's pictures.
- ❌ Emailed sign-up codes (§29) and Quick profiles for new players.

## 31. GRIDLOCK: halls of mirrors have no ordinary walls (December 2026)
Owner: "In the mirror maze levels, I want all the walls to be mirrors and clear glass. No ordinary wall."
- ✅ **Every wall face you can see is a mirror** (before: about half of the runs, at most 40). The nearest one or two you
  face show a live reflection, the others polished silver, as before.
- ✅ **No ordinary wall anywhere:** the wall tops are polished silver with a bright frame, and in levels with tunnels the
  tunnel walls are silver too.
- ✅ **Clear glass, and more of it:** 4 in Easy, 6 in Medium, 8 in Hard, up to 12 in Endless (before 2/3/4/6), allowed a
  little closer together. The glass is clearer (less tint), still with a faint shine and the "tink", so you can tell
  it's there.
- Ordinary levels are unchanged. Which levels are halls of mirrors is unchanged.
- Checked: frames per second on a mirror level stay about the same as before. Tests: mirror 28, offline 51 (the race
  check now waits for the slower test browser's clock), phone roll 23, AI key 16.

## 32. GRIDLOCK: nets and venomous mushrooms (December 2026)
Owner: "Add obstacles. I want a few nets that go up and down so they can trap you when you are under. Also the
mushrooms, make them venemous." Asked and answered: a net that comes down on you sends you **back to the start**;
venom makes you **slow and wobbly** for about 5 seconds; mushrooms **only in the forest**; computer balls are caught
and poisoned **the same as you**.
- ✅ **Nets** from the Medium levels on, in every world: 2 in Medium, 3 in Hard, 1–3 in Endless (more as you go). None
  in Easy. Each hangs over a straight bit of corridor, never by the start, the exit, a block, a pad, a ramp or a
  bridge; one or two are on the way to the exit, the others off it.
- ✅ **Fast** (owner: "I want the net to go fast", chose "faster everything"): **every 5.6 seconds** (was 9): up high
  for about 2½ s, then it **shakes and creaks** for 0.8 s (its shadow on the floor darkens), snaps down in 0.22 s (was
  0.4), lies on the floor for 1 s and is pulled up again in 0.9 s. Each net has its own
  timing, on the level's clock, so in a match everyone sees the same net at the same moment.
- ✅ **Caught:** the net holds you for a moment ("Caught in a net! 🕸️ Back to the start."), then you're back at the
  start, facing the same way as when the level began. Your coins, key and treasure are kept.
- 💡 A net lying on the floor **blocks the way** until it's pulled up. Indoors (room worlds) it hangs lower, under the
  ceiling. On the map nets are criss-cross squares, filled in while they're down.
- ✅ **Venomous mushrooms** only in the pine forest (Medium 3 "Pine Trail": 7; forest Endless levels: 8). Purple caps with
  glowing lime spots, a big one and a small one together, growing against a wall so there's always room to roll
  around. Never in a dead end. On the map: purple dots.
- ✅ **Poisoned** (one touch): about 5 seconds of top speed cut to less than half, the way you roll wobbles a little,
  the view sways and tilts and the screen edges turn green; then it wears off. Touching it again once you've moved
  away poisons you again. In split screen the green edge is left out (two views), the sway is kept.
- ✅ **Computer balls**: caught nets send them back to where they first came into the maze (a racer keeps its key);
  mushrooms poison them (they glow green and slow down). They try to avoid both: they stop short of a net and go only
  when it will stay up all the way under (careful Luma waits longest, racing Nova takes the most chances), and they
  steer around mushrooms.
- 💡 The first time you come near a net or a mushroom in a level, a hint says what it does. How to Play has 🕸️ Nets and
  🍄 Venomous mushrooms.
- Tests: tools/gridlock/hazard-test.js (28 checks).

## 33. GRIDLOCK: jump ramps instead of bounce pads (December 2026)
Owner, with a drawing of a slope ("go up") and a dashed arc down to the ball ("you"): "I want to replace the bounce
pads with this." Asked and answered: it replaces **both the pad and its tall block**: "a slide-shape thing with no
stair so you can climb, but on the other side you cannot go back cause it is so tall and straight"; and how far you fly
should be **realistic** (faster = further).
- ✅ **Every bounce pad and tall block is now one jump ramp**, in the same places (all Medium levels and the Endless
  levels that had them). No bounce pads anywhere any more (❌ the flat bounce pads of §5).
- ✅ **A slide:** a smooth bright-orange slope with no steps, running from the old pad cell's edge up over the old tall
  block's cell, with a white lip at the top. Height 1.8, 2.2 or 2.6 m (the level's old pad size, a bit taller).
- ✅ **Realistic flight:** you leave the end rising as fast as the slope was lifting you, then fall. Faster = further
  (tested: about 3.5 m at full speed, about 2.4 m from a slow start). Roll up very slowly and you just drop off the
  end. You always get past. 💡 The slope slows you a little on the way up; holding ▲ still gets you up.
- ✅ **No way back:** the far end is tall and straight; you can't roll or jump up it.
- 💡 Where the top of a ramp opens to the side, you can roll off that side too (as you could off the old tall block).
- 💡 On the map: an orange strip with chevrons up the slope and a line at the tall end. How to Play has 🛝 Jump ramps;
  the Medium 1 hint explains them. Computer balls use them the same way (curious Pixel likes to visit them).
- Tests: tools/gridlock/ramp-test.js (13 checks).

## 34. PetalPop: endless levels, and seeds from the Workshop (December 2026)
Owner: "For petalpop, i want something to do with the items and i want the levels endless". Answers: levels never run out;
items = "any official ideas or special mechanics like how i really want nexellant to be" (the design was left to Claude).

**Endless levels** (`games/petalpop/endless.js`)
- ✅ Levels never run out: after Level 30, new levels keep coming, with stars and coins like before.
- 💡 Each new level is made from its number, so it is the same level for everyone, every time. The five board shapes take turns
  (square, hexagon, diamond, circle, cross) and the goals take turns too (water, soil, Twistvines, mixes, and some score-only levels).
- 💡 Slowly harder: from Level 31 to about Level 150, fewer moves (28 down to 22), more six-colour boards, bigger goals, more Twistvines.
- 💡 Fair stars: before you play a new level, 12 pretend players play it in secret (about a second, a little at a time so nothing freezes).
  If most of them can't finish the goals, the hardest goal is made a little easier. The 1, 2 and 3 star scores come from how they scored,
  the same way the 30 garden levels were set. The answer is remembered on the device, and the next level is got ready while you look at the map
  or the end card.
- 💡 The map keeps going: new gardens after Castle Gardens (Moonflower Glade, Rainbow Fields, Starlight Orchard, Misty Valley, Honeybee Heath,
  Crystal Pond, Butterfly Bend, Cloudberry Cove, then again with a number). You can look one garden ahead.
- 💡 Level 30's end card says "All 30 gardens bloomed!" and "New levels keep growing, forever." and shows Next level.

**Seeds and the Workshop** (all 💡, original)
- 💡 **Your basket**: everything you clear goes in it: petals (flowers cleared), water drops, soil and Twistvines. It starts with everything
  you had already collected, so the items you have are worth something straight away. My Items shows it, with the seeds and "Grown so far".
- 💡 **The Workshop** turns the basket, or coins, into **seeds** of the five special flowers:
  Breeze Bloom (120 petals + 5 drops, or 40 coins), Petal Burst (150 petals + 5 soil, or 50), Water Lily (20 drops, or 50),
  Pink Lotus (10 drops + 10 soil, or 70), Sun Blossom (300 petals + 2 Twistvines, or 90).
- 💡 **Planting**: in a level, the seed pouch sits next to Hint. Tap a seed, then a plain flower: it grows into that special flower.
  It costs no move. Up to 3 seeds a level. Not on Twistvines or on flowers that are already special. Then you use it as usual
  (Breeze Bloom and Petal Burst keep the flower's colour and need a match; Sun Blossom, Lotus and Lily work when swapped).
- 💡 Gifts: a new player starts with a Breeze Bloom seed and a Petal Burst seed to try, and your first 3 stars on any level give a free seed.
- 💡 How to Play has a "Seeds and the Workshop" section. Rules tested in `tools/petalpop-test.mjs` (plant, endless levels).
- ❓ Are the prices right? (They are easy to change.)

## 35. Uploading your own picture for free (December 2026)
Owner: chose "Option 1": check pictures on the player's own device, so uploads work without the paid Anthropic key.
- ✅ **Free check on the device:** without `ANTHROPIC_API_KEY`, Upload and Take a photo still work. The picture is checked
  on the player's phone or computer by NSFWJS (MIT licence, with TensorFlow.js, Apache 2.0; in `vendor/nsfwjs`: the program
  and the MobileNetV2 model as a plain binary file, about 3 MB to download, loaded only for uploads, never stored for offline use).
- 💡 Quicker (owner: "It's taking super duper long to check the image"): the check starts getting ready as soon as
  Change picture is opened, while the player chooses; the program and the model download side by side; the browser keeps
  them for a year (`vercel.json`), so later uploads skip the download. The first time says "Getting the picture check
  ready (only the first time on this device)…".
- 💡 Owner saw "The picture check couldn't start" after that update: a browser can run the page it saved earlier (slow
  internet, or a page left open), and that older page asked for checker files the update had removed. The older files are
  back in `vendor/nsfwjs` and stay: never remove a file that a saved page may still ask for. The message now says which
  part failed (download, or the browser couldn't run it) and what to do, and a failed download is tried once more.
- 💡 The picture-check status only redraws the profile while the picture chooser is open (no needless redraw).
- 💡 Refused when it scores Porn + Hentai of 0.3 or more, or Sexy of 0.45 or more. The scores go to `api/avatar.js`, which
  checks them again with the same limits and refuses a picture sent without them.
- ✅ Honest limits, told to the owner: it can't read words, so it won't notice an address, phone number or ID card, and it
  doesn't judge violence; a determined player could get round it. The upload box warns, in bold: "Never use a picture that
  shows your address, phone number, school or full name." Friends can still block a player.
- ✅ Saving the picture still needs `SUPABASE_SERVICE_ROLE_KEY` (free). With `ANTHROPIC_API_KEY` too, Claude's check is used
  instead, as before. `GET /api/avatar` says which: `{ ok, mode: 'claude' | 'device' }`.
- 💡 The key can be Supabase's newer **Secret key** (under "Secret keys", named "default", starting `sb_secret_`; sent in the
  `apikey` header only) or the legacy `service_role` key. A publishable key (`sb_publishable_`) is ignored.
- 💡 **Test page:** open `/api/avatar?test=1` on the website to see, in plain words, whether saving pictures works and,
  if not, why (no key, Supabase refused the key, or the database setup needs running again). When saving fails, the
  player sees the same plain reason instead of "try again in a moment".

## AI voice: singers every ElevenLabs account has, and plain-words errors (December 2026)
Owner: "For nexellant music, the voice is still the built-in voice which is not even a voice".
- 💡 The singing voice no longer depends on two older ElevenLabs voices (Rachel, Josh) that newer accounts don't have:
  it tries Rachel, then Sarah, Matilda, Laura, Jessica, Lily (Josh, then Liam, Brian, Will, Eric, Charlie for a man's
  voice) and remembers the one that works. `ELEVENLABS_SING_FEMALE` / `ELEVENLABS_SING_MALE` still come first if set.
- 💡 When ElevenLabs refuses, the player sees why in plain words next to the voice switch: the free plan blocked for
  websites, a key without Text to Speech permission, characters used up, or a wrong key.
- 💡 **Test page:** open `/api/voice?test=1` to see whether the AI voice works, and why not (uses a few characters).

## 36. GRIDLOCK Endless levels in multiplayer, and VYRO played together (December 2026)
Owner: "I want to be able to choose the endless levels in multiplayer gridlock".
- ✅ A room's host (online or 📶 nearby) and 🎮 split screen can pick **Endless** in the maze list, then any number from
  **1 to 999** (a number box with − and +). It starts at the next endless level you haven't finished, and shows the
  maze's name and world. Everyone else in the room sees the choice but can't change it.
- 💡 Every endless level is made from its number alone, so each device builds exactly the same maze; endless 40 is made
  without making 1 to 39 first. The single-player Endless list is unchanged.
- 💡 Public lobbies still pick a random maze from the 15 levels.
- Tested in `tools/gridlock/endless-mp-test.js`.

### VYRO: Play together
Owner: "Add multiplayer to vyro". Owner's choices: all three modes (the host chooses), all three ways to play, ghost balls,
and this goes into PR #41 (not merged until reviewed).
- ✅ **Modes:** 🏁 **Level race** (the same level for everyone; first through the finish wins, the others then have
  45 seconds for places), ♾️ **Endless race** (the same endless track for everyone, no checkpoints; a fall ends your run;
  farthest wins), 🤝 **Together** (no winner; everyone tries to get through the finish; a checkpoint lit by anyone counts
  for everyone, so a fall brings you back at the farthest checkpoint anyone has lit).
- ✅ **Ways to play:** online (▶ Play joins a public lobby, or Create a room with a 4-letter code, like GRIDLOCK and
  Last Card), 📶 Nearby with no internet (`nx/nearby.js`, the host's device is the room), and 🎮 split screen for two
  (wide screens left and right, tall screens top and bottom).
- ✅ **Other balls are ghosts:** each player's own Ball Studio ball, see-through, with a name tag in their colour. Balls
  roll through each other; nobody can knock anyone off. Players start side by side.
- ✅ **Race line** (owner, in a race: "I can't see where the other players are. Fix it"): the ghosts only show where the
  camera looks, so a ball behind you or far ahead was invisible. A line under the top bar has a dot for every ball (finish
  🏁 at the right; in an Endless race the leader), labelled You / "Ana · 149 m ahead" / "Ben · 150 m behind", ✓ through the
  finish, ✗ fallen in Endless. Not in split screen (both balls are on screen). Tested in `tools/vyro-raceline-test.js`.
- 💡 Everyone runs their own ball on their own copy of the track; only positions (8 times a second) and events
  (checkpoint, finish, fall, the end) are sent. The track is made from the level's number, or the race's seed, so it is
  the same on every device. Endless runs on your own stay random.
- 💡 **Rooms:** the host chooses the world and the level (any level 1 to 99, unlocked or not) and presses Start once
  everyone is Ready; others see the choice. A public lobby starts by itself when everyone is Ready, or 20 seconds after
  2 are Ready, on a random world and one of its hand-made levels. 2 to 8 players. A 3-2-1 countdown starts every match;
  late arrivals wait for the next one. The host's device decides the end, so everyone sees the same results.
- 💡 **Pause** doesn't stop a match (it says so). The pause menu has Leave match, and in Together the room's host
  (and split screen) can End match. After a fall in an Endless race you watch the ball still rolling farthest.
- 💡 **Chat** (as GRIDLOCK): typed messages up to 140 characters, quick phrases (Hi!, Good luck!, Follow me, Wait for me,
  Nice jump!, Thanks!, Good game!), the word filter, a 1.5-second gap, Mute per player, Chat on/off. 💬 or T in a match.
- 💡 **Coins:** Level race and Endless race 30 / 20 / 10 by place, Together 10 for getting through, for up to 10 matches a
  day (`vyro-mp`); shells, snow crystals and stars still pay 1 coin each. No level stars or unlocking from a match.
  Split screen pays this device 30 for a race, 10 when both get through Together; ended early, nothing.
- 💡 **Split screen:** Player 1 has W A S D and their own ball; Player 2 the arrow keys and picks a colour. On touch
  screens each player gets ◀ ▶ on their own half (the speed looks after itself). A Level race ends at the first finish,
  Together when both are through, an Endless race when both have fallen. Shells, rocks and boards are shared.
- Tested in `tools/vyro-mp-test.js` (rooms, public lobby, all three modes, chat, split screen, nearby, a phone).

## 37. One ball for GRIDLOCK and VYRO (December 2026)

- ✅ **The same ball in both games** (owner: "I want vyro and gridlock balls to be same and not choose a differ ball
  in vyro"). Asked what should happen to VYRO's studio, the owner said: "It will use gridlock's ball but you can still
  change it", gems: "Keep as is", the Ball Studio button: "Keep it".
- ✅ **Both Ball Studios stay**, and both change the one ball. Change it in GRIDLOCK and VYRO shows it; change it in
  VYRO and GRIDLOCK shows it. Your ball's name card in each game says "also your VYRO ball" / "also your GRIDLOCK ball".
- ✅ **One shop, everything from both studios**, at the same prices in both games:
  - Colours: free (19 swatches, Any colour, Hex, and a second colour).
  - 💎 Special colours: Ruby 3, Gold Leaf 4, Aurora 5, Opal 6, Nebula 8. A special colour is a colour with its own
    shine; picking a plain colour takes the shine off (you still own it).
  - Patterns: GRIDLOCK's twelve for coins (Belt and Stripes included, now in VYRO too) and four for 💎 gems: Ripples 3,
    Starlight 5, Facets 6, Petals 7.
  - Decorations: GRIDLOCK's seven (Number 8 included, now in VYRO too).
  - Finishes for coins: Glossy (free), Pearl 60, Sea Glass 60, Metallic 80, Glitter 100, Coral 120, Sunset 200,
    Mirror 300.
- ✅ **Gems stay as they are:** found only in VYRO (one in every level, more in Endless) and spent on the special
  colours and patterns, in either game's studio.
- ✅ **Nothing is lost** (💡): everything bought in VYRO's old studio is yours in the shared shop. Two VYRO items share
  a name with a GRIDLOCK one: VYRO's gem "Starlight" pattern was called Stars, and its gem colour Galaxy is now
  **Nebula**, so they don't mix up with GRIDLOCK's Stars and Galaxy patterns. VYRO's old gem Marble is GRIDLOCK's Marble.
  Pearl was free in VYRO, so anyone who played VYRO owns Pearl.
- 💡 **Which ball you wear at first:** if you already had a GRIDLOCK ball, that one. If you only ever played VYRO, your
  VYRO ball (its colour, pattern, decoration and finish). A new player starts with GRIDLOCK's blue glossy ball.
- 💡 VYRO's old "finish colour" choice is gone: every ball has a colour you pick. A ball that used it keeps that
  colour as a colour code.
- 💡 In VYRO the world shows a little more strongly in the ball than in GRIDLOCK's studio, so it still looks like it
  belongs on the beach, the mountain or in the sky.
- In multiplayer, other players' balls (GRIDLOCK's balls in the maze, VYRO's ghosts) are drawn the same way, with
  their special colours and new patterns.
- Code: `games/ball.js` (the shop, the saved ball and the drawing). Tests: `tools/ball-test.js`, `tools/vyro-test.js`.

## 38. Boat Simulation: fixed and improved (December 2026)

The owner asked for Boat Simulation to be properly fixed and improved, keeping its idea (ferries, submarines, a boat
shop, fishing, beaches, seagulls, dolphins and whales, all one connected world). The brief first said to keep it a
peaceful simulation, so the war was taken out; the owner then asked for it back (see "War is back" below).

**What we found first:** it worked on a computer with a keyboard, but had no touch controls; it loaded three.js and
PeerJS from cdnjs (so it failed offline); it had a War weather with a warship, fleets, bombers, a cannon and a machine
gun; multiplayer was PeerJS for up to 4; and the shop, fishing, ferries, whales and the AI boats its notes talk about
did not exist (the only AI boats were the war fleets). The only "fishing" was the name of a boat.

**The owner's answers ✅** ("Up to 6 players", then "Yes start building" to all five suggestions):
- ✅ Change **only Nexellant's copy** (`games/boat-simulation/`); the `boat-simulation` repository stays as it is.
- ✅ Build the **shop, fishing, whales and ferries** as new things.
- ❌ ~~**Remove** the War weather, the warship, the fleets, the bombers and both weapons.~~ The owner changed their
  mind: "Why removing the war? Keep it". ✅ **The war stays** (see "War is back").
- ✅ **Touch controls:** a joystick plus buttons for brake, anchor, dive and surface, camera and map.
- ✅ **Multiplayer on Nexellant's own rooms:** public list, private code, chat with the word filter, and Nearby.
  **Up to 6 players.**
- ✅ Your **name on the side of your boat**, with your chosen sticker. **AI boats have no stickers.**

**How it works now:**
- 💡 **Controls.** Keyboard as before (W A S D / arrows, Space brake, X anchor, Q / E dive and surface, C / V camera,
  M map, Tab customize, P pause) plus **F to fish**. On phones and tablets: a joystick on the left (up goes, down
  reverses, sideways turns) and big buttons on the right: Brake (hold), Anchor, Camera, Dive and Up (submarine only,
  hold), Map, Menu, Pause and Fish. The mini-map moves to the top right so your thumbs have room.
- 💡 **Fishing**, from any boat except the submarine. Stop the boat (it says "Slow down to fish" if you're moving),
  press 🎣 or F to cast, wait for the float to dip ("Bite!"), then press again quickly. Too early: nothing on the
  hook. Too late: the fish gets away and you wait for the next bite. Driving off reels the line in.
  - Each part of the sea has its own catch: **Beach** (sardine, clownfish, shrimp, hermit crab, pufferfish and the odd
    old boot), **Open sea** (mackerel, sea bass, squid, red snapper, rare mahi-mahi) and **Deep ocean** (tuna, lobster,
    octopus, swordfish, rare anglerfish, very rare giant squid). 17 in all.
  - Every catch pays coins into the **Nexellant wallet** (1 to 40, half again for a big one) and then **swims free**
    (it's a peaceful game). The boot is "tidy sea, happy fish".
  - 📖 **Fish book:** every fish, how many you caught and your biggest; ones you haven't found yet are ❔ with their
    zone, and "Rare" if they are rare.
- 💡 **Harbour shop** (🛒 on the start screen and in Customize). The four old boats stay **free** (the submarine too).
  For coins: **Kayak** 40 (paddled, quiet, slow), **Jet ski** 120 (the fastest), **Ferry** 200 (big and slow);
  **Pro rod** 60 and **Golden rod** 150 (quicker bites, more time to reel in, better chance of rare fish).
  A boat you don't own shows 🔒 and opens the shop.
- 💡 **Saved on this device:** your boat, colour, name and sticker, what you bought, your rod and your fish book
  (key `boat-sim`). Coins are the shared `nexellant-coins`.
- 💡 **A living sea.** AI boats follow the world clock and the world seed, so **everyone in a room sees the same boats
  in the same places** without sending anything:
  - **Ferries** sail between the piers of two nearby islands, wait at each pier, turn round and go back, and sound
    their horn as they leave when you are near. Their routes show as dashed lines on the full map, and ferries as
    white dots.
  - **Kayaks** paddle round the beaches, **jet skis** zoom in figure-eights off the islands, and **fishing boats**
    circle slowly in open water, then stop to fish.
  - You bump gently off them, as you do off other players. None of them have names or stickers.
- 💡 **Whales** in the deep ocean (far from land): one or two rise, blow a spout, cruise, then arch and dive with
  their tail flukes up. From the submarine you see them swimming under water and hear them sing. None in a storm.
- 💡 **Beaches:** wet sand at the water's edge, a ring of surf, beach umbrellas and towels (on the Tropical and
  Sunset scenes), rocks, a pier and a harbour hut for each ferry, and a lighthouse on some islands. Dolphins and gulls
  are as before.
- 💡 **Sail together (up to 6).** Type your name and pick a sticker, then **Make a public room** (it shows in the
  Public rooms list for anyone), **Make a private room** (share the 4-letter code), or **📶 Host / Join nearby** with
  no internet. The first player in is the host and chooses the world seed, scene, weather and waves; if the host
  leaves, the next player takes over. Each player has a colour for their name tag, map dot and chat name. A 7th player
  is told the room is full. 💬 chat: quick phrases (Hi!, Follow me, Look, a whale!, Let's go fishing…) or typed
  messages, rude words hidden, one message every 1.5 seconds, Mute per player, and a Chat on switch. Everyone hears
  what the others catch ("🎣 Ana caught a Tuna").
- ✅ **War is back** (owner: "Why removing the war? Keep it"). Everything the old game had is back, working with the
  new parts:
  - The **Warship** is a free boat again. Picking **War** weather puts you on it (as before).
  - In a war: three allied (blue on the map) and three enemy (red) ships fight each other, **bombers** fly over and drop
    bombs, burning **wrecks** smoke, shells land with a red warning ring when they are aimed at you, flak bursts in the
    sky, and an air-raid siren sounds now and then. A blast near you pushes you away ("Shell blast! Keep moving").
  - 💡 **Weapons:** **F fires the cannon** on the warship (as before). Every other boat still fishes with F, so the
    warship doesn't fish (like the submarine). **Hold G** for the machine gun on any boat. On phones: a 💥 **Cannon**
    button on the warship and a 🔫 **Gun** button (hold) on the warship or in War weather.
  - 💡 Dolphins and whales don't come out in a war (like in a storm). Ferries and the other AI boats keep sailing.
  - 💡 **Together:** the host picks War for the room. The host's computer steers the fleets and sends where they are,
    so everyone sees the same ships; cannon shells, gunfire and hits are shared, and a hit by any player damages the
    ship for everyone. If the host leaves, the next host takes over the fleets.
  - Sounds "Planes" and "Fire" are back in the Sound tab.
- 💡 **Works offline:** three.js r128 is in `games/boat-simulation/vendor/`; PeerJS is gone.
- Code: `games/boat-simulation/index.html`, `games/boat-simulation/net.js` (the same connections as VYRO and Last Card,
  channels `bsim-…`). Tests: `tools/boat-test.js` (desktop and phone, war included), `tools/boat-mp-test.js` (rooms, chat, war, 6 players).

## 39. GRIDLOCK: a joystick that goes where your thumb goes (December 2026)

The owner asked: "In gridlock, make the button joysticks and like vyro, you can move the joystick anywhere you want".

- ✅ **The joystick is the touch control now.** Put your thumb down **anywhere in the lower part of the screen** and the
  joystick appears right there (like VYRO). Drag **up to roll** (further up is faster), **down to back up**, and
  **sideways to turn** (further is sharper). Let go and it fades back.
- 💡 ⤒ **Jump** moves to the bottom right, so it doesn't sit under your joystick thumb.
- 💡 **Looking around:** swipe the top part of the screen (the joystick area is the lower 62%).
- 💡 **Split screen** (two players on one device): each player gets their own joystick in their own half, with their
  colour round it.
- 💡 **The buttons are still there** for anyone who likes them: Pause → **Touch style → Buttons** brings back
  ▲ ▼ ⟲ ⟳ exactly as before. The choice is saved. (VYRO has the same switch.)
- 💡 Computers with a mouse don't show the joystick; the keyboard works as before.
- Code: `games/gridlock/index.html` (`sticks`, `paintPad`, `rollMe`). Test: `tools/gridlock/joystick-test.js`
  (where it appears, rolling, faster with a bigger push, turning both ways, backing up, looking, Buttons switch,
  split screen); `tools/gridlock/offline-test.js` now checks the Buttons style.

## 40. GRIDLOCK: glass mazes with only a few mirrors (December 2026)

Owner: "In gridlock levels that are mirrors, make all the walls clear glass with only a few levels and a few walls that
are mirrors". This replaces §31 ("every wall a mirror or glass").

- ✅ **Every wall is clear glass** in these levels (they are now called **glass mazes**, 🪟 on the level list). You can see
  the maze through the walls but can't roll through them (the "tink" when you touch one). The glowing lines along the
  wall edges show where each wall is.
- ✅ **Only a few levels have mirrors:** 💡 **Medium 4** (3 mirrors), **Hard 4** (4 mirrors) and about **1 in 4 Endless**
  glass mazes (4 mirrors). They show 🪟🪞 "Glass maze with a few mirrors" on the level list.
- ✅ **Only a few walls are mirrors:** 💡 each mirror is short (2 or 3 wall cells), they are spread apart, and none is
  near the start or the gate. A wall holding a mirror is polished silver; it still shows a live reflection (you, the
  other balls, the maze behind you).
- 💡 Which levels are glass mazes is unchanged (Easy 4 always, then more often as you go on). Easy 4 is renamed
  **Glass Hall** (it was Mirror Hall). Tunnel walls underground stay silver.
- 💡 The map shows glass in light blue and mirrors as silver lines, as before.
- Code: `mirrorOf` and the glass-maze part of `buildWorld` in `games/gridlock/index.html`. Test:
  `tools/gridlock/mirror-test.js` (all walls glass, no mirrors in Easy 4 and Hard 3, a few short mirrors in Medium 4 and
  Hard 4, glass stops the ball, mirrors reflect, level list badges).


## 41. GRIDLOCK: a golden gate that opens, and an end box that rises (December 2026)

The owner asked: "Change the exit. Make it a glowing golden true gate that opens when you reach it. And make the ending
box animated appearing from the bottom and going to the center of the screen."

- ✅ **The exit is a real golden gate:** 💡 two gold pillars with round tops, a gold arch with a jewel at its peak, and two
  barred gold doors with a ring in each. It still glows and lights up the corridor around it. It replaces the old
  glowing ring.
- ✅ **It opens when you reach it:** 💡 when you roll close (about one cell away), the doors swing open with a soft
  chime, away from you, and a warm light shines in the doorway. Roll in and the level is done, as before.
- 💡 **A locked gate stays shut:** while a 🔒 gate is waiting for its key, or a Team Challenge gate is still sealed, it
  stays shut and dim (purple-grey). Pushing it makes the doors rattle. Once it's unlocked, it opens like any other gate.
- 💡 Underground gates are a little shorter so they fit in the tunnels. The map still shows the exit as a gold ring.
- ✅ **The end box rises:** 💡 when a level is done, the box with your time and coins starts below the bottom of the
  screen, rises with a small bounce and settles in the middle, a moment after the gate has opened. The multiplayer and
  split-screen result box does the same. If a device asks for less motion, the box just fades in.
- 💡 The joystick is hidden while the end box is showing.
- Code: the exit gate part of `buildWorld`, `openGate`, `atExit` and the door animation in `animWorld`, plus the
  `doneRise` animation in the CSS of `games/gridlock/index.html`. Test: `tools/gridlock/gate-test.js` (doors shut far
  away, open away from you when you roll up, the level finishes inside, the end box rises to the middle on a computer
  and a phone, a locked gate stays shut and rattles, then opens once you have the key).

## 42. GRIDLOCK: upside-down tiles, listen mode, glowing arrows and your time of day (December 2026)

The owner picked these from the idea board ("New game ideas and mechanics"): G3, G4, R1 and R2 ("but it's just an
option").

- ✅ **G3 Upside-down tiles:** roll onto a purple 🌀 swirl and the world flips. You roll on the ceiling, high above, through
  a second maze built over the first one. The next swirl brings you back down.
  - 💡 Which levels: Medium 3 and Medium 5, and about 1 in 5 Endless levels. Not on levels with a floor below (tunnels),
    rooms, or levels where bridges make the way too short.
  - 💡 The up swirl is about a third of the way along; the down swirl is near the gate, so the ceiling maze is a shortcut
    you have to solve. The flip takes about a second: the camera turns over and you float up.
  - 💡 Up there left and right swap round (it is upside down), and dragging to look is flipped too. The map turns purple
    and shows the top maze, mirrored the way you see it.
  - 💡 Seen from the ground, the top maze is see-through so it doesn't hide the sky; once you are up there it is solid.
- ✅ **G4 Listen mode:** Pause → 🎧 Listen mode: Off, Gate hum, or Hum + dark screen.
  - 💡 The hum is three soft notes that pulse. It plays in 3D sound, so headphones tell you where it is. It comes from a
    point about 6 m along the shortest way to the gate (not through walls), and it is louder when you face it. With a
    locked gate it leads to the key first; when you are upside down it leads to the down swirl.
  - 💡 It plays even if sound effects are off (turning it on is asking for it). It is off in split screen.
  - 💡 "Hum + dark screen" makes the screen 90% dark while you play; the pause menu is bright.
- ✅ **R1 Helpful maze:** the maze notices where you get stuck.
  - 💡 Stuck means you spent 15 seconds or more in one cell, more than 2 cells away from the start. Up to 3 spots a try are
    saved (on this device).
  - 💡 A spot you got stuck in on two different tries gets a glowing green arrow on the floor next time, pointing the way
    to the gate. Up to 3 arrows a level. The first time you come near one, a hint says what it is.
  - 💡 We add signs, not new walls or holes: the maze stays the same for everyone, and races stay fair. No arrows in
    multiplayer or split screen.
- ✅ **R2 Match my time of day:** an option in the pause menu, off at first.
  - 💡 When it is on, the sky follows the device clock: sunrise colours from 5:30 to 8, a sunset from 5:30 pm to 8:30 pm,
    and a dark sky with a moon and stars at night. Daytime looks the same as before. Indoor levels (rooms) don't change.
  - 💡 It applies from the next level or Restart.
- Code: `flipOf`, `makeFlip`, `checkSwirl`, `startFlip`, `stepFlip`, `listenFrame`, `trackStuck`, `saveStuck`,
  `buildSigns` and `myTimeWorld` in `games/gridlock/index.html`. Test: `tools/gridlock/ideas-test.js` (48 checks on a
  computer and a phone).

## 43. VYRO: twin runs, ribbon bridges, sail gusts, World Swap and your time of day (December 2026)

The owner picked V1 to V4 and R2 ("but it's just an option") from the idea board.

- ✅ **V1 Twin run:** a mirror ball rolls on a glass track beside yours and copies your steering the other way round.
  - 💡 The twin's track is lavender glass, 10.5 m from yours (middle to middle), the same shape and width. The twin is your
    own ball, see-through, with a purple glow. The camera leans a little so you see both balls.
  - 💡 The twin's track has its own rocks, and yours has a few too, so you have to think about both sides. If the twin hits
    a rock it pops (you roll on, nothing else is lost).
  - 💡 Everything the twin collects counts double: 2 coins for each shell, crystal or star, and 2 gems for a gem (twin
    gems only in Endless).
  - 💡 Where: about 1 in 10 Endless stretches after 300 m, in every world, and in the generated levels after the
    hand-made ones (plan letter `m`).
- ✅ **V2 Ribbon bridge:** hit a ramp at top speed (108 km/h or more, which means holding Faster) and your light trail
  hardens into a ribbon in your ball's colour over the gap.
  - 💡 It stays for 30 seconds. Anyone who comes along it later can roll across on it instead of jumping: you after a fall,
    Player 2 in split screen, and other players online (their game is told where it is).
  - 💡 No ribbons over the long cloud gaps of the Sky: the updraft blows them away, so the sail stays needed there.
- ✅ **V3 Sail gusts (Sky World):** hold Space (Player 2: Enter) or the round ⛵ button on a phone to open a sail: a small
  glider canopy in your ball's colour over the ball.
  - 💡 In the air it slows your fall a lot. On the ground it holds you back a little. Side gusts (crosswinds) push you
    about twice as hard while it is open.
  - 💡 New in Sky: long cloud gaps (34 to 42 m) after a ramp, with a blue "⛵ HOLD SAIL ⛵" sign before them. Rings of air
    rise inside; with the sail open, the updraft lifts you in gusts and carries you across. Without it you fall. The first
    time, a message tells you which key or button to hold.
  - 💡 Where: Sky Endless after 250 m, and the generated Sky levels (plan letter `u`).
- ✅ **V4 World Swap:** in Endless, about every 1,000 m the track calms down and goes through a big portal in the next
  world's colours (beach → mountain → sky → beach). On the other side you are in the next world, without stopping: the
  screen flashes and says its name.
  - 💡 Your best distance counts for the world you started in. Roll again starts back in that world.
  - 💡 Endless races online swap too (everyone has the same track). Split screen and levels don't swap.
- ✅ **R2 Match my time of day:** Settings → 🕒 Match my time of day, off at first. When it is on, the sky follows the
  device clock: sunrise colours from 5:30 to 8, a sunset from 5:30 pm to 8:30 pm, and a dark blue sky with a moon and
  stars at night. Daytime looks the same as before.
- 💡 How to Play has a new page: "Twins, ribbons, sails and portals".
- Code: `swapSegment`, `worldSwap`, `twinStep`, `makeRibbon`, `onRibbon`, `liftAt`, `sailDraw`, `liftDraw` and
  `timeTint` in `games/vyro/index.html`. Test: `tools/vyro-ideas-test.js`.

## 44. PetalPop Four Seasons and Mind Vault Two-Key Vaults (December 2026)

The owner picked P1 and M1 from the idea board.

- ✅ **P1 Four Seasons board (PetalPop):** the board changes season every 10 moves.
  - ✅ 🌸 Spring: buds open into extra flowers. 💡 Three plain flowers get a bud (a dashed pink ring and a little bud).
    Clear one, by a match or a special flower, and it opens into a Breeze Bloom of its colour in the same spot.
    Spring also melts any ice left from winter.
  - ✅ ☀️ Summer: water dries up faster. 💡 After each summer move, the sun dries one water drop on the board (a little
    steam rises). It never dries the last two, so a water goal can always be finished.
  - ✅ 🍂 Autumn: leaves cover tiles. 💡 3 or more flowers (about one in 16) get a leaf. A flower under a leaf can't be
    swapped (hints skip it, seeds can't be planted on it) but it still matches if flowers fall into line with it. A match
    right next to it, or with it, blows the leaf away (+30 points).
  - ✅ ❄️ Winter: a row freezes until you match next to it. 💡 One long row near the middle (the most level direction of
    the board: across on squares, the gentle diagonal on hexagons and diamonds) freezes, up to 8 flowers. Icy flowers
    can't be swapped or matched. A match right next to one thaws it (+40 points); a special flower's blast breaks the
    ice and clears it.
  - 💡 Where: every level after 30 (the endless gardens) always has seasons. Settings → Four Seasons in levels 1–30
    (off at first) adds them to the garden levels. A level's first season goes round with its number (level 31 starts
    in autumn, 32 in winter, 33 in spring, 34 in summer…), so every season shows up.
  - 💡 The endless levels' star scores and goals are measured again with seasons (the pretend players play with them).
  - 💡 Looks: the top bar shows the season, its emoji and the moves until the next one. The board's tiles take a soft
    season colour, and a few petals, sparkles, leaves or snowflakes drift over it (not with Reduced Animations). A banner
    and a chime announce each new season. How to Play has a Four Seasons card, and the start card says which season a
    level begins in.
- ✅ **M1 Two-Key Vaults (Mind Vault):** two players each see half of the clue and both enter the answer.
  - 💡 Tap 🔑🔑 Two-Key Vaults on the home screen. Online: Create a room gives a 4-letter code (you hold Key A); your
    friend types it and joins (Key B). Nearby with no internet: 📶 Host nearby / 📶 Join nearby (the QR pairing of
    `nx/nearby.js`). A room holds exactly two.
  - 💡 Key A chooses the vault and Key B follows. Each lock shows the shared question, your half in your key's colour
    (gold for A, teal for B), and a note that the other half is on your partner's screen.
  - 💡 Talk it through: an online room has a chat with quick phrases (the same safe-word filter and slow-down as the
    other games' chats); nearby players can just talk out loud.
  - 💡 Both type the answer and tap 🔑 Turn my key. Each device checks its own answer. A right answer turns your key and
    waits for your partner; a wrong one doesn't, and your partner is told it didn't fit. When both keys have turned the
    lock opens and both halves show, with why.
  - 💡 Two new vaults, made for two: The Twin Gates (two numbers, a torn word, a photo puzzle, then a final lock) and
    The Mirror Tower (a potion, a tower map, a night train, then a final lock). Each has three locks and a split final
    lock. No points or difficulty here; the first time you open each one together you get 30 coins.
  - 💡 If your partner leaves you're told; when they come back you both carry on where you were.
- Code: `SEASONS`, `turnSeason`, `dry`, `held` in `games/petalpop/engine.js`, `seasonAnim` and `seasonAir` in its
  `index.html`; `TWO`, `tkConnect`, `tkTurn` and `games/mind-vault/net.js` in Mind Vault. Tests:
  `tools/petalpop-test.mjs` (seasons rules), `tools/petalpop-seasons-test.js` and `tools/mindvault-twokey-test.js`.

## 45. Last Card table twists: Weather, Echo cards and the Blind card (December 2026)

From the idea board (L1–L3). Three switches under **Table twists** in setup (Vs computers and Pass and play) and in an
online room's settings (only the host can change them; the others see which are on). All off at first; any mix works.

- ✅ **L1 Table Weather:** each round a weather card changes one rule.
  - 💡 At the start of every round one weather is picked at random and shown with a toast, a burst on the pile, and a
    chip at the top of the table (tap it to read the rule again).
  - ✅ 🔥 Heatwave: 7s swap hands. 💡 When you play a 7 (and still have cards), your hand swaps with the opponent who has
    the fewest cards. Never with your own teammate, and never with someone already out. "Last card!" calls reset for both.
  - ✅ 🌫️ Fog: the top card is hidden. 💡 Only its colour shows (a misty card in a ring of that colour). Play the colour
    and you're safe; play another colour and it's a guess: if it really matches the hidden number it's played, if not
    you draw a card and your turn ends. Wilds still work as usual. The computer players don't guess: they play the
    colour they can see, a wild, or draw.
  - ✅ 🌬️ Wind: direction changes every 3 turns. 💡 The chip counts down the turns. With only two players left it does
    nothing (both directions are the same).
- ✅ **L2 Echo Card:** copies the last action card played by the player before you.
  - 💡 Four extra cards, one per colour (eight with two decks), with a ↻ in a ring. Play one on its colour (or on
    another Echo). It copies the last action card played at the table by someone else: Skip, Reverse, Draw Two or even
    Wild Draw Four (the new colour is the Echo's own). After a number card or a plain Wild it's just a card of its
    colour. It counts 20 points. A burst on the pile shows what it copied.
  - 💡 "The player before you" was read as "the last card played by someone other than you", so it also works after
    a Skip jumped over a player.
- ✅ **L3 Blind Card:** one face-down card even you can't see; win by playing it last to score double.
  - 💡 You get 6 cards you can see and 1 face down (gold "?", always at the end of your hand). It can only be played
    when it's the only card you have: tap it to flip it. If it fits, you go out and score **double** points (a blind
    Wild picks a colour by itself). If it doesn't fit, it stays in your hand, now face up, and you draw a card.
  - 💡 A Heatwave swap or a coach's Take two can move a blind card; it stays face down for its new owner.
- Code: `WEATHER`, `ECHO`, `echoOf`, `isBlind` and the twist parts of `deal`, `canPlay`, `play`, `endTurn` and
  `finish` in `games/lastcard/engine.js`; the computer's fog rule in `ai.js`; `TWISTS`, `twistsField`, `blindHtml`,
  `fogged` and the new events in `game.js`. Tests: `tools/lastcard/engine-test.mjs` (35 twist checks, and 500 games of
  computer players with every twist on) and `tools/lastcard/twists-test.js` (setup, table, rooms).

## 46. Boat Simulation: Bottle Post, real tides, Lighthouse Night and your time of day (December 2026)

From the idea board (B1–B3, and R2 as an option).

- ✅ **R2 Your time, your world (an option):** Menu → Scene → **Time of day** (and on the start screen): ☀️ Day (as
  before), 🌙 Night, or 🕒 My time.
  - 💡 My time follows this device's clock: sunrise from 5:00 to 7:30, day, sunset from 18:00 to 20:30, then night.
    Sunrise and sunset turn the sky gold; at night there are stars, a moon, a lamp on your boat and darker water. The
    gauge shows 🌅 / ☀️ / 🌇 / 🌙. It works with every weather (War too).
  - 💡 In a room the host picks the time of day and everyone sees the same sky.
- ✅ **B2 Real tides:** the tide always follows your clock (high to low and back about every 12 hours 25 minutes, like
  a real sea). The gauge shows 🌊 High tide / Low tide and the Scene tab says when the next low tide comes.
  - 💡 At low tide the islands rise out of the water: about half get a **sandbar** with **rock pools**, and some get a
    **sea cave** (a dark arch with a glow inside). Drive onto a sandbar and you run aground (back off it); at high tide
    you sail right over it.
  - 💡 Two new fishing spots that only open at low tide, each with 6 fish: rock pools (Starfish, Periwinkle, Rock crab,
    Sea anemone, Blenny, rare Pearl oyster) and the sea cave (Cave shrimp, Lanternfish, Blind cave fish, rare Glass
    octopus, Ghost eel and Crystal jellyfish). The fish book now has 29 fish on 5 pages. The map shows sandbars, pools
    and caves.
- ✅ **B3 Lighthouse Night:** some islands have a lighthouse; at night its beam sweeps the sea.
  - 💡 Sail within 45 m of one at night and press 🗼 (or L) to keep it. The camera moves up behind the lamp. Turn the
    beam with A / D (or the joystick), or click / tap the sea to point it. 3 lost boats (4 after two nights) drift out
    in the dark with little lanterns. Hold the beam on one and it starts to follow the light; take the light away too
    long and it gets lost again. Bring it close to the lighthouse and it's home: 8 coins each, plus 15 if every boat
    gets home before the fog rolls in (2½ minutes). Nights and boats saved are kept on this device.
  - 💡 In the daytime the button explains that keepers work at night. Driving and fishing wait while you keep the light.
- ✅ **B1 Bottle Post:** 🍾 (or B) opens Bottle Post. Write a message from friendly ready-made words (a greeting, up to
  2 things to say, a sign-off), add your name and sticker, and throw it into the sea.
  - 💡 Bottles wash up in another player's sea: one floats near your boat from time to time. Sail up to it to pick it
    up (+2 coins for keeping the sea tidy), read it, and write back with up to 2 reply phrases. The thrower gets the
    reply in **Letters**, and also hears when their bottle was found. You never find your own bottles.
  - 💡 Only the ready-made words can be sent (no typing), so nothing rude can be written; a rude name becomes "A sailor".
    Up to 6 bottles a day; a bottle can be found by one person and answered once; old bottles are cleared after 90 days.
  - 💡 With no internet, thrown bottles wait on board and are thrown as soon as you're back online.
  - ❓ Online, Bottle Post needs the new part of `docs/supabase/profiles.sql` ("Boat Simulation: Bottle Post": the
    `nx_bottles` table and `nx_bottle_throw/find/reply/mail`). Run the whole file again in the Supabase SQL Editor (it
    is safe to run again). Until then the sheet says Bottle Post isn't switched on yet and bottles wait on board.
- Code: `TIMES`, `skyNow`, `applySky`, `tideNow`/`tideLv`/`tideSpots`/`addTideBits`/`tideWorld`, `LH` with
  `startKeeper`/`updateKeeper`/`keeperCam`, and `BW`/`BP` with `throwBottle`/`bottleCheck`/`replyBottle` in
  `games/boat-simulation/index.html`; `rpc()` in `games/boat-simulation/net.js`. Test pages can use `?hour=`,
  `?tide=low|high`. Tests: `tools/boat-ideas-test.js` (80 checks, Bottle Post against the local database).
