# CamTrace

**Know where your ID is used.**

CamTrace shows Cambodians everything registered under their ID across ministries, alerts them when someone uses it, and turns each "This was not me" into a disputed-ID signal that banks check before opening an account.

Built for the CamDX Hackathon 2026 (Techo Startup Center). The idea, pitch, architecture and judge Q&A are in [CamTrace.md](CamTrace.md). This README covers how to develop and contribute.

---

## Contents

- [Quick start](#quick-start)
- [Tech stack](#tech-stack)
- [Project structure](#project-structure)
- [Environment variables](#environment-variables)
- [Mock mode and demo data](#mock-mode-and-demo-data)
- [Backend API](#backend-api)
- [Risk rules](#risk-rules)
- [MVP scope](#mvp-scope)
- [Contributing](#contributing)
- [Team roles](#team-roles)
- [Hackathon timeline](#hackathon-timeline)
- [License](#license)

---

## Quick start

Requirements: Node.js 22.13 or later (for the built-in `node:sqlite`), npm, git.

```bash
git clone https://github.com/rinborobin/camtrace.git
cd camtrace
npm install
cp .env.example .env.local   # then fill in the values (.env also works)
npm run dev                  # http://localhost:3000
```

With `USE_MOCK=true` (the default) the app runs on seeded demo data and needs no CamDX token.

The app is already scaffolded (Next.js 16.5, App Router, Tailwind): just `npm install`. Run the tests with `npm test`.

**Next.js 16 note:** this version differs from older tutorials. Read [AGENTS.md](AGENTS.md) and the docs bundled in `node_modules/next/dist/docs/` before relying on older patterns.

---

## Tech stack

| Layer | Choice |
|---|---|
| Framework | Next.js (App Router) + TypeScript |
| Backend | Next.js API routes (keeps the CamDX token on the server) |
| UI | Tailwind CSS; Khmer font (Kantumruy Pro or Noto Sans Khmer) |
| Storage | SQLite file (`data/camtrace.db`) via Node's built-in `node:sqlite` |
| Alerts | Telegram Bot API (optional) |
| Run | `npm run build && npm start` on the demo laptop (no deployment) |

---

## Project structure

```
camtrace/
├─ app/
│  ├─ page.tsx                              # login / pick demo person
│  ├─ dashboard/[personId]/page.tsx         # footprint view
│  ├─ alerts/[personId]/page.tsx            # alert list + "not me" flow
│  ├─ bank/page.tsx                         # bank onboarding screen
│  ├─ nbc/page.tsx                          # regulator dashboard (nice to have)
│  └─ api/
│     ├─ footprint/[personId]/route.ts
│     ├─ people/[personId]/alerts/route.ts
│     ├─ alerts/[alertId]/respond/route.ts  # me / not_me
│     ├─ disputes/[caseId]/route.ts
│     ├─ signal/[idNumber]/route.ts
│     ├─ simulate/check/route.ts            # demo only
│     └─ nbc/summary/route.ts
├─ lib/
│  ├─ camdx.ts      # fetch wrapper: base URL, Bearer token, paging, cache
│  ├─ footprint.ts  # joins all sections for one person
│  ├─ rules.ts      # risk rules
│  ├─ store.ts      # alerts, disputes, settings, seen record IDs
│  └─ mock/         # seeded demo people + proposed endpoints
├─ CamTrace.md      # idea, pitch, architecture
└─ .env.local       # your secrets: never commit
```

Note: Next.js doesn't allow two different names for the same dynamic segment, which is why the alert list lives under `people/[personId]/alerts` and not `alerts/[personId]`.

---

## Environment variables

Copy `.env.example` to `.env.local` and fill it in. Get the sandbox URL and token from the organisers.

| Variable | Required | Meaning |
|---|---|---|
| `CAMDX_BASE_URL` | when `USE_MOCK=false` | CamDX sandbox base URL |
| `CAMDX_TOKEN` | when `USE_MOCK=false` | `camdx_...` Bearer token. Server only: never prefix it with `NEXT_PUBLIC_` |
| `USE_MOCK` | yes | `true` = seeded demo data; `false` = real sandbox where data exists |
| `TELEGRAM_BOT_TOKEN` | no | For Telegram alerts |

---

## Mock mode and demo data

What's real and what's mocked:

- **Real (sandbox):** person, ID documents, identity verifications, lost reports, businesses, tax status, vehicles, NSSF coverage and payments, service applications, households. Endpoints are listed in [CamTrace.md §7.1](CamTrace.md#7-data-sources-real-api-vs-proposed).
- **Mocked (our proposals to CamDX):** the `IDENTITY_CHECKED` event, disputes and the bank signal. These live in `lib/mock/`.

All sandbox routes need `Authorization: Bearer camdx_...`. Lists page with `limit` (max 100) and `offset`. Sandbox data is synthetic.

Seeded demo people, one per demo path:

| Person | Seeded data | Expected result |
|---|---|---|
| **Sokha** | 1 valid ID, 2 checks by her bank, 1 motorbike | Clean footprint |
| **Dara** | ID reported lost 7 days ago; new check by "Wallet X", face score 0.42 | 🔴 two high alerts |
| **Grandma Srey** | Owner of a company registered 20 days ago, no tax registration; grandson linked as household member | 🟠 new business + ghost company |

**Polling (stand-in for real-time events):** every 60 s, or on page load, fetch each enrolled person's checks, organizations, vehicles and applications. Compare them with the stored list of record IDs already seen, run new items through `rules.ts`, create alerts, then add the new IDs to the seen list. Store only record IDs, never record contents: we promise no stored combined footprint.

---

## Backend API

This is the contract between backend and frontend. Backend ships `/api/footprint` with mock data first so the frontend isn't blocked.

| Method | Route | Returns |
|---|---|---|
| GET | `/api/footprint/:personId` | `{ person, documents[], checks[], lostReports[], businesses[], vehicles[], employment[], applications[] }` |
| GET | `/api/people/:personId/alerts` | `[{ id, rule, level, title, detail, recordRef, createdAt, response }]` |
| POST | `/api/alerts/:alertId/respond` | body `{ response: "me" \| "not_me", reason? }` → `{ caseId? }` |
| GET | `/api/disputes/:caseId` | `{ caseId, routedTo, status, history[] }` |
| GET | `/api/signal/:idNumber` | `{ status: "CLEAR" \| "DISPUTED" \| "LOST", since? }` |
| POST | `/api/simulate/check` | body `{ personId, requesterId, faceScore }` → creates a check and runs the rules |
| GET | `/api/nbc/summary` | `[{ institution, checks, disputes, disputeRate }]` |

If you change a route or response shape, update this table and [CamTrace.md §12.5](CamTrace.md#12-development-guide) in the same PR.

---

## Risk rules

Implemented in `lib/rules.ts`. Thresholds are demo defaults. Most alerts ask "Was this you?" rather than claiming fraud.

| Rule | Logic | Level | MVP |
|---|---|---|---|
| Used after lost report | `verification.checked_at > lost_report.reported_at` for that document | 🔴 High | ✅ |
| Failed face match | `face_moi_score < 0.6` or `liveness_score < 0.6` or `incorrect_fields` not empty | 🔴 High | ✅ |
| New business | organization with `owner_id` = person, registered in the last 30 days | 🟠 Confirm | ✅ |
| Ghost company | ACTIVE organization owned by the person with no ACTIVE tax registration | 🟠 Medium | ✅ |
| Mule pattern | ≥ 3 different `requester_id` within 7 days | 🟠 Medium | |
| Vehicle transfer | vehicle `status = TRANSFER_PENDING` | 🟠 Confirm | |
| Unknown application | new `service-application` with the person as applicant | 🟡 Confirm | |
| NSSF not paid | `payment-status = FAILED` | 🟡 Info | |

---

## MVP scope

**Must have**
- [ ] Login (mock CamDigiKey) → choose demo person
- [ ] Footprint dashboard with 6 section cards
- [ ] Alert list + 4 rules: used after lost report, failed face match, new business, ghost company
- [ ] "This was not me" → case + status
- [ ] Bank screen: signal check shows DISPUTED / LOST / CLEAR
- [ ] "Simulate bank check" button for the live demo
- [ ] Family mode (basic): view a linked household member's footprint

**Nice to have**
- [ ] NBC dashboard (disputes by institution)
- [ ] Telegram alert
- [ ] Full family mode (consent flow, household verification)

**Out of scope:** ID lock, monthly summary, real CamDigiKey integration, real ministry case handling.

---

## Contributing

### Branches and commits

- `main` is always demo-ready. Never push straight to it.
- Branch names: `feat/footprint-api`, `feat/dashboard`, `fix/alert-badge`, `docs/readme`.
- Commit messages follow [Conventional Commits](https://www.conventionalcommits.org/): `feat: add lost-report rule`, `fix: handle empty vehicles`, `docs: update Q&A`.

### Pull requests

1. Pull the latest `main` and branch from it.
2. Keep PRs small: one feature or fix each.
3. Run `npm run lint` and `npm run build` before opening the PR.
4. Walk through the 3 demo paths (Sokha, Dara, Grandma Srey) if your change touches them.
5. Get one teammate's review, then merge.
6. Merge often: at least every 2 hours during the hackathon.

### Code rules

- **Never commit `.env.local` or the CamDX token.** Never call CamDX from the browser: only from `app/api/` and `lib/`.
- API values are untrusted text: render them with React. Never use `dangerouslySetInnerHTML`.
- Every screen works at phone width (400px).
- Use Khmer and English labels where possible.
- Handle loading, empty and error states on every screen.
- Keep the 3 demo paths working before you add features.

### Definition of done

- Works on the demo data, and with `USE_MOCK=false` where real sandbox data exists
- No console errors; loading and empty states handled
- Lint and build pass
- Reviewed by one teammate and merged to `main`

---

## Team roles

| Role | Owns |
|---|---|
| Backend lead | `lib/`, `app/api/`, mock data, rules |
| Frontend 1 | Login, dashboard, alert detail, "not me" flow |
| Frontend 2 | Alerts list, case status, bank screen, NBC dashboard |
| QA | Sandbox data discovery, demo-path testing, bug list |
| Pitch lead | Slides, script, Q&A, backup demo video |

---

## Hackathon timeline

| When | Goal |
|---|---|
| Day 1 evening | Scaffold + mock `/api/footprint` + dashboard skeleton; QA checks sandbox data and endpoint paths |
| Day 1 night | Rules + alerts + "not me" flow |
| Day 2 morning | Bank screen + simulate button + family mode + polish; NBC view if time |
| Day 2 before pitch | Freeze `main`; rehearse the demo twice; backup video ready |

---

## License

[MIT](LICENSE)
