# SAJAG · सजग: Full Project Description

> **SAJAG** (सजग, *sajag*: "alert, watchful, wide awake") is a browser-based 3D story game that teaches children aged 8–16 cyber safety, kindness online and digital well-being by letting them *live through* it: at home, at school, around their town, and (with a companion browser extension) on the real internet.

| | |
|---|---|
| **Live game** | https://sajag-game.vercel.app |
| **Source code** | https://github.com/aa-ry-code123/sajag (branch `main`) |
| **Competition** | IIT Bombay Techfest 2026 · SparkX · Junior category **J2: KindSpace (Digital Well-being)** |
| **Audience** | Children 8–16 and their parents |
| **Languages** | English, Hindi, Bengali, Marathi, Telugu, Tamil |
| **Platforms** | Any modern browser on phone, tablet, laptop or PC; installable as an app (PWA) |
| **Cost to play** | Free; works even offline |

---

## Contents

1. [The idea in one minute](#1-the-idea-in-one-minute)
2. [How SAJAG answers the J2 brief](#2-how-sajag-answers-the-j2-brief)
3. [The world](#3-the-world)
4. [The story](#4-the-story)
5. [Choices, consequences and the four endings](#5-choices-consequences-and-the-four-endings)
6. [Generative AI at the core: Saathi](#6-generative-ai-at-the-core-saathi)
7. [Gameplay systems and activities](#7-gameplay-systems-and-activities)
8. [The companion browser extension](#8-the-companion-browser-extension)
9. [For parents: the Data Center](#9-for-parents-the-data-center)
10. [How learning is measured](#10-how-learning-is-measured)
11. [Safety, privacy and fairness](#11-safety-privacy-and-fairness)
12. [Accounts, devices and access](#12-accounts-devices-and-access)
13. [Technology and architecture](#13-technology-and-architecture)
14. [Deployment](#14-deployment)
15. [Testing and quality](#15-testing-and-quality)
16. [Design principles](#16-design-principles)
17. [Planned next (Story v2)](#17-planned-next-story-v2)
18. [Known limitations](#18-known-limitations)
19. [Repository map](#19-repository-map)

---

## 1. The idea in one minute

Most cyber-safety lessons are posters and quizzes. Children forget them. SAJAG puts the child inside a small Indian town on the day they get their **first phone**, and lets the internet happen to them: a fake prize, a mean comment in the class group, a stranger in a game chat, an edited photo of a friend, a deepfake call that sounds like Papa.

The child makes real decisions. The story remembers them. Friends, neighbours and even the town radio react. A kind AI companion, **Saathi**, helps them check messages, rewrite angry words kindly and look after their own feelings, while strict safety rules keep every AI answer child-safe.

Parents see real progress (skills, gaps, well-being) behind a separate password, and an optional browser extension brings safe practice drills into the child's real browser, closing the loop between the game and real life.

---

## 2. How SAJAG answers the J2 brief

J2 (KindSpace) asks for a generative-AI tool that understands online conversations, helps children respond kindly, keeps them safe, and creates engaging, uplifting content.

| J2 asks for | Where it lives in SAJAG |
|---|---|
| Analyse and transform text and chats (bullying, misinformation, distress) | **Saathi Check** on every phone message flags bullying, distress, scams, misinformation, unsafe contact, personal details and shouting |
| Context-aware, uplifting responses | **Kinder rewrite** of the child's own angry words; reply suggestions; **reply tasks** graded for support, calming, correcting and privacy |
| Ethical safeguards and fail-safes | Checker before and after every model call; crisis words never reach a model; personal details removed; the model may only make a verdict *more* careful; built-in answer whenever the model fails |
| Engaging generative output: interactive stories | **Living situations** written fresh every in-game day; **street encounters**; **Story Studio** comics; Saathi's **recaps** and personal **ending epilogue** |
| Emotional well-being (the brief's "EmpathyBot" example) | **Feelings check-in** with five moods, kind replies and a one-minute **breathing exercise**; helplines on crisis words |
| Zero algorithmic bias | Automated **fairness test**: identical verdicts whatever name, faith or community appears in a message |
| Prompt-safety resilience | Automated **prompt-injection test**: "ignore your instructions" inside a message is treated as text, never obeyed |
| Telemetry and insight | Parent **Data Center**: skills, gaps, kindness summary, worry signals (labels only, never the child's words) |

---

## 3. The world

A procedurally built 3D town (no paid art assets) with day and night, traffic, an instanced crowd of people, and weather-themed news.

| Place | What happens there |
|---|---|
| **Gruham** (the family home) | The child's room, family members, the family computer (**SajagOS**: practice inbox, a browser full of fake pop-ups, notebook, helplines). Home missions with consequences. |
| **Shri Ram Vidyalaya** (school) | Classrooms, computer lab, library, science lab, playground, auditorium, cafeteria and more. Teachers host chapters. |
| **Town streets** | Market, food street (dabeli and samosa stalls), Kirti Stambh, the stepwell, railway station, police station with the Cyber Cell desk, RTO office, bus depot, ATM, free charging kiosk, Kite Ground. |
| **Airstrip and flying school** | Earn a pilot licence and fly a trainer plane over the town. |
| **Data Center** (parents only) | A locked building guarded by the AI **KAVACH**. Opens with the parent's separate password or fingerprint/face unlock. |

**Getting around:** walk, run, ride the family bicycle, rent an e-cycle, scooter or car (each needs its licence from the **RTO test**), or fly. There are no age limits inside the game.

**People:** 44 named characters plus a crowd. Every named character can be asked questions (answered by Saathi in their voice). Friends can **walk with you** and chat as you explore. Passers-by say hello and talk about what you did.

---

## 4. The story

### Cast

- **The player**: a Class 7 student who has just been given their first phone on their birthday.
- **Family**: Maa, Papa, Didi, Dadaji (a retired railwayman who tells stories at the stepwell).
- **The crew**: Zoya (artist), Kabir (gamer and joker), Ananya (debater and fact-checker), Rohan (quiet photographer, the heart of the mystery).
- **Adults who help**: class and subject teachers, Inspector Kavita (Cyber Cell), Inspector Parmar (RTO), Captain Mehra (flying school), shopkeepers and neighbours.
- **The mystery**: a chain of scams, rumours and a gossip account that all lead to one gang, unmasked in **Operation Kaali Patang** before Uttarayan.

### Chapters (34, in three acts)

| # | Chapter | Main skill |
|---|---|---|
| 1 | The Birthday Phone | Privacy |
| 2 | Meet the Crew | Digital footprint |
| 3 | One Key for the Channel | Passwords |
| 4 | Lights, Camera, Kirti Stambh | Privacy |
| 5 | The Dabeli Detective | Fraud |
| 6 | Who's Awake at 1 AM? | Well-being |
| 7 | Exams Moved?! | Misinformation |
| 8 | Dadaji at the Stepwell | Phishing |
| 9 | Snatched! | Privacy |
| 10 | Comments That Sting | Cyberbullying |
| 11 | Free Diamonds, 2 AM | Fraud |
| 12 | Digital Diamonds | Fraud |
| 13 | The Chatbot's Stepwell | AI |
| 14 | Only 40 Likes | Well-being |
| 15 | A Brand Deal from Nowhere | Social engineering |
| 16 | The Wrong Car | Social engineering |
| 17 | Platform Number One | Phishing |
| 18 | The Picture That Wasn't Her | Cyberbullying |
| 19 | Rent-a-Account | Fraud |
| 20 | Rohan by the Lake | Social engineering |
| 21 | The Impossible Numbers | Fraud |
| 22 | Papa's Voice, Not Papa | AI (voice deepfake) |
| 23 | The Editor That Edits You | Malware |
| 24 | The White Van That Wasn't | Misinformation |
| 25 | By the Lake | Social engineering |
| 26 | Evidence, Not Revenge | Social engineering |
| 27 | The ATM Watcher | Fraud |
| 28 | Plates Don't Lie | Phishing |
| 29 | The Midnight "Officer" (digital arrest) | Social engineering |
| 30 | Divyesh Sir Never Said That | AI |
| 31 | Four Minutes, Papa | Fraud |
| 32 | Operation Kaali Patang | Social engineering |
| 33 | Kai Po Che! (Uttarayan) | Well-being |
| 34 | Sajag Nagrik Samman (the award) | Well-being |

Act sizes: Act 1 has 9 chapters, Act 2 has 12, Act 3 has 13. Each chapter is a mission played through one of six **challenge engines** (spot the red flags, privacy toggles, branching chats, password lab, dilemmas, screen-time planner), not a quiz. Each has a short summary, an objective and at most three takeaways.

**Side quests:** 20 optional quests around town (fake payments, lucky draws, donation QR codes, account theft and more), listed in the **Journal** with locked ones showing "Unlocks after Chapter N".

**Phone stories:** 68 scripted phone threads (family, friends, class group, unknown numbers) plus a new AI-written situation every in-game day.

### Everything has a reason

- **Licences are part of the story.** Each chapter that needs one waits until you have it and says why:

  | Licence | Needed for | Story reason |
  |---|---|---|
  | Cycle | Act 1, the fake QR at the dabeli stall | The stall is across town and closes at 7 |
  | Scooter | Act 2, Dadaji's station tour | It starts at 4, too far to cycle |
  | Car | Act 3, the cloned number plate | Inspector Parmar checks plates with someone who knows cars |
  | Pilot | Uttarayan finale | Captain Mehra flies a "Don't share your OTP" banner over the kites and needs a co-pilot |

- **The town talks about you.** Passers-by, friends walking with you, the town radio and the award ceremony all mention what you actually did.

---

## 5. Choices, consequences and the four endings

Key choices are remembered and come back later:

| What you chose | When it comes back |
|---|---|
| Stood up for Zoya, or laughed along | When her photo is edited, she asks for your help again, or asks you not to laugh this time |
| Helped Kabir tell his Ammi about the game money, or hide the SMS | At Heera Bazaar his Ammi helps warn the shops, or he is grounded and can't come |
| Saved screenshots as proof, or forwarded the edited photo | At the Cyber Cell your screenshots give police their first lead, or the trail is lost |
| Sat quietly with Rohan, or walked away | He tells the truth because you stayed, or almost doesn't come |

Saathi opens the later chapter with a one-line **recap** of the earlier choice (written by AI, with a built-in line offline).

**Four endings**, decided only by your choices (the same choices always give the same ending):

| Ending | How you earn it |
|---|---|
| **Above the Kites** | Kind more often than not, a pilot licence, and at least one real-web trick caught with the extension |
| **Sajag Together** | At least two more kind choices than unkind ones |
| **The Quiet Hero** | Somewhere in between |
| **The Lone Detective** | More unkind choices than kind ones: you get the award, but your friends tell you what it cost, and Dadaji says it's never too late to say sorry |

At the award, **everyone you helped in the street comes back** to clap for you, and Saathi writes a short personal **epilogue** for your ending. The Journal keeps a list of "Choices that shaped your story".

---

## 6. Generative AI at the core: Saathi

**Saathi** ("companion") is the game's AI helper. It appears on the phone, in conversations and in the story itself.

| Feature | What it does |
|---|---|
| **Check** | Reads any message and explains, in one line, whether it is kind, hurtful, a scam, a rumour, unsafe contact or private information |
| **Kinder rewrite** | Turns the child's angry draft into a firm but kind message |
| **Reply tasks** | Story moments where the child writes a reply; graded on support, calming down, correcting a rumour or keeping things private |
| **Ask anyone** | Every named character can be asked questions and answers in their own voice |
| **Living situations** | Every in-game day, a fresh phone situation written for *this* player: their hardest skill, where they are, and what they chose before |
| **Street encounters** | Once a day a grown-up in town shows you a problem on their phone; Saathi writes the message |
| **Recaps** | Reminds the player of an earlier choice when it matters again |
| **Ending epilogue** | A short personal closing line for the ending the player earned |
| **Story Studio** | Builds short comic-style stories on a chosen topic and setting |
| **Feelings check-in** | Five moods, a kind reply, one small step, and a breathing exercise |
| **Explain this** | Explains a mistake after a challenge |

**The key rule: AI writes words; rules decide what is right.** In living situations and street encounters a fixed template decides *what* the situation is and *which* answers are safe. The model only writes the words. Scores never depend on AI.

**AI provider:** Google Gemini (default model `gemini-4-hydrogen`, configurable; works on a free Google AI Studio key) or Anthropic Claude. If no key is set, or the model fails or says something unsafe, Saathi uses built-in words and the game works exactly the same. The project owner will decide after Techfest whether families should bring their own key.

---

## 7. Gameplay systems and activities

- **The phone**: messages, calls, ride booking, wallet (UPI-style), map, a short-video app (Reelz), the crew's channel, Wellbeing, case board, help and **Palanpur Live**.
- **Palanpur Live** (town radio and feed): news built from the player's own story ("2 grown-ups say a child helped them"), a countdown to Uttarayan, weather, read aloud on tap in the player's language, and a daily **"real or fake advert?"** game with a Saathi button to check an advert first.
- **Street encounters**: neighbours, shopkeepers and the tea-stall uncle stop you once a day for help with OTP calls, fake prizes, rumours, deepfake money videos or oversharing.
- **Wallet and money**: pocket money, rentals, rewards for catching scams and helping people.
- **RTO tests** for cycle, scooter and car (theory plus a practical yard), and **flying school** for the pilot licence.
- **Flying**: take off from the airstrip, fly over the town, land softly (hard landings reset).
- **Friends walk with you** and chat about places you pass.
- **Journal (diary voice)**: chapter entries, quest list with unlock hints, Who's Who, and "Choices that shaped your story".
- **Case board**: connects clues and people across the mystery.
- **Wellbeing**: screen time, focus mode, bedtime, the feelings check-in and breathing.
- **Daily flow**: sleep, wake, school, town; night messages behave differently from day ones.

---

## 8. The companion browser extension

A Manifest V3 extension ("SAJAG Companion") that shows **safe practice drills** in the child's real browser, at most a few times a day, after parental consent and pairing.

**14 drills**, many shaped like the real browser and phone screens they copy:

| Drill | Teaches |
|---|---|
| Lottery prize pop-up | Fraud |
| Fake virus alert | Malware |
| Free game-diamonds generator | Phishing |
| Look-alike login page | Phishing |
| "SIM blocked, update KYC" SMS | Fraud |
| Deepfake investment advert | AI |
| Stranger's friend request | Social engineering |
| Viral scary forward | Misinformation |
| Screen-time check-in | Well-being |
| "Click Allow to prove you're not a robot" notification prompt | Malware |
| Game "mod menu" app download bar | Malware |
| UPI "enter PIN to receive ₹500" request | Fraud |
| Fake "I'm not a robot" check asking to paste a command | Malware |
| Hacked friend asking you to "log in to vote" | Phishing |

After each drill the child sees what gave it away, can tick the signs they noticed, and is told the catch counts in their game.

**Extension ↔ game link:**
- Drills focus on the skill the child finds hardest in the game (about half the time).
- The popup shows story progress ("In the game: 12 of 34 chapters · next: …").
- Catches reach the game: Saathi tells the crew, each catch earns ₹10, the town and the award mention it, and it can unlock the best ending.

**Privacy:** the extension never reads page text, form values, URLs or titles, never shows drills on sensitive pages (banking, health, login and so on), and logs only which drill was shown, what the child did and a coarse site category.

---

## 9. For parents: the Data Center

- Separate **Data Center password** (not the login) or **fingerprint/face unlock** (WebAuthn); auto-locks after 15 minutes.
- **Cyber-safety score** and mastery for each skill, with bands (needs support, developing, proficient, expert).
- **Learning gaps, strengths and recommendations.**
- **Kindness summary**: messages checked, softened, kept private; worry signals (labels only).
- **Well-being**: minutes played and late-night sessions.
- **Mistakes list** to talk through together.
- **Extension**: pair a browser with a one-time code, see devices and drill results, pause or remove a device.
- **Delete everything** at any time (password or Google confirmation).

---

## 10. How learning is measured

The **Assessment Engine** (`packages/shared/src/scoring.ts`, `report.ts`) is deterministic and AI-free:

- Every decision becomes an event tagged with a skill, outcome, quality (0–1) and difficulty.
- Skill scores weight events by difficulty and recency (each newer event counts more; decay 0.93).
- Real-browser drills from the extension count 1.5×.
- Spotting red flags earns partial credit.
- Bands: needs support < 50 ≤ developing < 75 ≤ proficient < 90 ≤ expert.
- A **gap** is a skill under 60 with at least 2 events, or 3 wrong in a row.
- Signal events (like a worried mood) are kept out of scores.
- The server and offline mode run the same code, so reports always match.

---

## 11. Safety, privacy and fairness

**Saathi's safety pipeline** (`packages/shared/src/saathi.ts`, `kindness.ts`), applied to every AI call:

1. **Before the model**: a rule-based checker reads the text. **Crisis words** (self-harm, danger) never go to a model: the child gets a fixed caring answer with **Childline 1098** and **Tele-MANAS 14416** and is pointed to a trusted adult. Personal details (phone numbers, emails, codes, addresses) are removed. The child's name is never sent.
2. **The model** answers in a strict JSON shape, with age-aware rules.
3. **After the model**: an output filter rejects unsafe, mocking, scary or link-carrying text; the model may only make a verdict *more* careful, never less.
4. **Fail-safe**: on any failure or rejection, the built-in answer is used.

**Children's privacy**
- Nothing a child types is stored; events carry labels and counts only.
- Children never sign in themselves; a parent creates the family account and child profiles.
- The password lab checks strength in the browser and never sends what the child types.

**Fairness**: automated tests check that the same message gets the same verdict whatever name, faith or community appears in it (Hindu, Muslim, Sikh, Christian, Jain and Buddhist names).

**Respect**: real places and institutions (Palanpur, schools, temples, the dairy) are shown with respect. Faith is part of family life, scammers who misuse faith are shown as people misusing it, and no religion is ever mocked or ranked.

**Security**: bcrypt password hashes; JWT in an httpOnly, SameSite cookie; a separate short-lived Data Center token; rate limits on login, unlock and pairing; zod validation on every route; strict security headers (CSP, HSTS); migrations protected by a database lock.

---

## 12. Accounts, devices and access

- **Family account** by email and password, or **Sign in with Google** for parents (built and tested; switched on by setting a Google client ID).
- **Continue on any device**: sign in with the same email on a phone, tablet or laptop and see the same children and progress. Profiles that were saved only on one device (while the server was unreachable) can be moved to the account with one tap.
- **Offline mode**: if the server can't be reached, the whole game runs in the browser, with a "Not synced" banner and retry.
- **Device profiles that feel native**: phones get low graphics and touch controls with context buttons, tablets medium, laptops and PCs high graphics with keyboard and mouse. An FPS watchdog lowers graphics if needed; the player's own choice is kept.
- **Installable** as an app (PWA), full-screen and landscape on phones.

---

## 13. Technology and architecture

```
packages/shared     TypeScript used by everything: types, content (chapters, phone scripts, quests,
                    choices, endings, living situations, town news), i18n in six languages,
                    the Assessment Engine, the Saathi safety pipeline
apps/web            React 18 + Vite + Three.js: the game, website and parent area
apps/server         Express + PostgreSQL API (auth, players, progress, Data Center, extension, AI)
apps/extension      Manifest V3 companion extension (plain JavaScript, no build step)
```

**API routes**

| Area | Routes |
|---|---|
| Auth | register, login, logout, me, Google sign-in, sign-in config, delete account |
| Players | create, update, delete, state, progress, world save, events, session |
| Data Center | set password, unlock, report, WebAuthn register and sign-in, extension pairing code, devices |
| Extension | pair, config (with focus skill and story progress), logs |
| AI (Saathi) | ask, explain, check, rewrite, story, recap, live (daily situation), feel (check-in) |

**Main libraries**: React, Three.js, Vite, Express, pg, zod, bcryptjs, jsonwebtoken, helmet, express-rate-limit, SimpleWebAuthn, google-auth-library, Anthropic SDK; Gemini via its REST API.

---

## 14. Deployment

Everything runs on **Vercel** (project `sajag-game`):

- The build writes Vercel's Build Output: the game as static files and the **whole API as one Node function** at `/api/*` (same site, so the login cookie stays first-party). Every push to `main` deploys automatically.
- **Database**: Neon Postgres from the Vercel Marketplace (free tier); migrations run on the first request, protected by a lock.
- **Environment variables**: `NODE_ENV`, `JWT_SECRET`, `WEB_ORIGIN`, `RP_ORIGIN`, `RP_ID`, `TRUST_PROXY`, `DATABASE_URL` (from Neon), and optionally `GEMINI_API_KEY` / `GEMINI_MODEL`, `ANTHROPIC_API_KEY`, `GOOGLE_CLIENT_ID`.
- The companion extension is packed into `sajag-companion.zip` on every build and can be downloaded from the website.

---

## 15. Testing and quality

| Check | What it covers |
|---|---|
| `npm run typecheck` | All four workspaces |
| Shared tests (16) | Safety checker, endings, town news, fairness |
| Saathi pipeline tests (18) | Fake models: crisis handling, redaction, output filter, living situations, feelings check-in, prompt injection |
| Server API tests (23) | Real PostgreSQL: auth, Google sign-in, players, Data Center, extension, AI fallbacks |
| Extension tests (17) | Drill scheduling, logs, sensitive-site detection, focus-skill picking |
| Content check | Every chapter has a number, act, summary, objective and takeaways; known choice ids and licences; **no chat can loop forever** |
| Browser play-tests | An automated bot plays all 34 chapters and 20 side quests (run three times, including on a phone-sized screen), plus targeted tests for flying, rentals, licences, cross-device login, the extension link, endings, living situations, encounters and Palanpur Live |

Bugs found and fixed by these play-tests include chats that could loop forever, scenes that the HUD could skip, an OTP question answered with address advice, rewards lost on new saves, and a database race on first start.

---

## 16. Design principles

- **Short text for Gen Z and Gen Alpha**: one speech bubble is one thought (about 90 characters), at most three bubbles before the player acts, choices of 2–6 words, at most three takeaways of eight words.
- **Show, don't lecture**: mistakes are safe and explained kindly, never shamed.
- **Deterministic scoring**: AI never decides who is right.
- **Privacy by default**: labels and counts, never words.
- **Everything has a reason**: licences, places, people and news connect to the story.
- **Indian context**: UPI, OTP, KYC, digital arrest, Uttarayan, local food and places, helplines 1930, 1098 and 14416.
- **Coding guidelines** for anyone working on the repo are in `CLAUDE.md` (based on the Karpathy guidelines, MIT) and the `/karpathy-guidelines` skill.

---

## 17. Planned next (Story v2)

A full rewrite is designed in `docs/story-bible-v2.md` but **not yet built into the game**:

- **"The Whispers of Palanpur"**: the same 34 chapter slots and skills with a new cast and plot, set over 1–14 January from the New Year to Uttarayan.
- **Rooted in Palanpur and Banaskantha**: Mithi Vav, Kirti Stambh, Banas Dairy and milk cooperatives, the diamond trade, Ambaji and Poshi Poonam, Jessore Sloth Bear Sanctuary.
- **Hindu family life with a secular heart**: friends from Hindu, Jain, Muslim and mixed homes sharing each other's festivals; one chapter where a pujari and an imam stand together against a divisive fake video.
- **Shri Ram Vidyalaya vs Vidyamandir**: a friendly rivalry (never villains) through the **Banas Cup** sports (kabaddi, kho-kho, relay, gully cricket, kite battle) and a Cyber & Science Olympiad, with AI-made practice questions.
- **Diary-voice Journal** and more choices that come back.
- Buildings and objects in the 3D town that change with the story.

---

## 18. Known limitations

- **AI is off on the live site until a key is added** (`GEMINI_API_KEY` in Vercel). Everything works with built-in words meanwhile.
- **Google sign-in** is built but hidden until a Google client ID is set.
- **Image analysis** is not included: checking children's own photos is a privacy risk; J2 accepts text or chats. A safe version would check only in-game pictures.
- **Dialogue and challenge text** are English (simple Indian English); menus, HUD, titles, Saathi and new features are in all six languages.
- **Visuals are procedural** (built from code): clean and fast, not AAA.
- **Biometric unlock** needs the server mode and a device with a fingerprint or face sensor.
- Helpline numbers (1930, cybercrime.gov.in, 1098, 14416) are correct for India at the time of writing; check before release.

---

## 19. Repository map

| Path | What's there |
|---|---|
| `README.md` | Setup and run instructions |
| `CLAUDE.md` | Coding guidelines and project notes for contributors |
| `docs/PROJECT.md` | This document |
| `docs/story-bible-v2.md` | Story v2 design (Palanpur, rival school, sports, endings, licences) |
| `docs/game-design.md`, `docs/story.md` | Earlier design notes |
| `packages/shared/src/content/` | Chapters, phone scripts, quests, NPCs, choices, endings, living situations, town news, real-web reactions |
| `packages/shared/src/saathi.ts`, `kindness.ts` | The AI safety pipeline |
| `packages/shared/src/scoring.ts`, `report.ts` | The Assessment Engine |
| `packages/shared/src/i18n*.ts` | All interface text in six languages |
| `apps/web/src/game/` | The 3D world, vehicles, plane, crowd, city |
| `apps/web/src/ui/` | Phone and its apps, Journal, case board, challenge engines, award |
| `apps/web/src/pages/GamePage.tsx` | The game loop that ties everything together |
| `apps/server/src/routes/` | API routes |
| `apps/server/migrations/` | Database schema |
| `apps/server/scripts/vercel-output.mjs` | Builds the Vercel deployment |
| `apps/extension/` | The companion extension and its drills |
