# CamTrace API contract

The backend API the frontend builds against. **Shapes are frozen**: fields may be added, never removed or renamed. Any change is announced in the PR that makes it.

- All types are in [`lib/types.ts`](../lib/types.ts). Import them in the frontend: `import type { Footprint } from "@/lib/types"`.
- All responses are JSON. Errors are always `{ "error": "message" }` with status 400 / 401 / 403 / 404 / 409 / 502.
- Call the API from the browser with `fetch("/api/...")` (same origin; the session cookie is sent automatically). Never call CamDX from the browser.
- **State** says whether a route returns sample data (`stub`) or real data (`real`). Stubs ignore auth and return the same sample (mostly Dara) whatever the ID: don't rely on their IDs or dates.

## Auth (mock CamDigiKey)

**Log in first.** Routes marked **citizen** need a logged-in citizen who is the person in the URL, or their verified PARENT / GUARDIAN (family mode). Otherwise: 401 (not logged in) or 403 (not allowed). The login screen calls `GET /api/demo-people`, then `POST /api/auth/login`; the browser keeps the cookie, so later `fetch("/api/...")` calls just work. On a 401, send the user back to the login screen.

| Method | Route | State | Request | Response |
|---|---|---|---|---|
| POST | `/api/auth/login` | real | `LoginRequest`: `{ "role": "citizen", "personId": "PERSON-0001" }` or `{ "role": "bank" }` or `{ "role": "nbc" }` | `Session` + sets the `camtrace_session` cookie (8 h). 404 if the citizen isn't in `/api/demo-people` |
| POST | `/api/auth/logout` | real | — | `{ "ok": true }`, clears the cookie |
| GET | `/api/auth/me` | real | — | `Session`, or 401 when logged out |
| GET | `/api/demo-people` | real | — | `DemoPerson[]`: who to show on the login screen |

```json
// Session
{ "role": "citizen", "personId": "p-dara" }
{ "role": "bank", "institution": "Demo Bank" }
{ "role": "nbc" }
```

## Citizen

| Method | Route | Auth | State | Response |
|---|---|---|---|---|
| GET | `/api/footprint/:personId` | citizen | real | `Footprint` |
| GET | `/api/people/:personId/alerts` | citizen | real | `Alert[]`, newest first |
| GET | `/api/people/:personId/household` | citizen (self) | real | `HouseholdMember[]`: people this user can watch in family mode |
| POST | `/api/alerts/:alertId/respond` | citizen | real | body `RespondRequest` → `RespondResult` |
| GET | `/api/disputes/:caseId` | citizen | real | `Dispute` |

**Footprint**: everything under one ID. Values follow the sandbox: document `status` VALID / LOST / EXPIRED; lost report `status` VERIFIED / REPORTED / FORWARDED; payment `amount` is a number with `currency` (KHR). The dashboard's section cards map to these keys:

| Card | Key | Notes |
|---|---|---|
| ID documents | `documents` | `status`: VALID / LOST / REVOKED / EXPIRED |
| Who checked my ID | `checks` | newest first; show `requesterName`, `checked_at`, `face_moi_score`; `simulated: true` = created by the demo button |
| Businesses | `businesses` | `tax` is `null` when there is no tax registration |
| Vehicles | `vehicles` | `status`: REGISTERED / SUSPENDED / TRANSFER_PENDING |
| Employers / NSSF | `employment`, `payments` | `payments[].status`: PAID / PENDING / FAILED |
| Applications | `applications` | |
| (header) | `person`, `lostReports` | `full_name_kh` for the Khmer name |

```json
// Footprint (shortened)
{
  "person": { "id": "p-dara", "full_name": "Dara Sok", "full_name_kh": "សុខ តារា", "dob": "1998-04-02", "identity_status": "VERIFIED" },
  "documents": [{ "id": "d-dara-1", "document_type": "NATIONAL_ID", "document_number": "010000002", "status": "LOST" }],
  "checks": [{ "id": "v-dara-1", "requesterName": "Wallet X", "requesterKind": "EWALLET", "checked_at": "2026-12-12T08:30:00.000Z",
               "face_moi_score": 0.42, "liveness_score": 0.55, "incorrect_fields": [], "simulated": false }],
  "lostReports": [{ "id": "lr-dara-1", "document_id": "d-dara-1", "reported_at": "2026-12-06T02:00:00.000Z", "status": "REPORTED" }],
  "businesses": [{ "id": "org-dara-coffee", "legal_name": "Dara Coffee Cart", "status": "ACTIVE", "tax": { "tin": "K001-123456789", "status": "ACTIVE" } }],
  "vehicles": [{ "plate_number": "2B-5678", "status": "REGISTERED" }],
  "employment": [{ "programme_code": "NSSF", "status": "ACTIVE", "valid_until": "2027-06-30" }],
  "payments": [{ "status": "PAID", "amount": 12.5 }],
  "applications": [{ "service_id": "ID_CARD_REPLACEMENT", "submitted_at": "2026-12-06T03:00:00.000Z", "status": "SUBMITTED" }]
}
```

**Alert**: one per rule hit. Ask "Was this you?" with two buttons: *It was me* (`me`) and *This was not me* (`not_me`). Once `response` is set, show it instead of the buttons; if `caseId` is set, link to the case.

| `level` | Colour | Rules |
|---|---|---|
| `high` | 🔴 red | `used_after_lost`, `failed_face_match` |
| `medium` | 🟠 orange | `ghost_company`, `mule_pattern` |
| `confirm` | 🟠 orange | `new_business`, `vehicle_transfer`, `unknown_application` |
| `info` | 🟡 yellow | `nssf_failed` |

```json
// Alert
{
  "id": "al-1", "personId": "p-dara", "key": "used_after_lost:verification:v-dara-1",
  "rule": "used_after_lost", "level": "high",
  "title": "Wallet X checked your reported-lost ID",
  "detail": "Checked on 12 Dec 2026, after you reported this ID lost on 6 Dec 2026.",
  "recordRef": { "type": "verification", "id": "v-dara-1" },
  "createdAt": "2026-12-12T08:31:00.000Z", "response": null, "caseId": null
}
```

Calling the alerts route also checks for new activity. Call it on page load and every 60 seconds. A guardian in family mode can read and answer alerts for the person they look after.

Titles you'll see: `<org> checked your reported-lost ID`, `<org> checked your ID, face match low`, `<org> checked your ID, details didn't match`, `You are listed as owner of <company>`, `<company> has no tax registration`. `detail` is one ready-to-show sentence.

**Respond**: `POST /api/alerts/al-1/respond` with `{ "response": "not_me", "reason": "optional text" }` → `{ "caseId": "CT-7K2Q9X" }`; with `"me"` → `{ "caseId": null }`. One case per check: if two alerts are about the same check (e.g. lost ID + low face score), "not me" on the second returns the same `caseId`. Errors: 400 bad body, 404 unknown alert, 409 already answered.

**Dispute** (case status page):

```json
{
  "caseId": "CT-DEMO01", "personId": "p-dara", "alertId": "al-1",
  "recordRef": { "type": "verification", "id": "v-dara-1" }, "requesterName": "Wallet X", "reason": null,
  "routedTo": ["MOI", "NBC"], "status": "ROUTED", "createdAt": "2026-12-12T08:35:00.000Z",
  "history": [
    { "at": "2026-12-12T08:35:00.000Z", "status": "RECEIVED", "note": "Report received" },
    { "at": "2026-12-12T08:35:00.000Z", "status": "ROUTED", "note": "Sent to MOI, NBC" }
  ]
}
```

**Household member**: `{ "personId": "PERSON-0001", "name": "MAO Socheata", "type": "GUARDIAN", "authorityStatus": "VERIFIED" }` (sandbox) or `{ "personId": "p-srey", "name": "Srey Mao", "type": "GUARDIAN", "authorityStatus": "ACTIVE" }` (seeded). `name` is the person's registered name, not the login-screen label. In family mode, call the citizen routes with that `personId`.

## Bank

| Method | Route | Auth | State | Response |
|---|---|---|---|---|
| GET | `/api/signal/:idNumber` | bank session, or header `x-api-key` | real | `Signal` |

`{ "status": "DISPUTED", "since": "2026-12-12T08:35:00.000Z" }`. `status` is `CLEAR`, `DISPUTED` or `LOST`; `since` is missing for `CLEAR`. No personal data is ever returned. An unknown ID number returns `CLEAR`. Errors: 401 no credentials, 403 logged in but not as a bank, 400 ID number over 64 characters.

The bank screen logs in with `{ "role": "bank" }` and then calls the route with the cookie. Bank systems send `x-api-key` instead (keys in the server's `BANK_API_KEYS`). Every check is logged with the ID number hashed.

ID numbers to try: sandbox `DOC-0001` (MAO Socheata: LOST, then DISPUTED after her "not me"), `DOC-0002` (KEO Sophea: CLEAR). Offline: `010000002` (Dara), `010000001` (Sokha).

Bank screen suggestion: an input for the ID number, a *Check* button, and a big coloured result: green CLEAR (*proceed*), orange LOST (*verify in person*), red DISPUTED (*stop: owner reported misuse*).

## Demo controls

| Method | Route | State | Request | Response |
|---|---|---|---|---|
| POST | `/api/simulate/check` | real | `{ "personId": "PERSON-0001", "requesterId": "org-wallet-x", "faceScore": 0.42 }` (any logged-in user) | `SimulateCheckResult`: `{ check, newAlerts }`; `newAlerts` are the alerts this check caused |
| POST | `/api/simulate/reset` | real | — | `{ "ok": true }`; 403 unless the server has `ALLOW_DEMO_RESET=true`. Wipes alerts, cases and simulated checks: use between rehearsals |

The *Simulate bank check* button calls `simulate/check`, then the alerts page shows `newAlerts` straight away. Requesters for the demo: `org-wallet-x` (Wallet X, e-wallet) and `org-angkor-bank` (Angkor Demo Bank).

## NBC (regulator)

| Method | Route | Auth | State | Response |
|---|---|---|---|---|
| GET | `/api/nbc/summary` | nbc session | stub | `NbcRow[]`, highest dispute rate first |

`[{ "institution": "Wallet X", "checks": 2, "disputes": 1, "disputeRate": 0.5 }]`

## Demo people

| personId | Who | What the demo shows |
|---|---|---|
| `p-sokha` | Sokha | Clean footprint |
| `p-dara` | Dara | Lost ID used by Wallet X → 2 red alerts → "not me" → bank sees DISPUTED |
| `p-srey` | Grandma Srey | Company she never registered, no tax registration |
| `p-rithy` | Rithy | Srey's grandson; logs in and watches her in family mode |

**Which people appear** depends on the server:

- **Online** (`USE_MOCK=false` and a CamDX token): real sandbox people PERSON-0001 MAO Socheata (lost-ID story), PERSON-0055 KEO Ratanak (her guardian, family mode), PERSON-0002 KEO Sophea (clean), PERSON-0006 LY Sreymom (date of birth didn't match), plus seeded `p-srey` and `p-rithy`.
- **Offline** (`USE_MOCK=true`, or no token, e.g. on frontend laptops): seeded `p-dara`, `p-sokha`, `p-srey`, `p-rithy`. Same screens, no network needed.

Always build the login screen from `/api/demo-people`; never hard-code IDs.
