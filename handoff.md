# CamTrace backend: handoff

Written 13 Dec 2026, ~01:45. Code freeze **11:30 today**.

## Goal

A working CamTrace MVP for the CamDX Hackathon 2026, demoed live from one laptop. CamTrace shows a citizen everything registered under their ID across ministries (via the CamDX sandbox), alerts them when their ID is used, turns "This was not me" into a case routed to the right ministry, and gives banks a disputed-ID signal (CLEAR / LOST / DISPUTED).

Split: the backend (Next.js API routes) was built in this session; the frontend (pages and components) was built by Mengheng in the same repo. The idea, pitch and judge Q&A are in [CamTrace.md](CamTrace.md); the API contract is [docs/api.md](docs/api.md).

## Current state

**The backend is done and on GitHub `main` (`01a2a24`), merged with Mengheng's frontend.**

| Milestone | State |
|---|---|
| V0 contract + stubs | ✅ done |
| V1 real footprint (CamDX sandbox, login, access control) | ✅ done, checked live |
| V2 alerts + "not me" cases in SQLite | ✅ done, checked live |
| V3 bank signal, simulate check, reset, demo-path test | ✅ done, checked live |
| Independent review of V0–V3 | ✅ done: 0 critical; 5 findings fixed with tests; 9 minor deferred (below) |
| V4 NBC summary + Telegram alerts | ✅ done; Telegram confirmed sending from the built app |
| V5 rehearsal + freeze | ⏳ **next** (morning) |

- **Tests:** 117/117 (`npm test`), including `tests/demo-paths.test.ts`, which runs the three demo stories end to end through the real routes.
- **Build:** `npm run build` passes.
- **Lint:** fails with 9 errors, all in frontend files (see "What failed").
- Every route returns real data. None return sample data.
- The combined app's pages all load (`/`, `/dashboard/…`, `/alerts/…`, `/bank`, `/nbc`, `/disputes/…`), but **nobody has clicked through the real screens end to end yet.**

### Demo cast (real sandbox data unless noted)

| Who | ID | Story |
|---|---|---|
| MAO Socheata | PERSON-0001 | National ID `DOC-0001` reported lost 2 Dec. *Simulate bank check* (Wallet X, 0.42) gives 2 🔴 alerts and a Telegram message. "Not me" opens a case to MOI + NBC. The bank checks `DOC-0001` and gets DISPUTED |
| KEO Ratanak | PERSON-0055 | Her verified guardian: family mode |
| KEO Sophea | PERSON-0002 | Clean footprint; `DOC-0002` is CLEAR |
| LY Sreymom | PERSON-0006 | Real alert: an ID check where her date of birth didn't match |
| Grandma Srey / Rithy | p-srey / p-rithy (seeded) | A company she never registered, with no tax registration; reported to MOC via the grandson |
| Offline backup | p-dara, p-sokha (seeded) | Used automatically when `USE_MOCK=true` or there's no Wi-Fi/token |

### Demo laptop `.env` (not committed)

Set: `CAMDX_BASE_URL`, `CAMDX_TOKEN`, `USE_MOCK=false`, `SESSION_SECRET`, `TELEGRAM_BOT_TOKEN` (@camtrace_bot), `TELEGRAM_DEMO_CHAT_ID`.
**Still to set: `ALLOW_DEMO_RESET=true`** (it's empty, so resetting between rehearsals returns 403). `BANK_API_KEYS` is optional; the bank screen logs in as a bank instead.

## Files involved (backend)

| Path | What |
|---|---|
| `lib/types.ts` | Shared types: the contract with the frontend |
| `docs/api.md` | API contract for the frontend (every route, examples, demo people) |
| `lib/camdx.ts` | CamDX client (Bearer token, paging, 30 s cache, 10 s timeout) and sandbox-to-CamTrace field mapping |
| `lib/source.ts`, `lib/source-select.ts` | `DataSource` interface; `PERSON-NNNN` goes to CamDX, `p-*` (or offline) to seeded data |
| `lib/mock/seed.ts`, `lib/mock/source.ts` | Seeded demo people |
| `lib/institutions.ts` | Demo institutions Wallet X and Angkor Demo Bank (the sandbox has no banks) |
| `lib/session.ts` | Mock CamDigiKey login, signed cookie (jose), citizen/guardian access rules |
| `lib/demo-people.ts` | Login-screen cast (online vs offline) |
| `lib/footprint.ts` | Joins all sections for one person, plus simulated checks |
| `lib/rules.ts` | Risk rules: used after lost report, failed face match / details didn't match, new business, ghost company |
| `lib/alerts.ts` | "Poll": footprint, then rules, then new alerts stored; Telegram for new 🔴 |
| `lib/disputes.ts` | "Not me" case, routed to MOI / NBC / MOC / MPWT / MLVT; one case per check |
| `lib/signal.ts` | Bank signal and API-key auth; ID numbers hashed in the audit |
| `lib/nbc.ts` | Checks and cases per institution |
| `lib/telegram.ts` | Sends a 🔴 alert to the demo chat; never throws |
| `lib/store/*` | SQLite (`node:sqlite`) store; schema in `schema.ts`; file `data/camtrace.db` (git-ignored) |
| `lib/http.ts` | Error classes and `withErrors` (uses `unstable_rethrow`) |
| `app/api/**/route.ts` | 13 thin route handlers |
| `scripts/sandbox-smoke.ts` | `npm run sandbox:smoke -- PERSON-0001` checks every sandbox section |
| `tests/**` | 117 Vitest tests; `tests/helpers/http.ts` for cookies and requests |
| `docs/superpowers/plans/2026-12-12-camtrace-backend.md` | The plan (milestones V0–V5) |
| `.superpowers/sdd/2026-12-12-camtrace-backend/progress.md` | Ledger: every decision (`Ruling:`), sandbox findings, review triage (git-ignored, local only) |

Frontend (Mengheng): `app/page.tsx`, `app/{dashboard,alerts,bank,nbc,disputes}/**`, `components/**`, `lib/api.ts` (client; matches `docs/api.md`), `lib/i18n.ts`, `lib/format.ts`.

## What changed in this session

1. **Docs:** fixed `CamTrace.md` (route conflict, privacy vs polling, MVP vs demo, §7.1 rewritten with the real sandbox API), wrote `README.md` and `docs/api.md`, switched the plan from Supabase/Vercel to **local SQLite + laptop demo** (judges don't test it themselves).
2. **Sandbox discovery:** the real API is at `https://sbh-api.tsc.gov.kh`, with ministry endpoints filterable by person (MOC, MEF, MPWT, MLVT), so "four ministries around one person" is literally true. The sandbox has no banks and no fraud cases, which is why *Simulate bank check* and the seeded Srey story exist.
3. **Backend V0–V4** as above: 4 branches (`feat/scaffold`, `feat/v1-footprint`, `feat/v2-alerts`, `feat/v3-report-bank`, `feat/v4-extras`), each checked live against the sandbox, then fast-forwarded or merged into `main`.
4. **Review fixes:** the signal returns 502 instead of CLEAR when CamDX is unreachable; unreadable CamDX bodies give 502; one case per check; the cookie is Secure only over https; `docs/api.md` examples corrected.
5. **Telegram:** new bot @camtrace_bot; chat ID saved in `.env`.

## What failed, and why

| What | Why | Status |
|---|---|---|
| First `create-next-app .scaffold` | npm forbids package names starting with `.` | Used a `camtrace-scaffold` temp folder |
| Build logged "needs to bail out of prerendering" errors | `withErrors` caught Next.js's internal prerender signal | Fixed with `unstable_rethrow` |
| Household listed MAO Socheata twice | The sandbox records KEO Ratanak as both GUARDIAN and PARENT of her | De-duplicated (GUARDIAN preferred), with a test |
| `npm run lint` flagged a `.cjs` script | ESLint scanned the git-ignored `.superpowers/` scratch folder | Folder excluded from lint |
| Bank signal could say CLEAR on flaky Wi-Fi (review) | Per-person lookup errors were swallowed | Fixed: 502, lookups in parallel |
| Two "not me" taps on one check opened two cases (review) | Each alert opened its own case | Fixed: the second reuses the case ID |
| Pushing `main` was rejected once | Mengheng had pushed 7 frontend commits | Merged with no overlapping files; re-tested; pushed |
| First Telegram bot (@practicelg_bot) got no updates | Most likely another program was reading that bot's updates | User created @camtrace_bot, which works |
| **`npm run lint`: 9 errors (open)** | Frontend pages call `setState` synchronously inside `useEffect` (React rule `set-state-in-effect`) in `app/page.tsx`, the dashboard, alerts, alert detail, bank, NBC and dispute pages, `LanguageProvider`, `MobileBottomNav` | **Open, for Mengheng.** Doesn't block build or demo |

### Deferred minor findings (from the review; none affect the demo)

1. An unexpected CamDX list shape is treated as empty.
2. Paging has no page cap.
3. An ID number containing `%` gives 500 (double decode in the signal route).
4. `requesterId` in simulate can reach a CamDX path one level up.
5. Production falls back to the repo's dev session secret if `SESSION_SECRET` is unset.
6. No SQLite busy timeout.
7. The unsalted SHA-256 audit hash is reversible by dictionary; use HMAC before a pilot.
8. The alert detail omits mismatched fields when a low score also fired.
9. 502 bodies include internal CamDX paths.

## Next step (V5, morning)

1. **08:00:** on the demo laptop, set `ALLOW_DEMO_RESET=true` in `.env`, then `git pull && npm install && npm run build && npm start`.
2. **08:15–09:15:** click through the real screens: KEO Sophea (clean), then MAO Socheata (simulate, 2 🔴 alerts plus Telegram, not me, case), then the bank screen (`DOC-0001` is DISPUTED), then Rithy to Grandma Srey (family mode, report to MOC), then NBC. Fix only what breaks; each fix gets a failing test first.
3. **09:15–10:00:** rehearse twice; between runs: `curl -X POST localhost:3000/api/simulate/reset`.
4. **10:00–10:30:** turn Wi-Fi off and check the offline cast (Dara, Sokha, Srey, Rithy) still works; record the backup video.
5. **10:30–11:30:** demo-breaking fixes only; then, with the user's OK, tag `main` as `demo-freeze` and push the tag.

Tips: always `git fetch` before merging (teammates push to `main`). Get the user's OK before pushing to `main`. Read `AGENTS.md`: this is Next.js 16.5, so check `node_modules/next/dist/docs/` before relying on older patterns. Every GET route that touches the store must read the request (session) first, or Cache Components prerenders it.
