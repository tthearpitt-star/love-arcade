# 💋 LOVE ARCADE

**An 18+ game night for two: steamy After Dark games and turn-based Spell Duel wizard battles.**

**▶ Live: https://love-arcade-3c8l.onrender.com** (free tier: the first visit after a quiet spell takes ~1 minute to wake up)

A real-time arcade for adult couples. One person opens a private room and sends an invite link; their partner joins from any phone as a guest, and the two of them chat, react and play live. The server referees every game, so nobody can fake a win. The whole app sits behind an 18+ entry check, and every After Dark game also needs **both** players to opt in, every room.

<p>
  <img src="docs/screenshots/landing.jpg" width="200" alt="Landing page">
  <img src="docs/screenshots/spell-duel.jpg" width="200" alt="Spell Duel: a Frost Bolt flying across the arena">
  <img src="docs/screenshots/spell-duel-hub.jpg" width="200" alt="Spell Duel hub with the villain campaign">
  <img src="docs/screenshots/after-dark.jpg" width="200" alt="Truth or Dare: After Dark card">
</p>
<p>
  <img src="docs/screenshots/desktop-home.jpg" width="820" alt="Desktop home">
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

## The games

### 🪄 Spell Duel (new)
Turn-based wizard battles. Each round both wizards **secretly pick one spell**, then they clash: guards first (Shield, Mirror, Counterspell), then support spells, then attacks and curses, then Channel and the end-of-round effects.
- **16 spells**: Fireball, Frost Bolt, Lightning (pierces shields), Arcane Missiles (can't be mirrored), Meteor, Soul Drain, Venom, Hex, Charm (they lose a turn), Shield, Mirror, Counterspell, Heal, Empower, Stone Skin, Purify, plus Channel for extra mana.
- **6 wizard classes**, each with a passive and an **ultimate** that charges every round (faster when you take big hits): Ember Witch 🌋 Inferno, Frost Queen 🌨️ Blizzard, Storm Caller 🌩️ Thunderstorm, Shadow Siren 💋 Kiss of Death, Wild Druid 🌸 Rebirth, Arcane Knight ⚔️ Judgement.
- **Customize your wizard**: pick 6 spells for your spellbook, robe, aura and skin colours, hat, staff and name. Your wizard is drawn as SVG and saved on your phone.
- **6 battlefields** with their own rules: Moonlit Garden, Volcano Core (fire +25%, scorching heat), Frozen Lake, Storm Peak (random lightning strikes), Haunted Crypt and the Neon Velvet Club.
- **Play a robot or a villain** right on your phone, with no server round-trips: quick duels at four difficulties, or a **campaign of 6 villains** (Grimble the Goblin Hexer up to Seraphine, the Velvet Siren). Each villain has its own class, map, spellbook, look, taunts and difficulty, and beating one unlocks a hat or staff. The robot looks one round ahead, models what you're likely to cast, and its skill sets how sharp that model is and how often it slips up.
- **Duel your partner online** from any room: both pick a wizard, then play secret-pick rounds with a 45-second clock that pauses if someone drops.
- Balanced with thousands of robot-vs-robot simulations: every class wins roughly 40-57% of equal-skill matchups, and the sharpest robot beats the weakest almost every time.

### 🔥 After Dark (18+)
Truth or Dare: After Dark (spicy / wild / both) · Fantasy Match (swipe yes / maybe / no; only mutual answers are revealed) · Strip Spinner · Spicy Dice · Never Have I Ever: After Dark · Would You Rather: After Dark · Most Likely To: After Dark.

**Locked until both players confirm they're 18+ and opt in.** The server refuses to start these games otherwise. Bold and steamy, never graphic; everything can be skipped. After every match the loser gets a playful forfeit.

### Everything else
- **Accounts:** sign up, log in, log out, forgot/reset password, profile with username, avatar and bio, change password, delete account.
- **Guests:** join from a link or a code with a nickname and avatar. A guest's session is scoped to **one room**, and a guest can turn into a full account with one tap ("Save my progress"), keeping their XP.
- **Rooms:** codes like `LA-7KQ2`, secure invite tokens (hashed in the DB), expiry, link regeneration, exactly two players, host can remove a guest, reconnect without losing the seat, and a "partner disconnected / is back" status.
- **Chat:** live messages, tap-to-react emoji, floating quick reactions on both screens, typing indicator, 300-character limit, flood and duplicate protection, report and block.
- **Progression:** XP and levels, coins, 11 achievements (including Spell Duel ones like Archmage and Untouchable), a daily challenge, day streaks, notifications and match history. The **cosmetics shop** sells accessories, frames and themes only, so nothing is pay-to-win.
- **Library & picker:** an After Dark page with a consent note, game detail pages and favourites. The in-room picker shows Spell Duel up top, the After Dark games below and a 🎲 Surprise me button.
- **Feel:** a *dark neon night* design (near-black purple with glowing hot-pink and violet neon, Unbounded + Outfit type and a Monoton neon sign) with a neon sweep between pages, a floating dock on phones (sidebar and docked chat on desktop), spring animations, a tiny synthesised sound kit (no audio files), haptics, confetti, `prefers-reduced-motion` support and keyboard focus styles.
- **Small phones & low-end devices:** in a game the header shrinks to a slim bar and play areas are sized by screen *height* too, so every game fits a 360×640 phone; **Lite mode** (auto-enabled on low-memory / ≤4-core / data-saver devices, or switch it in Settings or the room menu) drops blur, glow and decorative animations, skips the page sweep and plays duel rounds faster.
- **Phone-first:** installable app (manifest, PNG + maskable icons, iOS home-screen support, "Install" card), a service worker that precaches the whole app as one versioned snapshot so it opens instantly even while the free server wakes up (with a friendly "waking up" note and an "update ready" prompt after deploys), the screen stays awake during games, chat and reactions move into the header in-game so nothing covers the board, a Ready/Start dock in the lobby, a keyboard-safe chat sheet, no double-tap zoom delay and no pull-to-refresh mid-game.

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
                                                    │ 8 game modules (pure rules, no I/O)        │
                                                    │ Progress: XP, coins, achievements          │
                                                    └──────────────┬────────────────────────────┘
                                                                   │ portable SQL
                                                     PostgreSQL (Render/Neon) or SQLite (local)
```

- **Server-authoritative.** Clients only send *intents* (`{type:'place', cell:4}`). The server validates turns and moves, computes winners and scores, and decides what each player may see. A player's view never contains hidden data: your rival's spell before the clash, or your partner's Fantasy Match answers (a 'no' is never revealed).
- **Every action has an id** (`aid`), so double taps and network retries are applied exactly once.
- **State survives refreshes and restarts.** Live room and match state is saved to the database (debounced), and timers are stored as absolute deadlines. Realtime games pause while a player is offline and resume when both are back.
- **Rewards come from server stats only.** XP, achievements and daily challenges never trust anything the client says.
- **Zero-build frontend.** Plain ES modules are served pre-compressed (Brotli/gzip) with ETags, so cold starts on Render's free tier stay fast.
- **Dependencies:** `ws` (WebSockets) and `zod` (validation). Postgres access uses a small built-in client (`server/db/pgwire.js`, supporting TLS and SCRAM-SHA-256), so there are no native modules to compile.

### Adding a game
The choice and 'most likely to' games are built from reusable **kits** in [`server/games/kits.js`](server/games/kits.js), so a new question game is often just new content plus one line. Spell Duel's rules live in [`public/js/shared/spellduel.js`](public/js/shared/spellduel.js), shared by the server (online duels) and the browser (robot duels).

1. Create `server/games/<id>.js` following the contract in [`server/games/shared.js`](server/games/shared.js): `init`, `action`, `view`, `result`, and optionally timers, pause handling, and `stream` for high-frequency deltas such as drawing strokes.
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

- `test/spellduel.test.js`: Spell Duel rules (shields, piercing, mirrors, counterspells, charm, ultimates, costs and map rules), build sanitising (clients can't buy extra health), robot duels that always finish and where the sharper robot wins, and the online prep, secret pick, clash and result flow, including timeouts and pausing.
- `test/afterdark.test.js`: the 18+ gate on the server and every After Dark game's rules, including secrets staying secret.
- `test/multiplayer.test.js`: the **complete acceptance scenario** over real HTTP and WebSocket. Covers register → create room → guest joins from the invite → chat and reactions → an online Spell Duel → result → same scoreboard on both sides → rematch → reconnect mid-game → third player blocked → expired invite rejected → code brute force rate-limited → room-code collisions.
- `test/account.test.js`: password reset, guest upgrade, shop (no overspending), favourites, 18+ games only with mutual consent, duel clock pause and resume on disconnect, account deletion.
- `test/browser/*.py`: Playwright runs with **two phones** in Chrome (default 360×640; set `VIEWPORT` and `LITE=1` for a low-end phone). `neon.py` walks the whole journey: the 18+ gate, landing, sign-up, the duel hub and customizer, two full robot duels, then a room where the phones play an online Spell Duel to the end and an After Dark game. `smoke_games.py` starts every game and plays its first move, `pages.py` covers profile, shop and guest upgrade, and `pwa.py` checks installability, the offline shell, the waking-up note and the update prompt. Every step checks for console errors, anything poking past the screen edge and game screens that don't fit.

---

## Notes on the original brief
The brief asked for Next.js + Supabase + Vercel. Since this project is hosted on **Render**, it's built as one Node service that owns the realtime layer and the database. That's the natural shape for persistent WebSockets and server-authoritative games on Render. In detail:
- **Realtime:** a WebSocket hub in the same process as the game engine, instead of Supabase Realtime and Edge Functions. Moves are validated where the state lives, with no extra network hop.
- **Auth:** first-party sessions plus room-scoped guest identities, in place of Supabase anonymous auth.
- **Frontend:** framework-free ES modules styled with a custom CSS design system, rather than React, Tailwind and Framer Motion. This keeps the bundle tiny and the free-tier cold starts fast. Icons are hand-drawn in the Lucide style.
- **Scale:** one instance holds live rooms in memory. That's plenty for a couples app on one Render service. To run several instances, move rooms and rate limits to Redis / Render Key Value.

## Roadmap (from the brief)
More villains and spells · a ranked duel ladder · shared couple stats page · seasonal events · more After Dark decks.

## License
MIT
