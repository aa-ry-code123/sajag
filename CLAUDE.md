# CLAUDE.md

Behavioral guidelines to reduce common LLM coding mistakes. Merge with project-specific instructions as needed.

**Tradeoff:** These guidelines bias toward caution over speed. For trivial tasks, use judgment.

## 1. Think Before Coding

**Don't assume. Don't hide confusion. Surface tradeoffs.**

Before implementing:
- State your assumptions explicitly. If uncertain, ask.
- If multiple interpretations exist, present them - don't pick silently.
- If a simpler approach exists, say so. Push back when warranted.
- If something is unclear, stop. Name what's confusing. Ask.

## 2. Simplicity First

**Minimum code that solves the problem. Nothing speculative.**

- No features beyond what was asked.
- No abstractions for single-use code.
- No "flexibility" or "configurability" that wasn't requested.
- No error handling for impossible scenarios.
- If you write 200 lines and it could be 50, rewrite it.

Ask yourself: "Would a senior engineer say this is overcomplicated?" If yes, simplify.

## 3. Surgical Changes

**Touch only what you must. Clean up only your own mess.**

When editing existing code:
- Don't "improve" adjacent code, comments, or formatting.
- Don't refactor things that aren't broken.
- Match existing style, even if you'd do it differently.
- If you notice unrelated dead code, mention it - don't delete it.

When your changes create orphans:
- Remove imports/variables/functions that YOUR changes made unused.
- Don't remove pre-existing dead code unless asked.

The test: Every changed line should trace directly to the user's request.

## 4. Goal-Driven Execution

**Define success criteria. Loop until verified.**

Transform tasks into verifiable goals:
- "Add validation" → "Write tests for invalid inputs, then make them pass"
- "Fix the bug" → "Write a test that reproduces it, then make it pass"
- "Refactor X" → "Ensure tests pass before and after"

For multi-step tasks, state a brief plan:
```
1. [Step] → verify: [check]
2. [Step] → verify: [check]
3. [Step] → verify: [check]
```

Strong success criteria let you loop independently. Weak criteria ("make it work") require constant clarification.

---

**These guidelines are working if:** fewer unnecessary changes in diffs, fewer rewrites due to overcomplication, and clarifying questions come before implementation rather than after mistakes.

*Source: [forrestchang/andrej-karpathy-skills](https://github.com/forrestchang/andrej-karpathy-skills) (MIT), derived from Andrej Karpathy's observations on LLM coding pitfalls. The same guidelines are available as the `/karpathy-guidelines` skill in `.claude/skills/`.*

---

# Project notes: SAJAG

Read `README.md` first. The short version for working on this repo:

- **Layout:** `packages/shared` (types, content, scoring, i18n, Saathi safety checker) is used by `apps/web` (React + Three.js game), `apps/server` (Express + PostgreSQL API) and the offline mode. Change shared code once; both sides use it.
- **Check your work:**
  - `npm run typecheck` (all workspaces)
  - `npm test -w @sajag/shared` (safety checker and content tests, no setup needed)
  - `cd apps/server && node --import tsx --test test/saathi.test.ts` (AI pipeline with fake models)
  - `npm test -w @sajag/server` (API tests; starts a throwaway PostgreSQL)
  - To see the game: `npx vite --mode standalone` in `apps/web` runs it fully offline. In dev builds, `window.__sajag` has helpers to jump to story moments.
- **Scoring is deterministic and AI-free** (`packages/shared/src/scoring.ts`, `report.ts`). Don't make scores depend on a model.
- **Saathi (AI safety):** every model call goes through `packages/shared/src/saathi.ts`: the checker in `kindness.ts` runs before (personal details removed, crisis messages never sent to a model) and after (output filter). A model may only make a verdict *more* careful. Keep it that way, and add a test in `kindness.test.ts` or `apps/server/test/saathi.test.ts` for any change.
- **Children's privacy:** never store what a child types; events carry labels and counts only. Never send the child's name to a model.
- **Languages:** UI strings live in `packages/shared/src/i18n*.ts` and need all six languages (en, hi, bn, mr, te, ta).
- **Short text:** players are 8–16. One bubble = one thought (about 90 characters), at most 3 bubbles before the player acts, choices of 2–6 words, at most 3 takeaways of 8 words. See `docs/story-bible-v2.md`.
- **Real places and schools** (Palanpur, Shri Ram Vidyalaya, Vidyamandir, temples) are shown with respect; the rival school is never the villain.
- **Choices the story remembers:** options with `sets` store `ch:<id>` (ids in `content/choices.ts`); dialogue lines use `if` / `unless`; beats with `needs` wait for a licence and show its story reason; `recalls` gives Saathi's recap. `content.check` fails on unknown ids or a licence no beat needs.
- **Generative core (J2):** each in-game day Saathi writes a fresh phone situation (`content/live.ts`, `saathiLive`): the template fixes what is safe, the model only writes words, and bad output falls back to the template. The Wellbeing app has a feelings check-in (`saathiFeel`) with breathing; crisis words never reach a model.
- **Living town:** grown-ups in the crowd may stop the player once a day with a phone problem (street encounters, AI words via `saathiLive`); people helped return at the award. Phone app "Palanpur Live" (`content/townnews.ts`) has news built from the player's own story and a daily real-or-fake advert game.
- **Glass dialogs:** `ui/GlassDialog.tsx` + `glass.css` follow the Liquid Glass dialog rules (30% dim, 60% tint, 10px frost, rise-and-settle, 48px capsule buttons, Cancel first, Esc closes, focus returns). Character cards (`ui/CharacterCard.tsx`) open from "About" in conversations and from unmasked suspects on the case board.
- **AI provider:** Saathi uses Token Harbor first when `TOKENHARBOR_API_KEY` is set (OpenAI-compatible, `TOKENHARBOR_MODEL`, default `deepseek-v4.1-flash:free`), then Gemini (`GEMINI_API_KEY`), then Claude (`ANTHROPIC_API_KEY`), falling through on failure; all go through `callAI` in `routes/ai.ts`.
- **Generative scenes:** every conversation, chat and choice screen is a brief; `saathiScene` writes the words (same speakers, facts and order; lines with links, numbers or `[[marks]]` stay as scripted; bad lines fall back one by one). Right answers and scores never come from the model.
- **Sign-up:** the parent sets the Data Center password while creating the account.
- **AI keys (decision pending):** until after Techfest, Saathi uses the server's own key. After the competition the owner will ask to switch to keys supplied by families; don't switch before they say so.
- **Secrets:** never commit `.env` files or API keys.
