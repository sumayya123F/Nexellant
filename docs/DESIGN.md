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

## 1. The website

### Categories and games ✅

| Category | Games |
|---|---|
| Cards | UNO, Solitaire, Spider, Pyramid |
| Fights | The Kingdom of Shadows |
| Puzzle | Tic Tac Toe, Memorix, Mind Vault, Petalpop |
| Arcade | Ping Pong, GRIDLOCK |
| Music | JAMBOX, Sonic Quest |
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

---

## 2. UNO — playable

- ✅ Local game against computer opponents (Nova, Pixel, Orbit, Echo), 2–5 players,
  optional turn timer. Classic rules, no stacking +2 / +4.
- ❓ Wild Draw Four can currently be played at any time; official rules only allow it when
  you hold no card of the active colour. Keep or switch?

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

❓ How difficulty relates to the vaults (separate riddle sets per difficulty?).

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

---

## 5. GRIDLOCK — Arcade

A **first-person maze game**. You are a ball rolling through the maze.

> **Scope rule ✅ — GRIDLOCK is a maze-navigation game, not a ball adventure game.**
> **Every new feature must make GRIDLOCK a better maze game.** No feature overload.
> Jumping and bounce pads stay, but only as **occasional mechanics in suitable levels**, never the focus.

**Core identity ✅**
- Navigate artistic maze layouts.
- Find routes through walls and corridors.
- Cross bridges and multi-level pathways.
- Discover and activate switches.
- Compete or cooperate in multiplayer.
- Earn coins through gameplay.
- Customise your glossy ball.
- See the maze through the first-person ball-eye camera.

### Layouts ✅
- **Wall layout:** walls form pathways, some narrow; each level has its own arrangement.
- **Bridge-over-walls layout** (Hard difficulty · multiplayer): bridges sit **above** the walls,
  so paths cross over each other on two levels.

### Bridges ✅
All three types are used, **in different levels**, so players don't know what to expect:
- **Permanent** — always crossable.
- **Activatable** — flip a **switch** or solve a small challenge first.
- **Moving** — rotates or shifts, changing which paths are open.

💡 Introduce each type once early on, then mix them freely.

### Multiplayer ✅
- Two players can cross a bridge together.
- Players can take different levels (over/under) and meet on the other side.
- Players can **help each other** activate bridges (co-operative).
- Every player's ball has **its own colour**.
- ❓ Online (needs a server) or same-device?
- ❓ Does the map show other players' explored areas?

### Single-player AI balls ✅
AI balls make the maze feel alive — not decoration. Every maze has a **destination** to reach.

| AI type | Behaviour |
|---|---|
| Explorer | Tries different pathways |
| Careful | Avoids risky routes |
| Competitive | Tries to reach the destination quickly |
| Curious | Explores switches and bridges |
| Friendly | Sometimes follows other balls |

- Each AI ball has its own colour.
- Same movement, collision and jumping rules as players — no passing through or jumping over walls.
- They can use bridges and switches, and don't follow the player everywhere.
- Players can still enjoy the maze without AI.
- **How many:** GRIDLOCK **chooses automatically** — and **never too many**.
- 💡 Name them after UNO's computer players (Nova, Pixel, Orbit, Echo) so Nexellant has recurring characters.

### Coins and stepping on balls ✅
- **Stepping on AI balls earns coins**; the AI ball bounces playfully.
- Each AI ball has a **reward cooldown**, so nobody can farm unlimited coins from one ball.
- **Stepping on human players gives no coins** — they can still bounce off each other for fun.
  Keeps multiplayer fair; nobody feels pressured; no coin farming.
- ❓ Is landing on a ball an exception to "jump only over designed obstacles"? (Walls stay unjumpable.)
- ❓ Other coin sources (ChatGPT's suggestion: completing levels, discovering hidden areas,
  special coin spots — balanced so nobody needs to grind).
- **Players choose their own ball colour** (free).
- **Coins buy ball decorations and patterns** (stripes, patterns, decorations). In first person you
  never see your own ball — others see it, and you see it on the mini-map and in menus.
  💡 Add a preview screen to admire your ball.
- ❓ Are coins GRIDLOCK-only, or shared across Nexellant?

### AI and players together ✅
- AI balls can also appear in **multiplayer**.
- **Telling AI from humans:** every AI ball has a **little robot antenna on top**.
  **Human balls have no symbol, no antenna and no permanent name tag** — their designs stay clean.
- **Antenna design:** a thin, **slightly zigzagging / bent** line (not straight, not triangular) with a
  **small round ball at the tip** that **glows gently**. Visible from every camera angle.
  **No robot face** — AI balls stay smooth, glossy spheres.
- **Ball style:** all balls are **smooth, glossy spheres**.
- Concept image: [`concepts/gridlock-ai-vs-player.png`](concepts/gridlock-ai-vs-player.png)
  (AI ball with antenna on the left, human ball on the right).
- **No name tags or labels above any ball — not on AI balls either.** The "AI" / "Player" labels in
  the concept image only explain the picture; the antenna alone marks an AI ball.
- **Visual style (from the concept image):** **gold coins with a star**, and a maze in **blue tones**.
- 💡 The antenna stays upright while the ball rolls underneath it.
- 💡 The antenna can never be bought as a decoration, so nobody can pass as AI (or vice versa).
- 💡 The mini-map uses a matching marker for AI balls.
- ❌ Usernames popping up above balls when you get close — no floating names, labels or badges
  above any ball. 💡 If names are needed, show them in a player list (e.g. on the expanded map).
- Both AI and human balls keep their own colours and decorations.
- ❓ **Who's who in multiplayer without name tags** — 💡 suggested: a lobby screen showing each ball
  with its name; names next to coloured dots on the expanded map (never in the maze); event messages
  with the player's colour ("🟠 Sam flipped a switch!"); decorations; colour-blind friendly.
- **Same colour in one match:** the second player's ball gets a **slightly different shade** of that
  colour **for that match only**; their saved colour is not changed.
- **Chat:** players can chat in multiplayer to ask questions and play together.
- **Joining multiplayer — both**, the same model as the owner's *Sunday Driver 2*:
  - **Open world (no code):** press Play and join a shared public maze with whoever is online.
    💡 As in Sunday Driver: a capped number of players per copy, overflowing into "copy 2, 3…".
  - **Private room with a code:** one player creates a room and shares a short code; friends join
    with it. 💡 As in Sunday Driver: 4-letter codes, 2–8 players, the creator is the host.
- **Chat is also how players find out who's who.** 💡 Each message shows the sender's username next to
  a dot in their ball colour. 💡 Reuse Sunday Driver's chat: typed messages (short length cap) plus
  quick phrases, a word filter, per-player mute, a Chat on/off setting; usernames, never real names,
  with a first-time safety tip.
- 💡 **Technology:** reuse Sunday Driver's approach — Supabase Realtime (Broadcast + Presence) on the
  free tier, so no server of our own is needed; accounts like Sunday Driver's sign-in.
- ❓ AI interactions with players (ChatGPT's proposal): Explorer may gently bump; Careful avoids
  players; Competitive may bump while racing; Curious approaches and playfully bounces; Friendly
  happily bounces. Nobody is hurt, loses coins or is eliminated.

### Visibility ✅
- Players on a bridge can see players underneath, and vice versa.
- Bridges must not completely hide the lower paths.
- ❓ Other players' balls under a bridge: solid or slightly see-through?

### Camera ✅
1. The camera is your **ball's eye** (first person).
2. You **never see your own ball** while playing.
3. You can see other players' balls.
4. You can see yourself **only on the mini-map**.
5. You can see players on bridges above or paths below you.
6. The camera follows your movement and **turns smoothly**.

### Mini-map ✅
- **Small map:** a simplified view of the area near you, in a corner.
- **Expanded map:** a larger area with more surrounding paths; switch any time.
- **Neither version shows the exact full maze.** Unexplored areas stay hidden.
- **Explored areas stay on the map** — it fills in as you explore.
- Shows walls, paths, bridges (both levels), switches, players and your position.
- **Rotates with you** — your direction is always up.
- 💡 Add a small compass marker.
- 💡 Pause while the expanded map is open in single-player (not in multiplayer).
- ❌ Showing the entire layout (earlier option B — replaced).

### Controls ✅
- **Keyboard:** W forward · S backward · **A / D turn** (the view turns; no sideways strafing).
- **Arrow keys** work the same way.
- **No joystick** in GRIDLOCK — too hard; the joystick belongs in the driving simulation.
- Every control method should feel equally responsive; no player is forced to use one.
- **Touch:** on-screen **directional buttons** doing the same actions as W/A/S/D.
- The camera turns smoothly with the player; no separate camera control is needed.
- **Look around ✅ (like *Sunday Driver 2*):** swipe left or right on a touchscreen — or drag with the
  mouse — to look around from the ball's eye, e.g. to see who is on the bridge above.
  💡 Details borrowed from Sunday Driver's look-around: a full 360° left/right plus tilting up and down
  (to see bridges above and paths below); looking never changes the direction you roll; while rolling,
  the view glides back to straight ahead about 1 s after you let go, but stays put while you're stopped;
  **Z / X** look left/right and **hold B** to glance behind; drags that start on a button never turn
  the camera.
- ❓ Movement speed: one speed, or slow / normal / fast?
- **Physics — momentum:** after the key is released the ball **keeps rolling a little and
  gradually slows down**, like a real ball. Players can still steer while it rolls.
  Movement must feel smooth — never slippery or frustrating.
- **Walls — both behaviours:** hitting a wall **head-on** is a **gentle stop**; hitting it **at an
  angle** makes the ball **slide along it** instead of getting stuck.
  No passing through walls, no getting unfairly stuck in corners; momentum still applies
  but collisions stay predictable.
- **Player collisions (multiplayer):** balls can **bump into each other** and **gently push each
  other aside**. Nobody is eliminated; no damage and no lost progress.
  Players can **move around each other** (no blocking in narrow passages), and collisions never
  cause uncontrollable bouncing.
- **Jumping:** players **can jump**, but **only over the obstacles made for it** (small gaps and
  obstacles placed by the level design). **Jumping over walls is never possible** — that would be
  cheating, so walls are always too high to clear.
- 💡 Jump controls: **Space** on the keyboard and a **jump button** on touchscreens.
- ❓ What happens on a missed jump (fall to the lower level, restart at a checkpoint…)?
- **Bounce pads:** launch balls **higher than a normal jump** — to cross larger gaps or reach
  shortcuts. They work for human and AI balls, **cost no coins**, and a level can have several.
- 💡 Bounce pads must still **never carry a ball over a maze wall** (that would break the no-cheating
  rule): they launch across gaps, up to bridges or onto designed shortcuts only.
- **Bounce pad strengths:** **small, medium and large**, chosen per level.
- ❓ Can a ball fall off a bridge (edges/railings, or a drop to the lower level)?

---

## 6. Other games

- **Boat Simulation** (Simulation) — ❓ Is this the "driving simulation" that uses a joystick?
- **Petalpop** (Puzzle), **Sonic Quest** (Music), **Checkers** (Strategy),
  **The Library** (Escape Room) — ❓ design to come.
- **Solitaire, Spider, Pyramid, Tic Tac Toe, Chess, Ping Pong** — standard games; ❓ any special rules or twists?
- **The Kingdom of Shadows, Battle Tower, JAMBOX** — ❓ design to come.
