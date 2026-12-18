# SAJAG · सजग

**SAJAG** (सजग, *sajag*: "alert, watchful, wide awake") is a browser-based 3D third-person game that teaches children aged 8–16 cybersecurity and digital well-being by letting them live through it: at home, at school, and (with a companion extension) in their real browser.

The word means the same thing in Hindi, Marathi and Bengali, so it reads naturally to a large share of Indian families. It replaces the working title "NovaTech".

## The world

| Place | What happens there |
|---|---|
| **Gruham** (the family home) | Explore the house; talk to Maa, Papa, Didi and Dadaji; use the family computer (SajagOS: practice email inbox, a browser full of fake prize pop-ups and download ads, a notebook, helpline numbers). Home missions unlock as school chapters are finished, and they have consequences: fail the KYC call mission and Maa gets scammed, fall for a "free game" and the PC is locked by ransomware until you replay it. |
| **Shri Ram Vidyalaya** (school campus) | Classrooms, computer lab, library, science lab, reception, corridors, playground, auditorium, teachers' room, cafeteria, garden. **24 chapters** taught by named teachers: phishing, passwords, cyberbullying, privacy, digital footprint, social engineering, misinformation, responsible AI, online fraud, healthy screen habits and more. Chapters are missions with six challenge engines (spot-the-scam with clickable red flags, privacy toggles, branching chats, a live password lab, dilemmas, a screen-time planner), not quizzes. |
| **Data Center** (parent area) | A locked building guarded by the AI **KAVACH**. Opens only with the parent's Data Center password (separate from the login) or, optionally, a fingerprint/face unlock (WebAuthn). Shows the cyber-safety score, skill-by-skill mastery, learning gaps, strengths, recommendations, a list of mistakes, well-being (minutes played, late-night sessions), and the companion extension's devices and drill results. Locks after 15 minutes or when the parent walks out. |

Story: the child joins the school's *Cyber Prahari Club* and keeps running into the tricks of *Chhalia*, a trickster who is behind every scam call, fake offer and rumour in the game.

## Languages

English, Hindi, Bengali, Marathi, Telugu and Tamil. Switch any time from the landing page, Settings or the in-game menu.
Fully translated: the website, menus, HUD, buttons, skill names and all 24 chapter and home-mission titles.
**Not yet translated:** chapter dialogue and challenge text are in English (written in simple Indian English). The content model already holds per-language strings (`loc()`), so translations can be added chapter by chapter without code changes.

## Architecture

```
packages/shared     TypeScript shared by everything: types, i18n, all chapter content,
                    the deterministic Assessment Engine (scoring.ts, report.ts), password checker
apps/web            React 18 + Vite + Three.js game and website
apps/server         Express + PostgreSQL API (auth, players, progress, Data Center, extension, AI)
apps/extension      Manifest V3 companion extension (plain JS, no build step)
```

- **Assessment Engine** (`packages/shared/src/scoring.ts`): deterministic and AI-free. Every decision a child makes becomes an event tagged with a skill and difficulty. Skill scores weight events by difficulty and recency (decay 0.93 per newer event); real-browser drills from the extension count 1.5×; spotting red flags earns partial credit. Bands: needs support < 50 ≤ developing < 75 ≤ proficient < 90 ≤ expert. A gap is a skill under 60 with at least 2 events, or 3 wrong in a row. The server and the offline mode run the same code, so reports always match.
- **AI is optional.** With `ANTHROPIC_API_KEY` set, "Ask a teacher" and "Explain this" get AI answers (age-aware, safety-prompted, rate-limited, never sent the child's name). Without a key, built-in answers are used. Gameplay and scoring never depend on AI.
- **Security and privacy:** bcrypt password hashes; JWT in an httpOnly, SameSite cookie; separate short-lived Data Center token (`x-vault-token`); rate-limited login and vault unlock; zod validation on every route; WebAuthn for biometrics. The password lab checks strength in the browser and never stores or sends what the child types. The extension never records passwords, payment details, messages, URLs or page content; it logs only which practice drill was shown and what the child did with it, and needs parental consent and a parent-issued pairing code.
- **Offline / standalone mode:** if the API is unreachable the web app runs entirely in the browser (accounts and progress in localStorage, PBKDF2-hashed passwords, the same report builder). `npm run build:standalone -w @sajag/web` builds a static version that always uses this mode.

## Run it locally

Requirements: Node 20+ (22 recommended), PostgreSQL 14+.

```bash
npm install

# 1. Database
createuser sajag --pwprompt          # or use any existing role
createdb -O sajag sajag
cp apps/server/.env.example apps/server/.env    # then edit DATABASE_URL and JWT_SECRET
npm run db:migrate

# 2. API (port 8787)
npm run dev:server

# 3. Game + website (port 5173, proxies /api to 8787)
npm run dev:web
```

Open http://localhost:5173, create a family account, add a child profile and press Play.
Set the Data Center password in **Settings › Parent area**, then walk into the Data Center (west of the house) to see the dashboard.

Controls: WASD/arrows to move, Shift to run, Space to jump, E to interact, drag to look, scroll to zoom, M for missions, Esc for the menu. Touch devices get an on-screen joystick.

### Production

```bash
npm run build                          # builds apps/web/dist
NODE_ENV=production npm start -w @sajag/server   # serves the API and apps/web/dist on one port
```
In production set a strong `JWT_SECRET`, `WEB_ORIGIN`, `RP_ID`/`RP_ORIGIN` for your domain, serve over HTTPS, and set `TRUST_PROXY=1` behind a reverse proxy.

### Companion extension

Load `apps/extension` unpacked from `chrome://extensions` (Developer mode). A parent creates a pairing code in the Data Center (**Pair a browser**), and the child's browser enters it in the extension popup after the consent screen. See `apps/extension/README.md` for the drills and the privacy rules.

## Deployment

- **Web app** on Vercel: https://sajag-zeta.vercel.app. It is a static build of `apps/web` (`npm run build -w @sajag/web`, then deploy `apps/web/dist` together with `apps/web/vercel.json`).
- **Everything on Vercel** (project `sajag-game`, https://sajag-game.vercel.app): the build runs `npm run build -w @sajag/web && node apps/server/scripts/vercel-output.mjs`, which writes Vercel's Build Output: the game as static files and the whole API as one Node function at `/api/*` (same site, so the session cookie stays first-party). Migrations run on the function's first request.
- **Database:** Neon Postgres from the Vercel Marketplace, connected to the project (it sets `DATABASE_URL`).
- Vercel variables: `NODE_ENV=production`, `JWT_SECRET` (random, 48 bytes), `WEB_ORIGIN` / `RP_ORIGIN` = the site URL, `RP_ID` = its host name, `TRUST_PROXY=1`. Set `TOKENHARBOR_API_KEY` (optional `TOKENHARBOR_MODEL`), `GEMINI_API_KEY` (optional `GEMINI_MODEL`) or `ANTHROPIC_API_KEY` to switch on AI.
- If the server can't be reached, the web app falls back to on-device storage (offline mode).

## Tests

```bash
npm run typecheck
npm test     # server API tests (needs a Postgres it can create a throwaway DB in) and extension tests
```

## Known limitations

- Visuals are procedural (built from code, no artist assets): clean and readable, but not AAA. Low/medium/high quality settings keep it smooth on school computers and phones.
- Dialogue and challenge text are English-only for now (see Languages).
- Biometric unlock needs the server mode and a browser with a platform authenticator.
- Helpline references (1930, cybercrime.gov.in, 1098) are correct for India at the time of writing; check them before release.
