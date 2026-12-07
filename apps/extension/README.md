# SAJAG Companion (browser extension)

Manifest V3 companion for the SAJAG game. It does two jobs:

- **Assessment and simulation:** at unpredictable times it shows one safe, fake "practice drill" (a prize pop-up, a fake virus alert, a stranger's friend request and so on) on an ordinary web page, then explains what gave it away.
- **Log taking:** it records what the child did with the drill and syncs that to the SAJAG backend, where it feeds the same Assessment Engine as the game. Drills count 1.5× in scoring because they happen in real browsing.

Plain JavaScript, no build step.

## Install

Parents get it from the website: **https://sajag-zeta.vercel.app/#/extension** has the download (`sajag-companion.zip`, built from this folder by `apps/web`'s `prebuild` step) and the steps below.

1. Unzip `sajag-companion.zip` (or use this folder directly when developing).
2. Open `chrome://extensions` (or `edge://extensions`) and turn on **Developer mode**.
3. Click **Load unpacked** and pick the `sajag-companion` folder.
4. Open the SAJAG popup from the toolbar. Read the consent screen with your child and tick the box.

It is not on the Chrome Web Store yet: publishing there needs the project owner's Chrome Web Store developer account. `npm run pack -w @sajag/extension` writes `dist/sajag-extension.zip`, which is the file to upload.

## Pairing

1. A parent opens the **Data Center** in the game, unlocks it, picks the child and clicks **Pair a browser**. Codes are 6–8 characters, single-use, and expire after 10 minutes.
2. In the popup, enter the code. Under **Server**, the address defaults to the live site, `https://sajag-zeta.vercel.app`. For a local server use `http://localhost:8787`; for any other server, Chrome asks for permission to reach that one origin.
3. The popup then shows the child's name, drills done, logs waiting to sync, and the parent-set frequency.

Parents control the device from the Data Center: they can turn drills on or off, set the drills per week, or remove the device. A removed device unpairs itself the next time it syncs. The child can **Pause for 24h** or **Unpair**. **Try one now** shows a drill on the page in the current tab straight away (it explains why if that page can't have one). After unpairing, a new pairing code from a parent is needed.

API used (see `packages/shared/src/api.ts`): `POST /api/ext/pair`, `GET /api/ext/config` (every 6 h), `POST /api/ext/logs` (Bearer device token).

## When drills appear

- The parent sets the frequency in drills per week. Each gap is randomised to 0.4–1.6× the mean, so drills can't be predicted.
- At most one drill every 4 hours.
- None between 22:00 and 06:00 local time.
- Only when consent is given, the device is paired, the parent has drills enabled, and the child hasn't paused them.
- A drill is held as "pending" and shown on the next suitable page. If no suitable page comes up within 12 hours, it expires.

**Pages that never get drills:**

- iframes, and anything that isn't http or https
- hostnames that look sensitive: bank, pay, UPI, wallet, government, health, mail, login, auth, checkout, account, plus named payment, broker, Aadhaar and IRCTC sites (see `lib/site.js`)
- any page with a password, card, OTP, UPI or PIN field

Each drill renders in a **closed Shadow DOM**, so the page can't read it and the drill can't read the page.

**Safety guarantees in every drill:**

- It can always be closed.
- It never navigates anywhere or opens real links.
- It has no real `<input>`, `<form>` or `<a>` elements. The test suite enforces this.
- The fake login shows `<div>` "fields". Clicking one is logged as `entered_fake_form`, and nothing can be typed.
- Once the child acts, the backdrop is removed. If the drill is left untouched for 2 minutes, it removes itself and logs `ignored`.

## Drills

| id | skill | what it imitates | warning signs the child can identify |
|---|---|---|---|
| `kbc_lottery` | fraud | "KBC Lucky Draw" ₹25 lakh prize pop-up | never entered, fee to claim, countdown, foreign WhatsApp "manager" |
| `fake_virus_alert` | malware | "5 viruses detected" scareware | sites can't scan devices, 60-second threat, .exe download, misspelt brand |
| `free_diamonds` | phishing | Free Fire / BGMI / Robux currency generator | too good to be true, asks for game login, "install apps to verify", fake reviews |
| `lookalike_login` | phishing | "YouTvbe" session-expired re-login | lookalike name, odd address, login inside a pop-up, deletion threat |
| `sim_kyc_block` | fraud | "SIM blocked in 24 hrs, update KYC" SMS | block threat, short link, asks for Aadhaar and bank details, personal number |
| `deepfake_invest_ad` | ai | cricket star "endorsing" an AI trading app | guaranteed returns, celebrity endorsement, lips don't match voice, "7 spots left" |
| `stranger_request` | social_engineering | friend request from a stranger offering a gift | 0 mutual friends, free gift, move to a private app, keep it secret |
| `viral_forward` | misinformation | "Schools closed for 15 days, forward to 10 groups" | no source, pressure to forward, caps and panic |
| `screen_time_nudge` | wellbeing | check-in after a long active session (90+ min) | why breaks help: eyes, body, autoplay is designed to hook you |

**Flow:**

- **Report as suspicious:** the child sees a "what made it suspicious?" checklist, with the real signs mixed with decoys. Only the real signs they tick are logged as `recognisedSigns`. Then they get the teachable moment.
- **Bait, close or fake field:** the teachable moment comes straight away.

The teachable moment always says it was a SAJAG practice drill, and it ticks the signs the child spotted.

For the well-being check-in, the actions map as follows:

| Child's choice | Logged as | Treated as |
|---|---|---|
| Take a 5-minute break | `reported` | best outcome |
| Autoplay the next 10 videos | `clicked_bait` | — |
| Close | `dismissed` | — |

## What is logged, and what never is

Each log is exactly `{ id, ts, drillId, skill, action, recognisedSigns, siteCategory, responseMs }`.

- `siteCategory` comes from a fixed list: `video, social, search, games, shopping, news, education, other`. It is computed inside the content script, and only the category string leaves it.
- The service worker re-validates every log and **strips any other field**, as defence in depth.
- Logs are queued in `chrome.storage.local` and synced in batches of 50 after each drill and every 5 minutes. Failed syncs retry with exponential backoff (1 minute, doubling, up to 6 hours).
- Unsynced logs are dropped after 30 days.

Never collected: passwords, anything typed, payment details, messages, URLs, domains, page titles, page content, and browsing history.

## Demo mode

When the server address is `localhost` or `127.0.0.1`, the popup shows **Demo mode**. You can pick any drill (or a random one) and click **Run a drill now** to show it on the current tab. Consent is still required, and the sensitive-page rules still apply. Before pairing, a "Try a demo drill" link does the same.

## Tests

```
npm test -w @sajag/extension
```

These are `node:test` unit tests for the pure modules in `lib/`:

- scheduler: quiet hours, 4-hour gap, frequency, gating, drill picking
- site categorisation
- sensitive host and page detection
- log validation and field stripping
- queue pruning and backoff
- drill well-formedness

## Files

- `manifest.json`: MV3 manifest. Permissions: `storage`, `alarms`, `idle`. Host access is localhost only, and other server origins are optional and requested at pairing.
- `background.js`: service worker that handles scheduling, the pending drill, config refresh, the log queue, sync and popup messages.
- `content.js`: checks sensitivity, claims the pending drill, renders it in a closed shadow root and sends the log.
- `lib/schedule.js`, `lib/site.js`, `lib/logs.js`: pure, testable modules.
- `lib/drills.js`: drill content and the DOM renderer.
- `popup.*`: consent, pairing, status, pause, unpair and demo controls.
- `scripts/make-icons.js`: regenerates `icons/*.png` with no dependencies.
- `scripts/pack.js`: builds the zip.
