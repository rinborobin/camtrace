# CamTrace Backend (MVP) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A working CamTrace MVP backend, demoed live from one laptop, on the real CamDX sandbox, built in milestones that each end at a checkpoint, while two teammates build the frontend in parallel against a fixed API contract. Code freeze: **11:30 AM, 13 Dec 2026**.

**Architecture:** Next.js API routes, run with `npm run build && npm start` on the demo laptop (no deployment: judges watch the demo, they don't test it). Citizen data comes live from the CamDX sandbox through one `DataSource` interface (a mock implementation stays for tests and the three demo stories). CamTrace's own data (enrollments, alerts, disputes, simulated checks, signal-check audit) lives in a local SQLite file (`data/camtrace.db`) via Node's built-in `node:sqlite`, behind a `Store` interface; tests use `:memory:`. A signed cookie session (mock CamDigiKey login) controls who sees what; banks call the signal API with an API key.

**Tech Stack:** Next.js (App Router) + TypeScript strict, Vitest, SQLite via built-in `node:sqlite` (Node ≥ 22.13 on every laptop), `jose` for the session cookie, Telegram Bot API (plain `fetch`).

**Spec:** `CamTrace.md` (§6–§8, §10, §12) and `README.md`. Read both before starting.

## Global Constraints

- The CamDX token is server-only (`process.env.CAMDX_TOKEN`); never `NEXT_PUBLIC_`; never call CamDX from client code.
- CamDX requests send `Authorization: Bearer ${CAMDX_TOKEN}`; lists page with `limit=100` and `offset`.
- Never store CamDX record contents. The database holds only: enrollments, alerts (rule, level, title, detail, record ref), disputes, simulated checks (our own data), signal-check audit (ID number stored as SHA-256 hash), settings.
- The bank signal returns only `{ status: "CLEAR" | "DISPUTED" | "LOST", since? }`.
- **The API contract in `docs/api.md` is frozen once published in V0.** Shapes may gain fields, never lose or rename them. Any change is announced to the frontend team in the same PR.
- Route handlers return `Response.json(...)`; errors are `{ error: string }` with 400 / 401 / 403 / 404 / 409 / 502.
- Dynamic params are a Promise: `{ params }: { params: Promise<{ personId: string }> }`.
- Import alias `@/*` → repo root. Commits: Conventional Commits with the session's attribution line.
- Secrets live only in `.env.local`, never in chat, commits or logs. `data/` (the SQLite file) is git-ignored.
- No new runtime dependencies beyond `jose`; the database driver is Node's built-in `node:sqlite`.

## Milestones and checkpoints

| # | When (target) | Delivers | Checkpoint (all must pass) |
|---|---|---|---|
| **V0 Contract + stubs** ⭐ | 23:00 → 00:15 | App scaffold, shared types, `docs/api.md`, **every route live returning fixture data**, pushed to `main` | `npm run build`/`lint`/`test` pass; every route in `docs/api.md` answers with its documented shape; **frontend team pulls `main` and starts** |
| **V1 Real footprint** | 00:15 → 01:30 | CamDX client against the real sandbox, sandbox smoke script, mock login + session, real `/api/footprint` and household | `npm run sandbox:smoke -- <id>` exits 0; logged in as a sandbox person, `/api/footprint/<id>` shows real records; another person's footprint → 403 |
| **V2 Alerts in the database** | 01:30 → 03:00 | SQLite schema + store, 4 MVP rules, real `/api/people/:id/alerts` | Dara → 2 high alerts, Srey → 2, Sokha → 0; refreshing twice creates no duplicates; alerts survive a server restart |
| **V3 Report + bank** ⭐ demo-complete | 03:00 → 04:30 | "This was not me" → dispute, case status, signal API with API key + audit, simulate check, reset | `tests/demo-paths.test.ts` passes; curl walk-through in Task 9 passes on localhost |
| *Sleep* | 04:30 → 08:00 | | |
| **V4 Extras** | 08:00 → 09:15 | NBC summary, Telegram alert on new high alerts | NBC summary lists Wallet X first; a simulated check buzzes the demo phone on Telegram |
| **V5 Hardening + freeze** | 09:15 → 11:30 | Demo paths on the demo laptop, offline check, backup video, README update, freeze `main` | All 3 demo paths pass on the demo laptop twice in a row (and offline for mock people); `main` tagged `demo-freeze` |

If the schedule slips, cut in this order: Telegram → NBC summary → scheduled refresh. Never cut V3.

## What you (the human) do, in parallel

- **Before V1:** put `CAMDX_BASE_URL` and `CAMDX_TOKEN` in `.env.local`; tell me 3–4 sandbox person IDs (ideally one with a lost document, one owning an organization, one with a household link).
- **Teammates:** check `node --version` is 22.13 or later (needed for `node:sqlite`).
- **Before V4 (optional):** create a Telegram bot with @BotFather; put `TELEGRAM_BOT_TOKEN` and your `TELEGRAM_DEMO_CHAT_ID` in `.env.local`.

## Review Focus

1. **A citizen reading someone else's data.** Expected: 403 on footprint/alerts/household for any person who is not the session's person or a household member with `authority_status: "ACTIVE"`. Test in Task 5.
2. **Unknown ID number at the bank.** Expected: `CLEAR`, never 404, no hint whether the person exists; missing/invalid API key → 401. Test in Task 8.
3. **Verifications with null face/liveness scores.** Expected: no "failed face match" alert. Test in Task 6.
4. **Responding twice to one alert, or to an unknown alert.** Expected: 409 / 404; never a second dispute. Test in Task 7.
5. **CamDX down or returning an unexpected list shape.** Expected: 502 `{ error }`, not a crash; parser accepts a bare array, `{ data: [] }` or `{ items: [] }`. Tests in Task 4.

---

## File structure

```
docs/api.md                  # frozen API contract for the frontend
lib/
  types.ts                   # record types + API response types (shared with frontend)
  clock.ts                   # now() with test override
  fixtures.ts                # V0 stub responses (deleted route by route as real code lands)
  source.ts                  # DataSource interface + getDataSource()
  camdx.ts                   # CamDX client + CamdxSource
  mock/seed.ts, mock/source.ts
  session.ts                 # signed cookie session, requireCitizenAccess()
  demo-people.ts             # login picker list (sandbox IDs + mock demo people)
  footprint.ts               # buildFootprint()
  rules.ts                   # runRules()
  store/types.ts             # Store interface
  store/sqlite.ts            # SqliteStore (node:sqlite)
  store/index.ts             # getStore(): file from DATABASE_PATH (default data/camtrace.db); tests use :memory:
  alerts.ts                  # refreshAlerts()
  disputes.ts                # routeDispute(), respondToAlert()
  signal.ts                  # getSignal()
  nbc.ts                     # nbcSummary()
  telegram.ts                # notify()
  http.ts                    # jsonError(), withErrors()
db/schema.sql                # applied automatically when the store opens
scripts/sandbox-smoke.ts
app/api/
  auth/login, auth/logout, auth/me
  demo-people
  footprint/[personId]
  people/[personId]/alerts, people/[personId]/household
  alerts/[alertId]/respond
  disputes/[caseId]
  signal/[idNumber]
  simulate/check, simulate/reset
  nbc/summary
tests/                       # mirrors lib/ and app/api/, plus demo-paths.test.ts
```

---

## V0 Contract + stubs

### Task 1: Scaffold, Vitest, clock

**Files:** Next.js scaffold, `vitest.config.ts`, `lib/clock.ts`, `tests/lib/clock.test.ts`; modify `package.json`, `.gitignore`, `README.md`.

**Interfaces:** Produces `now(): Date`, `setClock(fn: (() => Date) | null): void`; `npm test` runs Vitest.

- [ ] **Step 1:** On branch `feat/scaffold` (from `docs/readme`), scaffold into a temp folder (create-next-app refuses a folder containing `README.md`):
  `npx create-next-app@latest .scaffold --typescript --tailwind --eslint --app --no-src-dir --use-npm --import-alias "@/*" --yes`
  Copy everything except `README.md` and `.git` into the root, delete `.scaffold/`, `npm install`. Expected: `npm run build` passes.
- [ ] **Step 2:** `npm i -D vitest`; `vitest.config.ts` (node env, `tests/**/*.test.ts`, alias `@` → root); scripts `test: vitest run`, `test:watch: vitest`.
- [ ] **Step 3: Failing test** `tests/lib/clock.test.ts`: with `setClock(() => new Date("2026-12-13T09:00:00Z"))`, `now().toISOString() === "2026-12-13T09:00:00.000Z"`; after `setClock(null)`, `now()` is within 1 s of `Date.now()`. Run → FAIL.
- [ ] **Step 4:** Implement `lib/clock.ts`. Run → PASS.
- [ ] **Step 5:** `.gitignore`: `.env*`, `!.env.example`, `.superpowers/`, `data/`. README: replace the scaffold paragraph with "Already scaffolded: just `npm install`."
- [ ] **Step 6:** `npm run build && npm run lint && npm test` pass. Commit `feat: scaffold Next.js app with Vitest`.

### Task 2: Types, contract doc, fixture-backed routes

**Files:** `lib/types.ts`, `lib/fixtures.ts`, `lib/http.ts`, `docs/api.md`, every `app/api/**/route.ts` listed above, `tests/api/contract.test.ts`.

**Interfaces:** Produces everything below. Later tasks replace a route's body; its response type never changes.

Record types (CamTrace.md §7.1; `?` fields are guesses reconciled in V1):

```ts
type ISO = string;
type Person = { id: string; full_name: string; full_name_kh: string; dob: string; identity_status: string };
type IdentityDocument = { id: string; person_id: string; document_type: string; document_number: string;
  status: "VALID" | "LOST" | "REVOKED" | "EXPIRED" };
type Verification = { id: string; person_id: string; requester_id: string; check_type: string; checked_at: ISO;
  score: number | null; face_moi_score: number | null; liveness_score: number | null;
  incorrect_fields: string[]; document_id?: string };
type LostReport = { id: string; person_id: string; document_id: string; reported_at: ISO; status: string };
type Organization = { id: string; legal_name: string; kind: string; status: string;
  company_registration_date?: string; owner_id?: string };
type TaxRegistration = { id: string; organization_id: string; tin: string; status: string };
type Vehicle = { id: string; person_id: string; plate_number: string; status: "REGISTERED" | "SUSPENDED" | "TRANSFER_PENDING" };
type Coverage = { id: string; person_id: string; programme_code: string; status: string; valid_until: string; employer_id?: string };
type PaymentStatus = { id: string; person_id: string; status: "PAID" | "PENDING" | "FAILED"; amount: number };
type ServiceApplication = { id: string; person_id: string; service_id: string; submitted_at: ISO; status: string };
type HouseholdRelationship = { person_id: string; related_person_id: string; type: string; authority_status: string };
```

API types:

```ts
type Session = { role: "citizen"; personId: string } | { role: "bank"; institution: string } | { role: "nbc" };
type DemoPerson = { personId: string; name: string; nameKh: string; story: string };
type CheckItem = Verification & { requesterName: string; requesterKind: string | null; simulated: boolean };
type BusinessItem = Organization & { tax: TaxRegistration | null };
type Footprint = { person: Person; documents: IdentityDocument[]; checks: CheckItem[]; lostReports: LostReport[];
  businesses: BusinessItem[]; vehicles: Vehicle[]; employment: Coverage[]; payments: PaymentStatus[];
  applications: ServiceApplication[] };
type RuleId = "used_after_lost" | "failed_face_match" | "new_business" | "ghost_company"
  | "mule_pattern" | "vehicle_transfer" | "unknown_application" | "nssf_failed";
type Level = "high" | "medium" | "confirm" | "info";
type RecordRef = { type: "verification" | "organization" | "vehicle" | "application" | "payment"; id: string };
type RuleHit = { rule: RuleId; level: Level; title: string; detail: string; recordRef: RecordRef };
type Alert = RuleHit & { id: string; personId: string; key: string; createdAt: ISO;
  response: "me" | "not_me" | null; caseId: string | null };
type Institution = "MOI" | "MOC" | "MPWT" | "MLVT" | "NBC";
type DisputeStatus = "ROUTED" | "UNDER_REVIEW" | "RESOLVED";
type Dispute = { caseId: string; personId: string; alertId: string; recordRef: RecordRef; requesterName: string | null;
  reason: string | null; routedTo: Institution[]; status: DisputeStatus; createdAt: ISO;
  history: { at: ISO; status: DisputeStatus | "RECEIVED"; note: string }[] };
type Signal = { status: "CLEAR" | "DISPUTED" | "LOST"; since?: ISO };
type HouseholdMember = { personId: string; name: string; type: string; authorityStatus: string };
type NbcRow = { institution: string; checks: number; disputes: number; disputeRate: number };
```

Routes (all documented in `docs/api.md` with method, auth, request body, response type, an example response and error codes):

| Method | Route | Auth | Response |
|---|---|---|---|
| POST | `/api/auth/login` | none | body `{ role: "citizen", personId } \| { role: "bank" } \| { role: "nbc" }` → `Session` + sets cookie |
| POST | `/api/auth/logout` | any | `{ ok: true }` |
| GET | `/api/auth/me` | any | `Session` or 401 |
| GET | `/api/demo-people` | none | `DemoPerson[]` |
| GET | `/api/footprint/:personId` | citizen (self or household) | `Footprint` |
| GET | `/api/people/:personId/alerts` | citizen (self or household) | `Alert[]` (newest first; also refreshes) |
| GET | `/api/people/:personId/household` | citizen (self) | `HouseholdMember[]` |
| POST | `/api/alerts/:alertId/respond` | citizen (owner or household) | body `{ response: "me" \| "not_me", reason? }` → `{ caseId: string \| null }` |
| GET | `/api/disputes/:caseId` | citizen (owner or household) | `Dispute` |
| GET | `/api/signal/:idNumber` | bank session or `x-api-key` | `Signal` |
| POST | `/api/simulate/check` | any session (demo) | body `{ personId, requesterId, faceScore }` → `{ check: CheckItem; newAlerts: Alert[] }` |
| POST | `/api/simulate/reset` | any session, only if `ALLOW_DEMO_RESET=true` | `{ ok: true }` |
| GET | `/api/nbc/summary` | nbc session | `NbcRow[]` |

In V0 every route returns fixtures from `lib/fixtures.ts` (Dara's footprint, her 2 alerts, one dispute, signal `DISPUTED`, etc.) with **no auth**, so the frontend can build every screen tonight. `docs/api.md` marks each route's state (`stub` / `real`) and the frontend should not rely on fixture IDs.

- [ ] **Step 1: Failing test** `tests/api/contract.test.ts`: call each route handler; assert status 200 and the presence of every top-level key of its response type (e.g. footprint has `person, documents, checks, lostReports, businesses, vehicles, employment, payments, applications`; signal `status` ∈ `CLEAR|DISPUTED|LOST`). Run → FAIL.
- [ ] **Step 2:** Implement types, fixtures, `lib/http.ts` (`jsonError(status, message)`, `withErrors(fn)` mapping known errors to status codes) and the stub routes. Run → PASS.
- [ ] **Step 3:** Write `docs/api.md`; link it from README's Backend API section (replace the table with a link + one-line summary).
- [ ] **Step 4: Checkpoint V0** — `npm run build && npm run lint && npm test`; `npm run dev`, curl three routes. Commit `feat: publish API contract with fixture-backed routes`.
- [ ] **Step 5: Ship to the frontend** — **ask the human** before merging `docs/readme` and `feat/scaffold` into `main` and pushing (shared branch). Then tell the frontend team: pull `main`, read `docs/api.md`.

---

## V1 Real footprint

### Task 3: Mock seed and MockSource

**Files:** `lib/source.ts` (interface), `lib/mock/seed.ts`, `lib/mock/source.ts`, `tests/lib/mock-source.test.ts`.

**Interfaces:** Produces `DataSource` (methods: `getPerson(id): Promise<Person|null>`, `getDocuments`, `getVerifications`, `getLostReports`, `getOrganizations`, `getVehicles`, `getCoverages` (NSSF only), `getPaymentStatuses`, `getApplications`, `getHouseholdRelationships` — each `(personId) => Promise<T[]>` — plus `getTaxRegistrations(organizationId)`, `getOrganization(id): Promise<Organization|null>`); `createSeed(now: Date): Seed`; `class MockSource implements DataSource`.

Seed (dates relative to `now`):

| ID | Data |
|---|---|
| `p-sokha` | doc `010000001` VALID; 2 checks by `org-angkor-bank` ("Angkor Demo Bank", `BANK`) 40 and 10 days ago, face 0.95, liveness 0.97; vehicle `2A-1234` REGISTERED |
| `p-dara` | doc `d-dara-1` no. `010000002` LOST; lost report 7 days ago, `OPEN`; check `v-dara-1` by `org-wallet-x` ("Wallet X", `EWALLET`) 1 day ago, face 0.42, liveness 0.55, `document_id: "d-dara-1"` |
| `p-srey` | doc `010000003` VALID; org `org-golden-lotus` ("Golden Lotus Trading Co.", `COMPANY`, ACTIVE, registered 20 days ago, `owner_id: "p-srey"`); no tax registration |
| `p-rithy` | doc `010000004` VALID; relationship `{ person_id: "p-rithy", related_person_id: "p-srey", type: "GUARDIAN", authority_status: "ACTIVE" }` |

- [ ] **Step 1: Failing tests:** Dara doc LOST, lost report exactly 7 days before `now`, check face 0.42 by `org-wallet-x`; Srey 1 org 20 days old and `getTaxRegistrations("org-golden-lotus")` → `[]`; Sokha 2 checks, 1 vehicle; Rithy relationship → `p-srey`; unknown person → `null` / `[]`. Run → FAIL.
- [ ] **Step 2:** Implement. Run → PASS. Commit `feat: add seeded mock data source`.

### Task 4: CamDX client, CamdxSource, sandbox smoke

**Files:** `lib/camdx.ts`, `lib/source.ts` (`getDataSource`), `scripts/sandbox-smoke.ts`, `tests/lib/camdx.test.ts`; `package.json` (`sandbox:smoke: tsx --env-file=.env.local scripts/sandbox-smoke.ts`, `npm i -D tsx`).

**Interfaces:**
- `class CamdxError extends Error { status: number }`
- `camdxGet<T>(path, query?): Promise<T | null>` — `null` on 404; throws `CamdxError` otherwise on non-2xx / network error.
- `camdxList<T>(path, query?): Promise<T[]>` — pages `limit=100&offset=0,100,…` until a short page.
- `extractItems<T>(json: unknown): T[]` — bare array, `{ data }`, `{ items }`; else `[]`.
- `clearCamdxCache()`; GETs cached 30 s by URL.
- `class CamdxSource implements DataSource` — paths from CamTrace.md §7.1; maps sandbox field names to our types at the edge.
- `getDataSource(): DataSource` — person IDs starting `p-` → `MockSource` (the 4 demo stories); everything else → `CamdxSource`; `USE_MOCK=true` forces mock for all. `resetMockSource()` re-seeds.

- [ ] **Step 1: Failing tests** (stub `fetch`; env `CAMDX_BASE_URL=https://sandbox.test`, `CAMDX_TOKEN=camdx_test`): Bearer header and URL `https://sandbox.test/moi/open-api/v1/people/p1`; 404 → `null`; 500 → `CamdxError(500)`; 100 + 30 items → 2 requests, 130 items; `extractItems` cases; `getDataSource` routing for `p-dara` vs `abc123`. Run → FAIL.
- [ ] **Step 2:** Implement. Run → PASS.
- [ ] **Step 3:** Smoke script: takes a person ID, calls every `CamdxSource` method, prints count + first item's keys per section, exits non-zero on `CamdxError`. Run against the human's sandbox IDs. **Ledger every field-name or path mismatch** and fix the mapping in `CamdxSource` (the §7.1 `/moi/` path question, list shape, document-number field). Update CamTrace.md §7.1 with what's true.
- [ ] **Step 4:** Commit `feat: add CamDX client and sandbox smoke script`.

### Task 5: Session, real footprint and household

**Files:** `lib/session.ts`, `lib/demo-people.ts`, `lib/footprint.ts`, `db/schema.sql`, `lib/store/types.ts` + `lib/store/sqlite.ts` + `lib/store/index.ts` (enrollments + simulated checks tables only for now), real `auth/*`, `demo-people`, `footprint`, `household` routes; tests `tests/lib/session.test.ts`, `tests/lib/footprint.test.ts`, `tests/api/footprint.test.ts`; `npm i jose`.

**Interfaces:**
- `getSession(req: Request): Promise<Session | null>`; `sessionCookie(s: Session): string` (Set-Cookie value; HS256 JWT signed with `SESSION_SECRET`, `HttpOnly; SameSite=Lax; Path=/; Max-Age=28800`, `Secure` in production).
- `requireCitizenAccess(req, personId): Promise<Session>` — allows the session's own person, or a person the session's person has an `ACTIVE` household relationship to; throws `UnauthorizedError` (401, no session) / `ForbiddenError` (403).
- Login: `citizen` must be a `DemoPerson`; `bank` → `{ role: "bank", institution: "Demo Bank" }`; `nbc` → `{ role: "nbc" }`.
- `DEMO_PEOPLE` = the 4 mock people + the human's sandbox IDs (names fetched at build time are not needed; hard-code them).
- `Store` (this task): `enroll(personId): Promise<void>`, `enrolled(): Promise<string[]>`, `addSimulatedCheck(v: Verification): Promise<void>`, `simulatedChecks(personId): Promise<Verification[]>`, `reset(): Promise<void>`. `getStore()` opens `DATABASE_PATH` (default `data/camtrace.db`, creating `data/`), runs `db/schema.sql` (`create table if not exists`), and caches the instance on `globalThis`; `vitest.config.ts` sets `DATABASE_PATH=:memory:` and tests call `reset()` in `beforeEach`.
- `buildFootprint(personId): Promise<Footprint | null>` — parallel fetch; merges simulated checks (`simulated: true`); checks newest first; `requesterName` falls back to `requester_id`; `BusinessItem.tax` = first ACTIVE tax reg, else first, else null; enrolls the person.

- [ ] **Step 1: Failing tests:** login as `p-dara` → cookie; `me` returns the session; footprint `p-dara` with Dara's cookie → 200, `checks[0].requesterName === "Wallet X"`; with no cookie → 401; Dara's cookie on `p-sokha` → 403; Rithy's cookie on `p-srey` → 200 (household); Srey `businesses[0].tax === null`; unknown person → 404; data source throwing `CamdxError` → 502; household of `p-rithy` → `[{ personId: "p-srey", type: "GUARDIAN", ... }]`. Run → FAIL.
- [ ] **Step 2:** Implement; replace those routes' fixtures. Run → PASS.
- [ ] **Step 3: Checkpoint V1** — smoke script exits 0; `npm run dev`, log in via curl as a sandbox person, `/api/footprint/<id>` shows real records; another ID → 403; tests/build/lint pass. Update `docs/api.md` states. Commit `feat: real footprint with session access control`; open PR.

---

## V2 Alerts in the database

### Task 6: MVP rules

**Files:** `lib/rules.ts`, `tests/lib/rules.test.ts`.

**Interfaces:** `runRules(fp: Footprint, now: Date): RuleHit[]`.

| Rule | Fires when | Level | Title |
|---|---|---|---|
| `used_after_lost` | check `checked_at` > `reported_at` of a lost report whose document is still `LOST`; if the check has `document_id`, only that document counts | high | `${requesterName} checked your reported-lost ID` |
| `failed_face_match` | `face_moi_score < 0.6` or `liveness_score < 0.6` (nulls ignored) or `incorrect_fields.length > 0` | high | `${requesterName} checked your ID, face match low` |
| `new_business` | `owner_id === person.id` and registered within 30 days of `now` | confirm | `You are listed as owner of ${legal_name}` |
| `ghost_company` | `status === "ACTIVE"` and (`tax === null` or `tax.status !== "ACTIVE"`) | medium | `${legal_name} has no tax registration` |

`detail`: one sentence with the date (`"12 Dec 2026"` format) and, for face rules, the scores (`"Face match 0.42, liveness 0.55."`).

- [ ] **Step 1: Failing tests:** Dara-shaped → exactly `used_after_lost` + `failed_face_match`, both high, `recordRef {verification, v-dara-1}`, title `"Wallet X checked your reported-lost ID"`; check before the report → no `used_after_lost`; document back to VALID → none; null scores + no incorrect fields → no `failed_face_match`; `incorrect_fields: ["dob"]` → fires; Srey-shaped → `new_business` + `ghost_company`; 31-day-old business → no `new_business`; ACTIVE tax → no `ghost_company`; Sokha-shaped → `[]`. Run → FAIL.
- [ ] **Step 2:** Implement. Run → PASS. Commit `feat: add MVP risk rules`.

### Task 7: Alerts and disputes in SQLite

**Files:** extend `db/schema.sql`, `lib/store/types.ts` + `lib/store/sqlite.ts`, `lib/alerts.ts`, `lib/disputes.ts`, real `people/[personId]/alerts`, `alerts/[alertId]/respond`, `disputes/[caseId]` routes; tests `tests/lib/store.test.ts`, `tests/lib/alerts.test.ts`, `tests/api/disputes.test.ts`.

**Interfaces:**
- Schema: `enrollments(person_id pk, enrolled_at, telegram_chat_id null)`, `alerts(id pk, person_id, key, rule, level, title, detail, record_type, record_id, created_at, response null, case_id null, unique(person_id, key))`, `disputes(case_id pk, person_id, alert_id unique, record_type, record_id, requester_name null, reason null, routed_to text /* JSON */, status, created_at, history text /* JSON */)`, `simulated_checks(id pk, person_id, data text /* JSON */, created_at)`, `signal_checks(id integer pk autoincrement, institution, id_number_hash, status, checked_at)`.
- Store adds: `upsertAlerts(personId, hits: RuleHit[]): Promise<Alert[]>` (inserts only new keys, `insert or ignore`; returns all of the person's alerts newest first), `listAlerts(personId)`, `getAlert(id)`, `setAlertResponse(id, response, caseId): Promise<boolean>` (false if already answered — conditional update `where response is null`), `createDispute(d)`, `getDispute(caseId)`, `disputesForPerson(personId)`, `allDisputes()`, `logSignalCheck(institution, idNumberHash, status)`, `signalChecks()`.
- `refreshAlerts(personId): Promise<{ alerts: Alert[]; created: Alert[] } | null>`.
- `routeDispute(ref, requesterKind): Institution[]` — verification → `["MOI"]` + `"NBC"` if kind ∈ `BANK|EWALLET|MFI`; organization → `["MOC"]`; vehicle → `["MPWT"]`; application → `["MOI"]`; payment → `["MLVT"]`.
- `respondToAlert(alertId, response, reason?): Promise<{ caseId: string | null }>`; throws `NotFoundError` / `ConflictError`. Case ID `CT-` + 6 uppercase alphanumerics. History `[RECEIVED "Report received", ROUTED "Sent to MOI, NBC"]`.

- [ ] **Step 1: Failing tests:** store (dedupe by key; `setAlertResponse` returns false the second time); `refreshAlerts("p-dara")` → 2 alerts, again → still 2 and `created: []`; Srey → `new_business` + `ghost_company`; Sokha → `[]`; Dara `not_me` → `CT-XXXXXX`, routed `["MOI","NBC"]`; `me` → `caseId: null`, no dispute; second response → 409; unknown → 404; `{ response: "maybe" }` → 400; `GET /api/disputes/<id>` → history length 2; another citizen → 403. Run → FAIL.
- [ ] **Step 2:** Implement. Run → PASS.
- [ ] **Step 3: Checkpoint V2** — `npm run dev`: Dara 2 high alerts, Srey 2, Sokha 0; call twice → no duplicates; restart `npm run dev` → alerts still there (`data/camtrace.db` exists). Commit `feat: persist alerts and disputes in SQLite`; open PR.

---

## V3 Report + bank

### Task 8: Signal API

**Files:** `lib/signal.ts`, real `signal/[idNumber]` route, `tests/lib/signal.test.ts`.

**Interfaces:** `getSignal(idNumber): Promise<Signal>` — finds the person by `document_number` among enrolled people ∪ `DEMO_PEOPLE`; `DISPUTED` (since = earliest dispute not `RESOLVED`) > `LOST` (any document `LOST`; since = its lost report) > `CLEAR`. Unknown → `{ status: "CLEAR" }`. Route auth: bank session, or header `x-api-key` matching one entry of `BANK_API_KEYS` (format `key1:Institution One,key2:Institution Two`); else 401. Every call logs `logSignalCheck(institution, sha256(idNumber), status)`.

- [ ] **Step 1: Failing tests:** Sokha `010000001` → `{ status: "CLEAR" }` (no `since` key); Dara before dispute → LOST with lost-report date; after `not_me` → DISPUTED; `999999999` → CLEAR; body keys ⊆ `{status, since}`; no key → 401; valid key → 200 and one audit row with a 64-hex hash (not the raw number). Run → FAIL.
- [ ] **Step 2:** Implement. Run → PASS. Commit `feat: add bank signal API with key auth and audit`.

### Task 9: Simulate, reset, demo-path test

**Files:** real `simulate/check` and `simulate/reset` routes, `tests/api/simulate.test.ts`, `tests/demo-paths.test.ts`; delete `lib/fixtures.ts` if no route still uses it.

**Interfaces:**
- `POST /api/simulate/check` — creates `Verification { id: "sim-" + uuid, check_type: "EKYC", checked_at: now, face_moi_score = liveness_score = score = faceScore, incorrect_fields: [], document_id: first document }`, stores it, runs `refreshAlerts`, returns `{ check, newAlerts: created }`. 400 if `faceScore` ∉ [0, 1] or body invalid; 404 if person or requester unknown.
- `POST /api/simulate/reset` — 403 unless `ALLOW_DEMO_RESET=true`; clears alerts, disputes, simulated checks and enrollments for mock (`p-`) people only, re-seeds mock data.

- [ ] **Step 1: Failing tests:** Dara + Wallet X + 0.42 → `newAlerts` = `used_after_lost` + `failed_face_match` for the new check; Sokha + Angkor + 0.95 → `[]`; 1.5 → 400; unknown requester → 404; reset without the flag → 403; with it → simulated alerts gone.
- [ ] **Step 2: Demo-path test** `tests/demo-paths.test.ts` (route handlers only, following CamTrace.md §14): **Sokha** footprint 1 doc / 2 checks / 1 vehicle, alerts `[]`, signal CLEAR. **Dara** signal LOST → simulate → 2 high → `not_me` on `used_after_lost` → dispute routed incl. MOI → signal DISPUTED. **Srey** via Rithy's session: household lists `p-srey` → alerts `new_business` + `ghost_company` → `not_me` on `ghost_company` → routed `["MOC"]`. Run → FAIL, implement, → PASS.
- [ ] **Step 3: Checkpoint V3** — `npm run build && ALLOW_DEMO_RESET=true npm start`; curl: login (save cookie) → reset → signal `010000002` with `x-api-key` → LOST → simulate Dara → respond `not_me` → dispute ROUTED to MOI, NBC → signal → DISPUTED. `docs/api.md` all routes `real`. Commit `feat: simulate check, reset and demo-path test`; open PR; **ask the human** to merge so the frontend switches from fixtures to real data.

---

## V4 Extras

### Task 10: NBC summary, Telegram

**Files:** `lib/nbc.ts`, real `nbc/summary` route, `lib/telegram.ts`, hook into `refreshAlerts`; tests `tests/lib/nbc.test.ts`, `tests/lib/telegram.test.ts`; `.env.example` (add `DATABASE_PATH`, `SESSION_SECRET`, `BANK_API_KEYS`, `ALLOW_DEMO_RESET`, `TELEGRAM_DEMO_CHAT_ID`).

**Interfaces:**
- `nbcSummary(): Promise<NbcRow[]>` — checks of enrolled ∪ demo people grouped by `requesterName`; disputes = disputes whose `requesterName` matches; `disputeRate` rounded to 2 dp; sorted by rate desc. Route: nbc session only.
- `notify(personId, alert): Promise<void>` — only for `level === "high"`; chat = enrollment's `telegram_chat_id` ?? `TELEGRAM_DEMO_CHAT_ID`; no-op if no token or chat; message `🔴 ${title}\n${detail}\nOpen CamTrace to respond.`; never throws (log and continue).

- [ ] **Step 1: Failing tests:** after Dara flow, Wallet X row `{ checks: 2, disputes: 1, disputeRate: 0.5 }` first; citizen session → 403; `notify` calls `https://api.telegram.org/bot<token>/sendMessage` once for a high alert, never for `confirm`, and swallows a 500. Run → FAIL → implement → PASS.
- [ ] **Step 2: Checkpoint V4** — `npm run build && npm start` on the demo laptop: NBC summary lists Wallet X first after the Dara flow; a simulated Dara check sends a Telegram message to the demo phone (if configured). Commit `feat: NBC summary and Telegram alerts`; open PR.

---

## V5 Hardening + freeze

### Task 11: Demo-laptop verification and freeze

- [ ] **Step 1:** On the demo laptop with `npm run build && npm start`, run all 3 demo paths with the frontend, reset between runs, twice in a row. Fix only failures found; each fix gets a failing test first.
- [ ] **Step 2:** Confirm 401/403/404/502 return `{ error }` with no stack traces in production mode.
- [ ] **Step 2b:** Turn Wi-Fi off and confirm the 3 mock demo paths still work (sandbox people show a clear error, not a crash). Record the backup demo video.
- [ ] **Step 3:** Update README (Quick start env vars, `docs/api.md` link, how to reset the demo) and CamTrace.md §12.4–12.5.
- [ ] **Step 4: Checkpoint V5 (11:30)** — `npm test && npm run build && npm run lint` pass; demo paths pass twice on the demo laptop; **ask the human** before tagging `main` as `demo-freeze` and pushing the tag.
