# Nexellant — initial website package

## Run locally
Open `index.html` in a browser. The Nexellant logo intro appears first, followed by the Home Screen. Choose Cards → UNO (or the featured UNO tile) to launch the playable local UNO test build.

## Deploy with Vercel
1. Create a new GitHub repository named `nexellant`.
2. Upload the contents of this folder (keep `index.html` and the `games` folder at the repository root).
3. In Vercel, import that GitHub repository and deploy with the default settings. No build command is required; this is a static HTML site.

## Current scope and honest limitations
- The package includes the Nexellant Home Screen, category previews, theme persistence, local favorites, and the existing UNO playable test build.
- UNO is a local single-player game against computer opponents. Online multiplayer/rooms are not connected.
- Friends, accounts, chat, profile syncing, and other planned games are not implemented in this package.
- Games marked Coming Soon are previews only.
- This is an initial deployment foundation, not a claim that the entire Nexellant project is finished or fully tested on every device.
