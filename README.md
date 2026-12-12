# Nexellant — gaming website

## Run locally
Serve the folder with any static web server (for example `python3 -m http.server`) and open `index.html`.
NONOTUNE loads its puzzles with `fetch`, so opening the file straight from disk (`file://`) won't load them.
The Nexellant logo intro appears first, followed by the Home Screen.

## Deploy with Vercel
1. Keep `index.html` and the `games` folder at the repository root.
2. In Vercel, import the GitHub repository and deploy with the default settings. No build command is required; this is a static HTML site.

## What's playable
- **UNO** (`games/uno.html`) — local single-player game against computer opponents.
- **NONOTUNE** (`games/nonotune/`) — a music nonogram: every row is a note, every column a beat. Includes:
  - 13 stages over four difficulties, hearts, hints, Cross out, zoom and the colour reveal with its tune;
  - coins (one wallet shared by every Nexellant game), instruments in the instrument box, play-along, guess the picture;
  - Daily Tune with streaks, a 40×40 giant mural, and the Songbook;
  - Make your own tune: a drawing editor that checks the puzzle and shares it as a link;
  - **Play with friends:** Race (2–8 players) and Duet (2 players) rooms with 4-letter room codes.

Games marked Coming Soon are previews only. Design decisions for every game are in `docs/DESIGN.md`.

## Play with friends (online rooms)
NONOTUNE's rooms use **Supabase Realtime** (Broadcast + Presence only: no database tables, no accounts, nothing stored).
The project URL and publishable key are in `games/realtime-config.js`; both are public by design. To use another
Supabase project, change those two lines. Without a working config or connection, the game stays single-player.

## Storage on the device
Everything is saved in the browser's `localStorage`: `nexellant-coins`, `nexellant-name`, `nexellant-theme`,
`nexellant-favorites`, and NONOTUNE's own `nonotune-*` keys. There are no accounts and nothing is synced between devices.

## Honest limitations
- UNO has no online play yet; NONOTUNE's rooms are its only online feature.
- Friends, accounts, chat and profile syncing are not built yet.
- Tested in Chromium on computer and phone screen sizes; not yet tested on every device and browser.
