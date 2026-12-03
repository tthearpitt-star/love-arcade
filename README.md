# 💗 LOVE ARCADE

**Two Players. Endless Fun. One Little Universe.**

A real-time multiplayer arcade for couples. One person creates a private room and sends an invite link. Their partner joins from any phone as a guest, and the two of them chat, react and play together live. The server referees every game, so nobody can fake a win.

<p>
  <img src="docs/screenshots/landing.jpg" width="200" alt="Landing page">
  <img src="docs/screenshots/join.jpg" width="200" alt="Guest joining from an invite link">
  <img src="docs/screenshots/tic-tac-toe.jpg" width="200" alt="Tic Tac Toe win">
  <img src="docs/screenshots/truth-or-dare.jpg" width="200" alt="Truth or Dare card">
</p>
<p>
  <img src="docs/screenshots/desktop-room.jpg" width="820" alt="Desktop room with chat panel">
</p>

---

## Deploy to Render (about 5 minutes)

[![Deploy to Render](https://render.com/images/deploy-to-render-button.svg)](https://render.com/deploy?repo=https://github.com/tthearpitt-star/love-arcade)

1. Click the button above, or go to **Render Dashboard → New → Blueprint** and pick this repo.
2. Render reads `render.yaml` and creates two things: the **web service** and a free **Postgres** database, already connected.
3. When it asks for `RESEND_API_KEY` / `MAIL_FROM` you can leave them blank (see [Email](#email-password-reset)).
4. Wait for the first deploy, then open your `https://love-arcade-xxxx.onrender.com` URL. Done 🎉

**Already have a free Render Postgres?** Render allows only **one** free database per account, so the Blueprint can't create a second one. Pick one of these:
- **Reuse it:** delete the `databases:` block and the `DATABASE_URL → fromDatabase` entry from `render.yaml`. Then add `DATABASE_URL` by hand in the service's *Environment* tab, using your existing database's **Internal Database URL**. LOVE ARCADE only creates its own tables, so it can share a database with another app.
- **Use [Neon](https://neon.tech) instead** (free tier, no 30-day expiry). Paste its connection string (ending in `?sslmode=require`) as `DATABASE_URL`.

### Free-tier facts worth knowing
| Thing | What happens | How LOVE ARCADE handles it |
|---|---|---|
| Free web services **sleep after 15 min** without traffic | The first visit afterwards takes ~1 min to wake | While a room is open, the app sends a ping every 20 s so it stays awake during play |
| The **disk is wiped** on every deploy/restart | A SQLite file would lose everyone's accounts | On Render it uses **Postgres** (`DATABASE_URL`). Live rooms and in-progress games are saved there too, so a restart doesn't lose a match |
| Free Postgres **expires after 30 days** (plus a 14-day grace period) | Data becomes inaccessible | Upgrade the DB ($), or switch `DATABASE_URL` to Neon. Run `npm run migrate` against the new DB, or just start the app, which migrates automatically |

---

## What's playable right now

Ten games are fully implemented, each with server-side rules, hidden information, results, rematches and XP:

| Zone | Game | Highlights |
|---|---|---|
| ❤️ Love | **Truth or Dare** | Romantic deck, plus 🌑 *Midnight* (dark-romance mood) and 🌶️ *Spicy 18+* decks that turn on **only if both players opt in**. Partner confirms completion, 3 skips each, custom cards |
| ❤️ Love | **Would You Rather?** | Secret picks revealed together, % sync score, completed rounds saved |
| ❤️ Love | **Who Knows Whom Better?** | Subject answers, partner predicts, roles reverse halfway |
| 🎮 Arcade | **Tic Tac Toe** | Win/draw detection, alternating first player, series scoreboard |
| 🎮 Arcade | **Rock Paper Scissors** | Best of three, choices hidden until both lock in |
| 🎮 Arcade | **Connect Four** | 7×6 gravity board, all four win directions, drop animation |
| 🎮 Arcade | **Reaction Race** | Random signal timing, false starts, server-bounded timing (anti-cheat) |
| 🧠 Brain | **Memory Match** | Shared board, face values never sent until flipped, keep your turn on a match |
| 🧠 Brain | **Emoji Riddles** | Fuzzy answer matching (typos OK), timed mode with a speed bonus |
| 🧠 Brain | **Word Scramble** | Race to solve, private wrong-guess feedback, hints cost points |

The other 38 games in the library are shown honestly as **"Coming soon"** and can't be launched.

### Everything else
- **Accounts:** sign up, log in, log out, forgot/reset password, profile with username, avatar and bio, change password, delete account.
- **Guests:** join from a link or a code with a nickname and avatar. A guest's session is scoped to **one room**, and a guest can turn into a full account with one tap ("Save my progress"), keeping their XP.
- **Rooms:** codes like `LA-7KQ2`, secure invite tokens (hashed in the DB), expiry, link regeneration, exactly two players, host can remove a guest, reconnect without losing the seat, and a "partner disconnected / is back" status.
- **Chat:** live messages, tap-to-react emoji, floating quick reactions on both screens, typing indicator, 300-character limit, flood and duplicate protection, report and block.
- **Progression:** XP and levels, coins, 12 achievements, a daily challenge, day streaks, notifications and match history. The **cosmetics shop** sells accessories, frames and themes only, so nothing is pay-to-win.
- **Library:** search, category filters, sorting, featured, new, recently played and favourites.
- **Feel:** a pastel design system, hand-drawn SVG art for every game, a tiny synthesised sound kit, haptics, confetti, `prefers-reduced-motion` support, keyboard focus styles and mobile-first layouts (bottom nav on phones, sidebar and docked chat on desktop).

---

## Run it locally

Requires **Node.js 22.13+** (it uses the built-in `node:sqlite` driver, so there's no database to install).

```bash
npm install
npm run dev          # http://localhost:3000  (SQLite file in ./data)
```

To test multiplayer on one computer, open the app in a normal window and a private/incognito window, which act as two different players. To test on your phone, use your computer's LAN IP.

To develop against Postgres instead: `DATABASE_URL=postgres://... npm run dev`.

### Environment variables
See [`.env.example`](.env.example). All of them are optional locally.

| Variable | Purpose |
|---|---|
| `DATABASE_URL` | Postgres connection string. Empty means SQLite (`SQLITE_PATH`) |
| `NODE_ENV` | `production` turns on Secure cookies |
| `APP_URL` | Public URL for invite/reset links (Render's `RENDER_EXTERNAL_URL` is used automatically) |
| `ALLOWED_ORIGINS` | Extra origins allowed to connect (custom domains) |
| `RESEND_API_KEY`, `MAIL_FROM` | Real password-reset emails |
| `ROOM_LIFETIME_HOURS`, `ROOM_IDLE_CLOSE_MINUTES` | Room expiry rules (default 24 h / 120 min) |

### Email (password reset)
With a free [Resend](https://resend.com) API key set as `RESEND_API_KEY`, reset links are emailed. Without one, the reset link is printed in the **server log** (Render → your service → Logs), and the person still sees the same "check your inbox" message. This is deliberate: nobody can use the reset form to find out which emails have accounts.

---

## Architecture

```
Browser (vanilla ES modules, no build step)          Node 22 server (one process)
┌──────────────────────────────────────────┐        ┌───────────────────────────────────────────┐
│ router · views · game renderers          │  HTTPS │ REST API (auth, rooms, profile, shop)      │
│ RoomSocket (auto-reconnect, action acks) │◀──────▶│ WebSocket hub: presence, chat, reactions   │
└──────────────────────────────────────────┘   WSS  │ Game engine: WAITING→READY→STARTING→       │
                                                    │   PLAYING→COMPLETED→REMATCH                │
                                                    │ 10 game modules (pure rules, no I/O)       │
                                                    │ Progress: XP, coins, achievements          │
                                                    └──────────────┬────────────────────────────┘
                                                                   │ portable SQL
                                                     PostgreSQL (Render/Neon) or SQLite (local)
```

- **Server-authoritative.** Clients only send *intents* (`{type:'place', cell:4}`). The server validates turns and moves, computes winners and scores, and decides what each player may see. A player's view never contains hidden data: the opponent's RPS pick, unflipped memory cards, riddle answers before the reveal, or the reaction-race signal time.
- **Every action has an id** (`aid`), so double taps and network retries are applied exactly once.
- **State survives refreshes and restarts.** Live room and match state is saved to the database (debounced), and timers are stored as absolute deadlines. Realtime games pause while a player is offline and resume when both are back.
- **Rewards come from server stats only.** XP, achievements and daily challenges never trust anything the client says.
- **Zero-build frontend.** Plain ES modules are served pre-compressed (Brotli/gzip) with ETags, so cold starts on Render's free tier stay fast.
- **Dependencies:** `ws` (WebSockets) and `zod` (validation). Postgres access uses a small built-in client (`server/db/pgwire.js`, supporting TLS and SCRAM-SHA-256), so there are no native modules to compile.

### Adding a game
1. Create `server/games/<id>.js` following the contract in [`server/games/shared.js`](server/games/shared.js): `init`, `action`, `view`, `result`, and optionally timers and pause handling.
2. Register it in `server/games/index.js`.
3. Create `public/js/games/<id>.js` (a renderer with `update(match)`) and register it in `public/js/games/index.js`.
4. Set `live: true` (plus `rules`) for the game in `public/js/shared/catalog.js`.

The room, chat, lifecycle, rematch, scoreboard, reconnect and rewards systems all work for the new game automatically.

### Database
The migrations in `server/db/migrations` run automatically on boot and work on both PostgreSQL and SQLite. The tables are `users`, `profiles`, `sessions`, `password_resets`, `rooms`, `room_members`, `room_invitations`, `games`, `matches`, `game_events` (audit log of every accepted move), `chat_messages`, `player_progress`, `achievements`, `user_achievements`, `favourites`, `notifications`, `custom_questions`, `reports` and `blocks`, with foreign keys, cascades, unique constraints and indexes.

> **About Row-Level Security:** the original brief assumed Supabase, where browsers query the database directly and RLS is the only protection. Here, browsers never touch the database. Every read and write goes through server code that checks the session, the room membership (guests are scoped to a single room), and the game rules. The database isn't exposed publicly at all (`ipAllowList: []` in `render.yaml`).

### Security checklist
- Passwords hashed with scrypt (async, so the game loop never blocks). Login timing is equalised for unknown emails.
- Sessions use random 256-bit tokens, stored **hashed** in the DB, in `HttpOnly; SameSite=Lax; Secure` cookies.
- Invite tokens are hashed, expire with the room, and older links are revoked when a new one is made.
- Rate limits cover signup, login (per IP and per account), password reset, room creation, **room-code guessing** (12 per 10 min per IP, with ~920k possible codes), guest creation, chat, reactions, WebSocket messages and connections.
- Origin checks on API writes and WebSocket upgrades. A strict CSP, `X-Frame-Options: DENY`, `nosniff`.
- All input is validated with Zod, on HTTP and WebSocket. Chat is rendered as text, never HTML.
- The client IP is read from Cloudflare's `True-Client-IP` on Render, because Render appends to `X-Forwarded-For` and the first entry of that header can be spoofed.

---

## Tests

```bash
npm test                 # game rules + full two-player multiplayer + account flows (SQLite)
DATABASE_URL=postgres://... npm test   # same suite against Postgres
```

- `test/games.test.js`: rules for all 10 games (win/draw detection, hidden info never leaking, timing anti-cheat, consent-gated decks).
- `test/multiplayer.test.js`: the **complete acceptance scenario** over real HTTP and WebSocket. Covers register → create room → guest joins from the invite → chat and reactions → Tic Tac Toe → result → same scoreboard on both sides → rematch → reconnect mid-game → third player blocked → expired invite rejected → code brute force rate-limited → room-code collisions.
- `test/account.test.js`: password reset, guest upgrade, shop (no overspending), favourites, spicy deck only with mutual consent, realtime pause/resume on disconnect, account deletion.
- `test/browser/*.py`: Playwright runs with **two phones** playing all 10 games through the real UI in Chrome. Checks for console errors and horizontal overflow at every step (`npm run test:browser` with the server running).

---

## Notes on the original brief
The brief asked for Next.js + Supabase + Vercel. Since this project is hosted on **Render**, it's built as one Node service that owns the realtime layer and the database. That's the natural shape for persistent WebSockets and server-authoritative games on Render. In detail:
- **Realtime:** a WebSocket hub in the same process as the game engine, instead of Supabase Realtime and Edge Functions. Moves are validated where the state lives, with no extra network hop.
- **Auth:** first-party sessions plus room-scoped guest identities, in place of Supabase anonymous auth.
- **Frontend:** framework-free ES modules styled with a custom CSS design system, rather than React, Tailwind and Framer Motion. This keeps the bundle tiny and the free-tier cold starts fast. Icons are hand-drawn in the Lucide style.
- **Scale:** one instance holds live rooms in memory. That's plenty for a couples app on one Render service. To run several instances, move rooms and rate limits to Redis / Render Key Value.

## Roadmap (from the brief)
Shared virtual pet · daily mystery box · custom quiz & question creator · date-night activity generator · more avatar collections & themes · shared couple stats · seasonal events · the remaining 38 games (Draw & Guess and Chess are next in line).

## License
MIT
