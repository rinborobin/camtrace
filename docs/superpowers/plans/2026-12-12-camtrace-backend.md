# CamTrace Backend Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the CamTrace backend (data layer, risk rules, alerts, disputes, bank signal and demo endpoints) as Next.js API routes, in milestones that each end at a checkpoint the team can verify.

**Architecture:** One `DataSource` interface with two implementations, seeded mock data (`USE_MOCK=true`) and the CamDX sandbox (`USE_MOCK=false`), selected in `lib/source.ts`. `lib/footprint.ts` joins all sections for one person; `lib/rules.ts` is pure functions over a footprint; `lib/store.ts` is an in-memory store (alerts, disputes, simulated checks, enrolled people) kept on `globalThis`. API routes are thin wrappers that call `lib/`.

**Tech Stack:** Next.js (App Router, latest from `create-next-app`), TypeScript (strict), Vitest, Node 20+ (dev machine has Node 26).

**Spec:** `CamTrace.md` (§6–§8, §10, §12) and `README.md` (Backend API, Risk rules, MVP scope). Read both before starting.

## Global Constraints

- The CamDX token is read only on the server (`process.env.CAMDX_TOKEN`); never use a `NEXT_PUBLIC_` variable for it; never call CamDX from client code.
- All CamDX requests send `Authorization: Bearer ${CAMDX_TOKEN}`; lists page with `limit=100` and `offset`.
- `USE_MOCK=true` must work with no `CAMDX_BASE_URL` / `CAMDX_TOKEN` set.
- Never store record contents from CamDX. The store may hold only: alerts (rule, level, title, detail, record ref), disputes, simulated checks, enrolled person IDs, settings.
- The bank signal returns only `{ status: "CLEAR" | "DISPUTED" | "LOST", since? }`: no name, no person ID.
- Route handlers return JSON via `Response.json(...)`; errors are `{ error: string }` with status 400 / 404 / 409 / 502.
- Dynamic route params are a Promise: `{ params }: { params: Promise<{ personId: string }> }`.
- Import alias `@/*` maps to the repo root.
- Commit messages use Conventional Commits and end with the attribution line from the session.

## Milestones and checkpoints

Each milestone is one branch and one PR into `main`. A milestone is done only when its checkpoint passes; then the PR is reviewed and merged.

| Milestone | Branch | Tasks | Checkpoint (all must pass) |
|---|---|---|---|
| **M0 Scaffold** | `feat/scaffold` | 1 | `npm run build`, `npm run lint`, `npm test` pass; `npm run dev` serves the default page |
| **M1 Data layer** | `feat/data-layer` | 2–3 | Seed and CamDX client tests pass; `getDataSource()` picks mock/real from `USE_MOCK` |
| **M2 Footprint API** ⭐ unblocks frontend | `feat/footprint-api` | 4 | `curl localhost:3000/api/footprint/p-dara` returns the full footprint; `/api/demo-people` and `/api/people/p-rithy/household` work. **Merge immediately and tell Frontend 1** |
| **M3 Alerts** | `feat/alerts` | 5–6 | `/api/people/p-dara/alerts` → 2 high alerts; `p-srey` → new business + ghost company; `p-sokha` → none; calling it twice creates no duplicates |
| **M4 Report loop** ⭐ demo-complete | `feat/report-loop` | 7–10 | `tests/demo-paths.test.ts` passes: the full Sokha, Dara and Grandma Srey demo paths run end to end through the route handlers. Manual curl walk-through in Task 10 also passes |
| **M5 Extras** (nice to have) | `feat/extras` | 11–12 | `/api/nbc/summary` returns disputes by institution; the 4 extra rules pass their tests |
| **M6 Real sandbox** | `feat/sandbox` | 13 | `npm run sandbox:smoke -- <personId>` prints every section with no errors; QA has filled in the field-name notes; app runs with `USE_MOCK=false` |

Suggested timing (README timeline): M0–M2 Day 1 evening, M3 Day 1 night, M4 Day 2 morning, M5–M6 if time. M6 can run in parallel with M3–M4 if QA has the sandbox token.

## Review Focus

1. **Vercel runs several serverless instances, so in-memory state is not shared.** An alert or dispute created by one request may be missing in the next. Expected: the live demo is stable. Mitigation (Task 10 checkpoint): rehearse and run the demo on `npm run build && npm start` (one process) or a single-instance host; only add a Supabase store if the team must demo from Vercel.
2. **Verifications with no face check** (`face_moi_score` / `liveness_score` null, e.g. data-only checks). Expected: no "failed face match" alert from a null score. Test in Task 5.
3. **Unknown ID number at the bank screen.** Expected: `CLEAR`, never a 404 or any hint whether the person exists. Test in Task 8.
4. **Responding to the same alert twice, or to an unknown alert.** Expected: second response → 409; unknown → 404; no second dispute. Test in Task 7.
5. **CamDX down or returning an unexpected list shape.** Expected: footprint returns 502 `{ error }`, not a crash; list parser accepts a bare array, `{ data: [] }` or `{ items: [] }`. Tests in Task 3 and Task 4.

---

## File structure

```
lib/
  clock.ts          # now() with a test override
  types.ts          # CamDX record types, Footprint, Alert, Dispute, Signal
  source.ts         # DataSource interface + getDataSource()
  camdx.ts          # CamDX fetch client + CamdxSource
  mock/seed.ts      # createSeed(now): the 3 demo people + orgs
  mock/source.ts    # MockSource implements DataSource
  demo-people.ts    # DEMO_PEOPLE list for the login screen
  footprint.ts      # buildFootprint(personId)
  rules.ts          # runRules(footprint, now)
  store.ts          # getStore(): in-memory store on globalThis
  alerts.ts         # refreshAlerts(personId)
  disputes.ts       # routeDispute(), respondToAlert()
  signal.ts         # getSignal(idNumber)
  nbc.ts            # nbcSummary() (M5)
  http.ts           # json error helpers
app/api/
  demo-people/route.ts
  footprint/[personId]/route.ts
  people/[personId]/alerts/route.ts
  people/[personId]/household/route.ts
  alerts/[alertId]/respond/route.ts
  disputes/[caseId]/route.ts
  signal/[idNumber]/route.ts
  simulate/check/route.ts
  simulate/reset/route.ts
  nbc/summary/route.ts
scripts/sandbox-smoke.ts
tests/  (mirrors lib/ and app/api/; plus demo-paths.test.ts)
```

---

## M0 Scaffold

### Task 1: Next.js app, Vitest and clock

**Files:**
- Create: Next.js scaffold files, `vitest.config.ts`, `lib/clock.ts`, `tests/lib/clock.test.ts`
- Modify: `package.json` (scripts), `README.md` (scaffold note), `.gitignore`

**Interfaces:**
- Produces: `now(): Date`, `setClock(fn: (() => Date) | null): void` in `lib/clock.ts`; `npm test` runs Vitest.

- [ ] **Step 1: Create branch** `git checkout -b feat/scaffold` from `main` (merge the `docs/readme` PR first, or branch from `docs/readme`).

- [ ] **Step 2: Scaffold into a temp folder** (create-next-app refuses a folder containing `README.md` / `CamTrace.md`):

```bash
npx create-next-app@latest .scaffold --typescript --tailwind --eslint --app --no-src-dir --use-npm --import-alias "@/*" --yes
```
Then copy everything from `.scaffold/` into the repo root **except** `README.md` and `.git`, delete `.scaffold/`, run `npm install`.
Expected: `npm run build` succeeds.

- [ ] **Step 3: Add Vitest** — `npm i -D vitest`; `vitest.config.ts` with `test.environment = "node"`, `test.include = ["tests/**/*.test.ts"]`, `resolve.alias = { "@": <repo root> }`; scripts `"test": "vitest run"`, `"test:watch": "vitest"`.

- [ ] **Step 4: Write failing test** `tests/lib/clock.test.ts`:

```ts
it("returns the override while set, real time after reset", () => {
  setClock(() => new Date("2026-12-13T09:00:00Z"));
  expect(now().toISOString()).toBe("2026-12-13T09:00:00.000Z");
  setClock(null);
  expect(Math.abs(now().getTime() - Date.now())).toBeLessThan(1000);
});
```
Run `npm test` → FAIL (module not found).

- [ ] **Step 5: Implement `lib/clock.ts`**; run `npm test` → PASS.

- [ ] **Step 6: Housekeeping** — ensure `.gitignore` has `.env*` with `!.env.example`; in `README.md` replace the "First-time scaffold" paragraph with "The app is scaffolded; just `npm install`."

- [ ] **Step 7: Checkpoint M0** — `npm run build && npm run lint && npm test` all pass; `npm run dev` serves `localhost:3000`.

- [ ] **Step 8: Commit and open PR** `feat: scaffold Next.js app with Vitest`.

---

## M1 Data layer

### Task 2: Types, seed data and MockSource

**Files:**
- Create: `lib/types.ts`, `lib/source.ts` (interface only for now), `lib/mock/seed.ts`, `lib/mock/source.ts`
- Test: `tests/lib/mock-source.test.ts`

**Interfaces:**
- Produces in `lib/types.ts` (field names follow CamTrace.md §7.1; extra fields marked `?` are our guesses, reconciled in M6):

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
- Produces in `lib/source.ts`:

```ts
interface DataSource {
  getPerson(id: string): Promise<Person | null>;
  getDocuments(personId: string): Promise<IdentityDocument[]>;
  getVerifications(personId: string): Promise<Verification[]>;
  getLostReports(personId: string): Promise<LostReport[]>;
  getOrganizations(personId: string): Promise<Organization[]>;
  getTaxRegistrations(organizationId: string): Promise<TaxRegistration[]>;
  getVehicles(personId: string): Promise<Vehicle[]>;
  getCoverages(personId: string): Promise<Coverage[]>;        // NSSF only
  getPaymentStatuses(personId: string): Promise<PaymentStatus[]>;
  getApplications(personId: string): Promise<ServiceApplication[]>;
  getOrganization(id: string): Promise<Organization | null>;  // requester names
  getHouseholdRelationships(personId: string): Promise<HouseholdRelationship[]>;
}
```
- Produces: `createSeed(now: Date): Seed` and `class MockSource implements DataSource` (constructed with a `Seed`).

Seed values (all dates relative to `now`):

| ID | Data |
|---|---|
| `p-sokha` Sokha | doc `d-sokha-1` no. `010000001` VALID; 2 verifications by `org-angkor-bank` ("Angkor Demo Bank", kind `BANK`) 40 and 10 days ago, face 0.95, liveness 0.97, no incorrect fields; vehicle `2A-1234` REGISTERED |
| `p-dara` Dara | doc `d-dara-1` no. `010000002` status LOST; lost report `lr-dara-1` 7 days ago, status `OPEN`; verification `v-dara-1` by `org-wallet-x` ("Wallet X", kind `EWALLET`) 1 day ago, face 0.42, liveness 0.55, `document_id: "d-dara-1"` |
| `p-srey` Grandma Srey | doc `d-srey-1` no. `010000003` VALID; organization `org-golden-lotus` ("Golden Lotus Trading Co.", kind `COMPANY`, ACTIVE, registered 20 days ago, `owner_id: "p-srey"`); **no** tax registration |
| `p-rithy` Rithy (Srey's grandson) | doc `d-rithy-1` no. `010000004` VALID; household relationship `{ person_id: "p-rithy", related_person_id: "p-srey", type: "GUARDIAN", authority_status: "ACTIVE" }` |

- [ ] **Step 1: Write failing tests** (`tests/lib/mock-source.test.ts`, fixed `now = 2026-12-13T09:00:00Z`):
  - `getPerson("p-dara")` → `full_name` defined; `getPerson("nope")` → `null`
  - Dara: documents `[0].status === "LOST"`; lost report `reported_at` is exactly 7 days before `now`; verification `face_moi_score === 0.42`, `requester_id === "org-wallet-x"`
  - Srey: one organization, registered 20 days before `now`, `getTaxRegistrations("org-golden-lotus")` → `[]`
  - Sokha: 2 verifications, 1 vehicle
  - Rithy: `getHouseholdRelationships("p-rithy")[0].related_person_id === "p-srey"`
  - Unknown person: every list method → `[]`

- [ ] **Step 2: Run** `npm test` → FAIL.
- [ ] **Step 3: Implement** types, interface, `createSeed`, `MockSource`.
- [ ] **Step 4: Run** `npm test` → PASS.
- [ ] **Step 5: Commit** `feat: add record types and seeded mock data source`.

### Task 3: CamDX client, CamdxSource and source selection

**Files:**
- Create: `lib/camdx.ts`, `tests/lib/camdx.test.ts`
- Modify: `lib/source.ts` (add `getDataSource`)

**Interfaces:**
- Consumes: `DataSource`, record types (Task 2); `createSeed`, `MockSource`; `now()`.
- Produces:
  - `class CamdxError extends Error { status: number }`
  - `camdxGet<T>(path: string, query?: Record<string, string>): Promise<T | null>` — `null` on 404, throws `CamdxError` on other non-2xx or network error.
  - `camdxList<T>(path: string, query?: Record<string, string>): Promise<T[]>` — requests `limit=100&offset=0,100,…` until a page returns fewer than 100 items.
  - `extractItems<T>(json: unknown): T[]` — accepts a bare array, `{ data: [] }` or `{ items: [] }`; anything else → `[]`.
  - `class CamdxSource implements DataSource` using the paths in CamTrace.md §7.1 (coverages with `programme_code=NSSF`; tax with `organization_id=`).
  - `getDataSource(): DataSource` in `lib/source.ts` — `USE_MOCK !== "false"` → a module-level `MockSource(createSeed(now()))`; else `CamdxSource`. Plus `resetMockSource(): void` (re-seeds with the current clock; used by tests and `/api/simulate/reset`).
  - GET responses cached in memory for 30 s keyed by full URL.

- [ ] **Step 1: Write failing tests** with `vi.stubGlobal("fetch", ...)` and env `CAMDX_BASE_URL=https://sandbox.test`, `CAMDX_TOKEN=camdx_test`:
  - sends `Authorization: Bearer camdx_test` to `https://sandbox.test/moi/open-api/v1/people/p1`
  - `camdxGet` returns `null` on 404; throws `CamdxError` with `status 500` on 500
  - `camdxList` with 100 + 30 items makes 2 requests (`offset=0`, `offset=100`) and returns 130
  - `extractItems([1])`, `extractItems({data:[1]})`, `extractItems({items:[1]})` → `[1]`; `extractItems({foo:1})` → `[]`
  - `getDataSource()` returns a `MockSource` when `USE_MOCK` is unset and a `CamdxSource` when `USE_MOCK=false`
- [ ] **Step 2: Run** `npm test` → FAIL.
- [ ] **Step 3: Implement** `lib/camdx.ts` and `getDataSource` / `resetMockSource`. Clear the cache between tests via an exported `clearCamdxCache()`.
- [ ] **Step 4: Run** `npm test` → PASS.
- [ ] **Step 5: Checkpoint M1** — `npm test && npm run build` pass.
- [ ] **Step 6: Commit and open PR** `feat: add CamDX client and data source selection`.

---

## M2 Footprint API

### Task 4: buildFootprint, footprint/demo-people/household routes

**Files:**
- Create: `lib/footprint.ts`, `lib/demo-people.ts`, `lib/http.ts`, `lib/store.ts` (minimal: enrolled people + simulated checks only; Task 6 extends it), `app/api/footprint/[personId]/route.ts`, `app/api/demo-people/route.ts`, `app/api/people/[personId]/household/route.ts`
- Test: `tests/lib/footprint.test.ts`, `tests/api/footprint.test.ts`

**Interfaces:**
- Consumes: `getDataSource()`, `CamdxError`.
- Produces:

```ts
type CheckItem = Verification & { requesterName: string; requesterKind: string | null; simulated: boolean };
type BusinessItem = Organization & { tax: TaxRegistration | null };   // first ACTIVE tax reg, else first, else null
type Footprint = { person: Person; documents: IdentityDocument[]; checks: CheckItem[]; lostReports: LostReport[];
  businesses: BusinessItem[]; vehicles: Vehicle[]; employment: Coverage[]; payments: PaymentStatus[];
  applications: ServiceApplication[] };
```
  - `buildFootprint(personId: string): Promise<Footprint | null>` — `null` if person not found; fetches sections in parallel; merges `getStore().simulatedChecks(personId)` into `checks` (`simulated: true`); sorts checks newest first; requester name falls back to the `requester_id` if the org lookup returns null; calls `getStore().enroll(personId)`.
  - `DEMO_PEOPLE: { personId: string; name: string; nameKh: string; story: string }[]` — Sokha, Dara, Grandma Srey, Rithy (QA replaces IDs with sandbox IDs in M6).
  - Store (minimal): `getStore().enroll(id)`, `.enrolled(): string[]`, `.addSimulatedCheck(v: Verification)`, `.simulatedChecks(personId): Verification[]`, `.reset()`.
  - `lib/http.ts`: `jsonError(status: number, message: string): Response`; `withCamdxErrors(fn: () => Promise<Response>): Promise<Response>` → maps `CamdxError` to 502.
  - Routes:
    - `GET /api/footprint/:personId` → 200 `Footprint` | 404 | 502
    - `GET /api/demo-people` → 200 `DEMO_PEOPLE`
    - `GET /api/people/:personId/household` → 200 `[{ personId, name, type, authorityStatus }]` (only `authority_status === "ACTIVE"`; name from `getPerson`)

- [ ] **Step 1: Write failing tests:**
  - `buildFootprint("p-dara")`: `checks[0].requesterName === "Wallet X"`, `checks[0].simulated === false`, `documents[0].status === "LOST"`
  - `buildFootprint("p-srey")`: `businesses[0].tax === null`
  - `buildFootprint("nope")` → `null`
  - a simulated check added to the store for `p-sokha` appears first with `simulated: true`
  - after `buildFootprint("p-dara")`, `getStore().enrolled()` contains `"p-dara"`
  - route `GET /api/footprint/p-dara` → 200 with keys `person, documents, checks, lostReports, businesses, vehicles, employment, payments, applications`; `/api/footprint/nope` → 404
  - route returns 502 `{ error }` when the data source throws `CamdxError` (stub `getDataSource` with `vi.spyOn`)
  - `GET /api/people/p-rithy/household` → `[{ personId: "p-srey", type: "GUARDIAN", ... }]`
- [ ] **Step 2: Run** → FAIL. **Step 3: Implement.** **Step 4: Run** → PASS.
- [ ] **Step 5: Update the contract** — add `payments[]` to the footprint row and add the `demo-people` and `household` rows in `README.md` (Backend API) and `CamTrace.md` §12.5.
- [ ] **Step 6: Checkpoint M2** — `npm run dev`, then:
  - `curl localhost:3000/api/footprint/p-dara` → JSON with Wallet X check, face 0.42
  - `curl localhost:3000/api/demo-people` → 4 people
  - `curl localhost:3000/api/people/p-rithy/household` → Grandma Srey
  - `npm test && npm run build && npm run lint` pass
- [ ] **Step 7: Commit, open PR, merge, tell Frontend 1** `feat: add footprint, demo-people and household APIs`.

---

## M3 Alerts

### Task 5: MVP risk rules

**Files:**
- Create: `lib/rules.ts`, `tests/lib/rules.test.ts`

**Interfaces:**
- Consumes: `Footprint`.
- Produces:

```ts
type RuleId = "used_after_lost" | "failed_face_match" | "new_business" | "ghost_company"
  | "mule_pattern" | "vehicle_transfer" | "unknown_application" | "nssf_failed";
type Level = "high" | "medium" | "confirm" | "info";
type RecordRef = { type: "verification" | "organization" | "vehicle" | "application" | "payment"; id: string };
type RuleHit = { rule: RuleId; level: Level; title: string; detail: string; recordRef: RecordRef };
function runRules(fp: Footprint, now: Date): RuleHit[];
```

Rules (MVP, thresholds from CamTrace.md §8) and exact titles:

| Rule | Fires when | Level | Title |
|---|---|---|---|
| `used_after_lost` | a check's `checked_at` > `reported_at` of a lost report whose document is still `LOST`; if the check has `document_id`, only that document's report counts | high | `${requesterName} checked your reported-lost ID` |
| `failed_face_match` | `face_moi_score < 0.6` or `liveness_score < 0.6` (null scores ignored) or `incorrect_fields.length > 0` | high | `${requesterName} checked your ID, face match low` |
| `new_business` | business with `owner_id === person.id` and `company_registration_date` within 30 days of `now` | confirm | `You are listed as owner of ${legal_name}` |
| `ghost_company` | business `status === "ACTIVE"` and (`tax === null` or `tax.status !== "ACTIVE"`) | medium | `${legal_name} has no tax registration` |

`detail` is one plain sentence with the date and, for face rules, the scores (e.g. `"Checked on 12 Dec 2026. Face match 0.42, liveness 0.55."`). Every alert reads as a question in the UI ("Was this you?"), so titles state facts, not accusations.

- [ ] **Step 1: Write failing tests** (build small footprints inline with a `fp()` helper; `now = 2026-12-13T09:00:00Z`):
  - Dara-shaped footprint → exactly 2 hits: `used_after_lost` and `failed_face_match`, both `level "high"`, `recordRef { type: "verification", id: "v-dara-1" }`, title `"Wallet X checked your reported-lost ID"`
  - check **before** the lost report → no `used_after_lost`
  - lost report whose document is now `VALID` (found) → no `used_after_lost`
  - check with `face_moi_score: null, liveness_score: null, incorrect_fields: []` → no `failed_face_match`
  - `incorrect_fields: ["dob"]` with good scores → `failed_face_match`
  - Srey-shaped footprint → `new_business` + `ghost_company`
  - business registered 31 days ago → no `new_business`; ACTIVE business with ACTIVE tax → no `ghost_company`
  - Sokha-shaped footprint → `[]`
- [ ] **Step 2: Run** → FAIL. **Step 3: Implement** one function per rule, combined in `runRules`. **Step 4: Run** → PASS.
- [ ] **Step 5: Commit** `feat: add MVP risk rules`.

### Task 6: Store, refreshAlerts and alerts route

**Files:**
- Modify: `lib/store.ts`
- Create: `lib/alerts.ts`, `app/api/people/[personId]/alerts/route.ts`
- Test: `tests/lib/alerts.test.ts`, `tests/api/alerts.test.ts`

**Interfaces:**
- Consumes: `buildFootprint`, `runRules`, `now()`.
- Produces:

```ts
type Alert = RuleHit & { id: string; personId: string; key: string;   // key = `${rule}:${recordRef.type}:${recordRef.id}`
  createdAt: ISO; response: "me" | "not_me" | null; caseId: string | null };
```
  - Store adds: `upsertAlerts(personId: string, hits: RuleHit[]): Alert[]` (creates only hits whose `key` is new for that person; returns all of the person's alerts, newest first), `listAlerts(personId)`, `getAlert(id)`, `setAlertResponse(id, response, caseId)`.
  - `refreshAlerts(personId: string): Promise<Alert[] | null>` — `null` if person not found.
  - `GET /api/people/:personId/alerts` → 200 `Alert[]` | 404 | 502. This is the "poll": the frontend calls it on page load and every 60 s.

- [ ] **Step 1: Write failing tests:**
  - `refreshAlerts("p-dara")` → 2 alerts, both `response: null`
  - calling it twice → still 2 (dedupe by key)
  - `refreshAlerts("p-srey")` → rules `new_business` and `ghost_company`; `p-sokha` → `[]`; `nope` → `null`
  - route: `/api/people/p-dara/alerts` → 200, length 2; `/api/people/nope/alerts` → 404
  - `beforeEach`: `getStore().reset()`, `resetMockSource()`, fixed clock
- [ ] **Step 2: Run** → FAIL. **Step 3: Implement.** **Step 4: Run** → PASS.
- [ ] **Step 5: Checkpoint M3** — `npm run dev`; `curl localhost:3000/api/people/p-dara/alerts` twice → same 2 high alerts; `p-srey` → 2 alerts; `p-sokha` → `[]`; `npm test && npm run build && npm run lint` pass.
- [ ] **Step 6: Commit and open PR** `feat: add alert store and alerts API`.

---

## M4 Report loop

### Task 7: "This was not me" → dispute

**Files:**
- Create: `lib/disputes.ts`, `app/api/alerts/[alertId]/respond/route.ts`, `app/api/disputes/[caseId]/route.ts`
- Modify: `lib/store.ts`
- Test: `tests/lib/disputes.test.ts`, `tests/api/disputes.test.ts`

**Interfaces:**
- Consumes: store alerts, `getDataSource().getOrganization`, `now()`.
- Produces:

```ts
type Institution = "MOI" | "MOC" | "MPWT" | "MLVT" | "NBC";
type DisputeStatus = "ROUTED" | "UNDER_REVIEW" | "RESOLVED";
type Dispute = { caseId: string; personId: string; alertId: string; recordRef: RecordRef; reason: string | null;
  routedTo: Institution[]; status: DisputeStatus; createdAt: ISO;
  history: { at: ISO; status: DisputeStatus | "RECEIVED"; note: string }[] };
```
  - `routeDispute(ref: RecordRef, requesterKind: string | null): Institution[]` — verification → `["MOI"]`, plus `"NBC"` when requester kind is `BANK`, `EWALLET` or `MFI`; organization → `["MOC"]`; vehicle → `["MPWT"]`; application → `["MOI"]`; payment → `["MLVT"]`.
  - `respondToAlert(alertId: string, response: "me" | "not_me", reason?: string): Promise<{ caseId: string | null }>` — throws `NotFoundError` / `ConflictError` (exported from `lib/disputes.ts`).
  - Case ID format: `CT-` + 6 uppercase alphanumerics.
  - New dispute history: `[{status:"RECEIVED", note:"Report received"}, {status:"ROUTED", note:"Sent to MOI, NBC"}]` (note lists `routedTo`).
  - Store adds: `createDispute(d: Dispute)`, `getDispute(caseId)`, `disputesForPerson(personId)`, `allDisputes()`.
  - Routes: `POST /api/alerts/:alertId/respond` body `{ response, reason? }` → 200 `{ caseId }` | 400 bad body | 404 | 409 already answered. `GET /api/disputes/:caseId` → 200 `{ caseId, routedTo, status, history }` | 404.

- [ ] **Step 1: Write failing tests:**
  - `routeDispute({type:"verification",id:"x"}, "EWALLET")` → `["MOI","NBC"]`; organization → `["MOC"]`
  - Dara "not me" on the Wallet X alert → `caseId` matches `/^CT-[A-Z0-9]{6}$/`; dispute `routedTo ["MOI","NBC"]`; alert `response "not_me"`
  - "me" → `{ caseId: null }`, alert `response "me"`, no dispute created
  - second response to the same alert → 409; unknown alert → 404; body `{ response: "maybe" }` → 400
  - `GET /api/disputes/<caseId>` → history length 2, `status "ROUTED"`; unknown → 404
- [ ] **Step 2: Run** → FAIL. **Step 3: Implement.** **Step 4: Run** → PASS.
- [ ] **Step 5: Commit** `feat: add alert responses and dispute cases`.

### Task 8: Bank signal

**Files:**
- Create: `lib/signal.ts`, `app/api/signal/[idNumber]/route.ts`, `tests/lib/signal.test.ts`

**Interfaces:**
- Consumes: store (`enrolled`, `disputesForPerson`), `DEMO_PEOPLE`, `getDataSource().getDocuments / getLostReports`.
- Produces:
  - `type Signal = { status: "CLEAR" | "DISPUTED" | "LOST"; since?: ISO }`
  - `getSignal(idNumber: string): Promise<Signal>` — finds the person by matching `document_number` among enrolled people ∪ `DEMO_PEOPLE`; priority `DISPUTED` (since = earliest open dispute `createdAt`) > `LOST` (any document `LOST`; since = its lost report `reported_at`) > `CLEAR` (no `since`). Unknown number → `{ status: "CLEAR" }`.
  - `GET /api/signal/:idNumber` → 200 `Signal` (never 404).

- [ ] **Step 1: Write failing tests:**
  - `010000001` (Sokha) → `{ status: "CLEAR" }` with no `since` key
  - `010000002` (Dara) before any dispute → `LOST`, `since` = lost report date
  - after Dara's "not me" → `DISPUTED`, `since` = dispute `createdAt`
  - `999999999` → `{ status: "CLEAR" }`
  - response body has only the keys `status` and optionally `since`
- [ ] **Step 2: Run** → FAIL. **Step 3: Implement.** **Step 4: Run** → PASS.
- [ ] **Step 5: Commit** `feat: add disputed-ID signal for banks`.

### Task 9: Simulate bank check and demo reset

**Files:**
- Create: `app/api/simulate/check/route.ts`, `app/api/simulate/reset/route.ts`, `tests/api/simulate.test.ts`

**Interfaces:**
- Consumes: `getStore().addSimulatedCheck`, `refreshAlerts`, `getDataSource().getPerson / getOrganization / getDocuments`, `resetMockSource`, `now()`.
- Produces:
  - `POST /api/simulate/check` body `{ personId: string; requesterId: string; faceScore: number }` → creates a `Verification` `{ id: "sim-" + uuid, check_type: "EKYC", checked_at: now, face_moi_score: faceScore, liveness_score: faceScore, score: faceScore, incorrect_fields: [], document_id: <first document's id> }`, then `refreshAlerts(personId)`; returns 200 `{ check, newAlerts: Alert[] }` (alerts created by this call). 400 if body invalid or `faceScore` outside 0–1; 404 if person or requester not found.
  - `POST /api/simulate/reset` → clears the store and re-seeds mock data; 200 `{ ok: true }`. Returns 403 when `NODE_ENV === "production"` **and** `ALLOW_DEMO_RESET !== "true"` (set it on the demo machine).

- [ ] **Step 1: Write failing tests:**
  - simulate for `p-dara`, `org-wallet-x`, `0.42` → `newAlerts` has `used_after_lost` and `failed_face_match` for the new check; footprint now shows the check with `simulated: true`
  - simulate for `p-sokha`, `org-angkor-bank`, `0.95` → `newAlerts: []`
  - `faceScore: 1.5` → 400; unknown requester → 404
  - reset → `refreshAlerts` no longer returns the simulated alerts
- [ ] **Step 2: Run** → FAIL. **Step 3: Implement.** **Step 4: Run** → PASS.
- [ ] **Step 5: Commit** `feat: add simulate bank check and demo reset`.

### Task 10: Demo-path integration test and M4 checkpoint

**Files:**
- Create: `tests/demo-paths.test.ts`
- Modify: `README.md` and `CamTrace.md` §12.5 (add `simulate/reset`; add "Run the demo with `npm run build && npm start`" under Quick start)

**Interfaces:**
- Consumes: the route handlers only (import `GET`/`POST` from each `route.ts`).

- [ ] **Step 1: Write the test** with three `it` blocks that follow CamTrace.md §14, calling handlers in order:
  - **Sokha:** footprint has 1 document, 2 checks, 1 vehicle; alerts `[]`; signal `010000001` → CLEAR
  - **Dara:** signal `010000002` → LOST; simulate check (Wallet X, 0.42) → 2 high alerts; respond `not_me` on the `used_after_lost` alert → caseId; dispute `routedTo` includes `"MOI"`; signal → DISPUTED
  - **Grandma Srey:** household of `p-rithy` lists `p-srey`; alerts for `p-srey` → `new_business` + `ghost_company`; respond `not_me` on `ghost_company` → dispute `routedTo ["MOC"]`
- [ ] **Step 2: Run** `npm test` → PASS (all earlier tasks are in place; if it fails, fix the owning task's code, not the test).
- [ ] **Step 3: Update docs** as listed above.
- [ ] **Step 4: Checkpoint M4** — `npm run build && ALLOW_DEMO_RESET=true npm start`, then by hand:
  1. `curl -X POST localhost:3000/api/simulate/reset`
  2. `curl localhost:3000/api/signal/010000002` → LOST
  3. `curl -X POST localhost:3000/api/simulate/check -H "content-type: application/json" -d '{"personId":"p-dara","requesterId":"org-wallet-x","faceScore":0.42}'` → 2 new alerts
  4. `curl -X POST localhost:3000/api/alerts/<alertId>/respond -H "content-type: application/json" -d '{"response":"not_me"}'` → caseId
  5. `curl localhost:3000/api/disputes/<caseId>` → ROUTED to MOI, NBC
  6. `curl localhost:3000/api/signal/010000002` → DISPUTED
  - plus `npm test && npm run lint` pass
- [ ] **Step 5: Commit and open PR** `test: add end-to-end demo path test`.

---

## M5 Extras (nice to have)

### Task 11: NBC summary

**Files:**
- Create: `lib/nbc.ts`, `app/api/nbc/summary/route.ts`, `tests/lib/nbc.test.ts`

**Interfaces:**
- Consumes: store (`enrolled`, `allDisputes`), `buildFootprint`.
- Produces: `nbcSummary(): Promise<{ institution: string; checks: number; disputes: number; disputeRate: number }[]>` — groups all checks of enrolled people ∪ `DEMO_PEOPLE` by `requesterName`; `disputes` = disputes whose `recordRef` is one of that institution's checks; `disputeRate = disputes / checks` rounded to 2 decimals; sorted by `disputeRate` desc. `GET /api/nbc/summary` returns it.

- [ ] **Step 1: Failing test:** after Dara's simulated check + "not me" → Wallet X row `{ checks: 2, disputes: 1, disputeRate: 0.5 }` first; Angkor Demo Bank `{ checks: 2, disputes: 0, disputeRate: 0 }`.
- [ ] **Step 2–4:** run → FAIL, implement, run → PASS.
- [ ] **Step 5: Commit** `feat: add NBC dispute summary`.

### Task 12: Extra risk rules

**Files:**
- Modify: `lib/rules.ts`, `tests/lib/rules.test.ts`

**Interfaces:** adds four rules to `runRules`, using the `RuleId`s already declared in Task 5.

| Rule | Fires when | Level | Title |
|---|---|---|---|
| `mule_pattern` | ≥ 3 different `requester_id` among checks in the 7 days before `now` (recordRef = newest of those checks) | medium | `Your ID was checked by ${n} organisations this week` |
| `vehicle_transfer` | vehicle `status === "TRANSFER_PENDING"` | confirm | `Transfer pending for vehicle ${plate_number}` |
| `unknown_application` | application `submitted_at` within 30 days of `now` | confirm | `New application submitted in your name` |
| `nssf_failed` | payment `status === "FAILED"` | info | `An NSSF payment failed` |

- [ ] **Step 1: Failing tests:** one positive and one negative case per rule (e.g. 3 requesters in 7 days → hit; 3 requesters over 10 days → none).
- [ ] **Step 2–4:** run → FAIL, implement, run → PASS. Seeds stay unchanged, so the M4 demo test must still pass.
- [ ] **Step 5: Checkpoint M5** — `npm test && npm run build && npm run lint`; `curl localhost:3000/api/nbc/summary` shows Wallet X first after the Dara flow.
- [ ] **Step 6: Commit and open PR** `feat: add extra risk rules`.

---

## M6 Real sandbox

### Task 13: Sandbox smoke script and field reconciliation

**Files:**
- Create: `scripts/sandbox-smoke.ts`
- Modify: `package.json` (`"sandbox:smoke": "tsx --env-file=.env.local scripts/sandbox-smoke.ts"`, `npm i -D tsx`), `lib/types.ts` / `lib/camdx.ts` if field names differ, `lib/demo-people.ts`, `CamTrace.md` §7.1

**Interfaces:**
- Consumes: `CamdxSource`.

- [ ] **Step 1: Write the script** — takes a person ID argument, calls every `CamdxSource` method, prints for each section the item count and the keys of the first item, and exits non-zero on any `CamdxError`.
- [ ] **Step 2: Run** `npm run sandbox:smoke -- <sandbox person id>` (QA picks IDs from the sandbox). Compare printed keys with `lib/types.ts`.
- [ ] **Step 3: Fix mismatches** in `CamdxSource` by mapping sandbox fields to our types (keep our type names; map at the edge). Settle the open questions: real paths for businesses / vehicles / coverages (CamTrace.md §7.1 note), the list response shape, and the document number field name.
- [ ] **Step 4: Set real IDs** in `lib/demo-people.ts` for people who exist in the sandbox.
- [ ] **Step 5: Checkpoint M6** — script exits 0 for each demo person; `USE_MOCK=false npm run dev` shows a real footprint at `/api/footprint/<id>`; `npm test` still passes (tests use mock mode).
- [ ] **Step 6: Commit and open PR** `feat: reconcile CamDX sandbox fields`.
