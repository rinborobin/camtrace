# CamTrace

> **Know where your ID is used.**
> CamTrace shows every Cambodian everything registered under their ID across ministries, alerts them the moment someone uses it, and turns each "This was not me" into a warning that protects every bank.

CamDX Hackathon 2026 (Techo Startup Center) · Working document for the team: idea, architecture, development guide, pitch and slide preparation.

---

## Table of contents

1. [Idea at a glance](#1-idea-at-a-glance)
2. [Problem](#2-problem)
3. [What already exists and the gap](#3-what-already-exists-and-the-gap)
4. [Solution](#4-solution)
5. [Users and personas](#5-users-and-personas)
6. [Architecture and data flow via CamDX](#6-architecture-and-data-flow-via-camdx)
7. [Data sources: real API vs proposed](#7-data-sources-real-api-vs-proposed)
8. [Risk rules](#8-risk-rules)
9. [Operating model: who runs it, who pays](#9-operating-model-who-runs-it-who-pays)
10. [Privacy and security](#10-privacy-and-security)
11. [Limits and honest answers](#11-limits-and-honest-answers)
12. [Development guide](#12-development-guide)
13. [Contribution guide](#13-contribution-guide)
14. [Demo script](#14-demo-script)
15. [Slide deck plan](#15-slide-deck-plan)
16. [Pitch scripts](#16-pitch-scripts)
17. [Judge Q&A preparation](#17-judge-qa-preparation)
18. [Roadmap](#18-roadmap)
19. [Glossary](#19-glossary)
20. [Sources](#20-sources)

---

## 1. Idea at a glance

| | |
|---|---|
| **Name** | CamTrace (fits the CamDX → CamDigiKey → CamTrace family) |
| **Tagline** | Know where your ID is used. |
| **Problem** | Scammers use real people's IDs to open mule bank accounts and register proxy businesses. Owners can't see it. |
| **Solution** | One view of everything under your ID + instant alerts + one-tap report + a shared "disputed ID" warning for banks. |
| **Built on** | CamDX (data exchange), CamDigiKey (login), MOI / MOC / MPWT / MLVT data. |
| **Main users** | Citizens. Banks and e-wallets use the warning signal; ministries and NBC receive reports. |
| **Operator** | Proposed: TSC / CamDX team, as part of CamDigiKey (like SIM Verifier in DG SuperApp). |
| **Business model** | Free for citizens; banks and e-wallets pay per signal check. |
| **Unique value** | Not a log, a **fraud defence loop**: report → shared warning → account blocked → regulator sees the pattern. |

---

## 2. Problem

Scam networks need **real Cambodian identities** to open bank accounts and register businesses. They rent, borrow or steal them.

- **Mule accounts.** Villagers have been persuaded to open bank accounts with their own ID cards, which were then sold to scammers. In one case, more than 20 bank accounts sold to scam networks were used to defraud victims of over $253,000.
- **Proxy businesses.** Police publicly warn people not to lend their identity or act as a proxy to register a business or open a bank account, even for family or friends.
- **National priority.** The IMF's annual review of Cambodia flagged persistent scam activity as a threat to economic growth.
- **Scale of ID checks.** In 2025 Cambodia had about 18.6 million deposit accounts, 4.3 million credit accounts and 18.9 million e-wallet accounts, each opened with an ID check.

**The core gap:** a citizen **cannot see where their identity is being used**. They find out only when police, a bank or a debt collector contacts them.

---

## 3. What already exists and the gap

| Existing | What it covers | What it misses |
|---|---|---|
| **SIM Verifier** (DG SuperApp) | SIM cards registered under your ID; links to bank/payment accounts | Businesses, vehicles, ID checks, applications |
| **CamDigiKey / MOI eKYC via CamDX** | Banks and institutions verify your ID | You can't see who verified you |
| **e-KYB** | Institutions verify businesses | Citizens can't see businesses registered under their name, no alerts |
| **Company ownership data** (Open Corporates) | Public search of MOC company owners | Manual search, no alerts |
| **Estonia (Data Tracker), Norway, Australia** | Citizens can see where their digital ID / data was used | Estonia does not notify; Australia refers misuse to police; none share reports as a warning to banks |

**Gap CamTrace fills:** combine four ministries' records around one person, alert in real time, route reports to the right institution, and share a disputed-ID signal with banks.

---

## 4. Solution

### 4.1 Four parts

1. **Footprint view**: everything under your ID on one screen
   - ID documents and status (valid / lost / expired): MOI
   - **Who checked my ID**, when, check type, face/liveness score: MOI
   - Businesses where you are the owner, plus tax status: MOC (+ MEF)
   - Vehicles in your name (incl. transfer pending): MPWT
   - Employers and NSSF payments: MLVT
   - Government applications submitted in your name: MOI, MOC, MPWT, MOEYS, MOSVY
2. **Smart alerts**: instant notification of anything new, with red flags (see [Risk rules](#8-risk-rules))
3. **One-tap report**: "This was not me" → case routed to MOI / MOC / MPWT / NBC, status tracked
4. **Fraud shield**: every report becomes a **disputed-ID signal** that banks and e-wallets check before opening an account

### 4.2 Extra features (nice to have)

- **Lost mode**: after reporting an ID lost, any new use is high risk
- **ID lock**: new ID checks need the owner's approval on their phone (later phase; needs bank cooperation)
- **Family mode**: watch an elderly parent's footprint with consent (verified household relationship)
- **Monthly summary** on Telegram

### 4.3 Core loop

```mermaid
flowchart LR
  A[ID checked by an institution] --> B[CamTrace alerts the owner]
  B -->|It was me| C[Marked as known]
  B -->|This was not me| D[Case to the right ministry]
  D --> E[Disputed-ID signal]
  E --> F[Banks warned before opening accounts]
  E --> G[NBC sees patterns by institution]
```

---

## 5. Users and personas

### 5.1 Who uses it

| User | Role | How often |
|---|---|---|
| **Citizens** (main users) | See footprint, get alerts, report misuse | Setup once; alerts a few times a year; monthly summary |
| **Banks, e-wallets, microfinance** | Check the disputed-ID signal at onboarding | Every new customer |
| **MOI, MOC, MPWT, MLVT** | Data sources; receive cases about their records | Per case |
| **NBC** | Receives bank-related reports; sees disputed checks by institution | Ongoing / monthly |
| **TSC / CamDX team** | Operator | — |

### 5.2 Personas

**Dara, 28: lost his wallet (core user, build for him first)**
- Fear: "If someone opens an account with my ID, police will come to me."
- Journey: report lost → lost mode on → alert: "E-wallet X checked your reported-lost ID, face match low" → "This was not me" → case to MOI → case record as proof.

**Grandma Srey, 67: used as a proxy (needs a helper)**
- No smartphone; gave ID copies to a lender and a "business opportunity" visitor.
- Grandson sees in family mode: "Owner of 1 company, registered last month, no tax registration" → reports to MOC.

**Sokha, 35: small business owner (gives ID copies often)**
- Wants peace of mind: monthly summary, instant alert only for unknown organisations.

**Vanna, 22: targeted by mule recruiters (honest limit)**
- Won't report himself. CamTrace still flags the pattern to NBC (one ID, many institutions in a week) and its alerts deter lending IDs.

### 5.3 Getting people to sign up

| Moment | Prompt |
|---|---|
| Reporting a lost ID | "Turn on lost mode so you're alerted if anyone uses it." |
| Opening a bank account / e-wallet | "Get alerts whenever your ID is used." |
| Using SIM Verifier | "You checked your SIMs. Now check your businesses and vehicles." |
| Getting CamDigiKey | CamTrace on by default |
| Commune office | Staff help set up family mode for elderly people |

---

## 6. Architecture and data flow via CamDX

CamDX is a **gateway**. CamTrace is a new member service on it: it **consumes** data from ministries (with the citizen's consent) and **provides** a signal to banks. CamTrace never connects to a ministry or bank directly.

### 6.1 Who exchanges data with whom

```mermaid
flowchart LR
  U[Citizen app] <--> T[CamTrace service<br/>rules + alerts]
  T <--> X{{CamDX gateway}}
  X <--> MOI[MOI<br/>IDs, ID checks, lost reports]
  X <--> MOC[MOC<br/>businesses]
  X <--> MPWT[MPWT<br/>vehicles]
  X <--> MLVT[MLVT<br/>employers, NSSF]
  X <--> B[Banks / e-wallets<br/>check signal]
  X <--> N[NBC<br/>fraud patterns]
```

### 6.2 Sequence: a bank checks an ID

Steps 1–4 happen today. Steps 5–12 are new.

```mermaid
sequenceDiagram
  participant Bank
  participant CamDX
  participant MOI
  participant CamTrace
  participant Citizen
  Bank->>CamDX: 1. eKYC check (ID, photo, selfie)
  CamDX->>MOI: 2. Verify identity
  MOI-->>CamDX: 3. Match + face score (logged as identity-verification)
  CamDX-->>Bank: 4. Result
  CamDX->>CamTrace: 5. IDENTITY_CHECKED event (proposed)
  CamTrace->>Citizen: 6. "Bank X checked your ID. Was this you?"
  Citizen->>CamTrace: 7. "This was not me"
  CamTrace->>CamDX: 8. Dispute case
  CamDX->>MOI: 9. Case to MOI (NBC / MOC / MPWT as relevant)
  Bank->>CamDX: 10. Next account attempt: is this ID disputed?
  CamDX->>CamTrace: 11. Signal query
  CamTrace-->>Bank: 12. DISPUTED / LOST / CLEAR
```

**Key point for judges:** the bank shares nothing new. The alert comes from the government-side record of the check (CamDX keeps a transaction log; MOI records identity verifications).

---

## 7. Data sources: real API vs proposed

All sandbox routes need `Authorization: Bearer camdx_...`. Lists page with `limit` (max 100) and `offset`. The sandbox data is synthetic.

### 7.1 Real endpoints used (sandbox, checked 12 Dec 2026, API 0.4.0)

Base URL `https://sbh-api.tsc.gov.kh`; spec at `/openapi.json`. Lists return `{ items, total, limit, offset }`. Sandbox person IDs look like `PERSON-0001` (172 people). Each section comes from the ministry that owns it:

| Section | Ministry | Endpoint | Key fields (sandbox name → our name) |
|---|---|---|---|
| Person | MOI | `GET /moi/open-api/v1/people/{id}` | `full_name`, `full_name_kh`, `dob`, `identity_status` |
| ID documents | MOI | `GET /moi/open-api/v1/people/{id}/identity-documents` | `document_ref` → `document_number`; `status` VALID / LOST / EXPIRED |
| Who checked my ID | MOI | `GET /moi/open-api/v1/people/{id}/identity-verifications` | `identity_document_id` → `document_id`; `requester_id`, `check_type` (INFO / INFO_FACE / INFO_FACE_IDCARD), `checked_at`, `score`, `face_moi_score`, `face_document_score`, `incorrect_fields`. **No `liveness_score`** |
| Lost reports | MOI | `GET /moi/open-api/v1/people/{id}/lost-reports` | `document_id`, `reported_at`, `status` VERIFIED / REPORTED / FORWARDED |
| Businesses | MOC | `GET /moc/open-api/v1/organizations?owner_id={id}` | `legal_name`, `kind`, `status`, `company_registration_date`, `owner_id` |
| Tax status | MEF | `GET /mef/open-api/v1/tax-registrations?organization_id={orgId}` | `tin`, `status` |
| Vehicles | MPWT | `GET /mpwt/open-api/v1/vehicles?owner_id={id}` | `owner_id` → `person_id`; `plate_number`, `status` REGISTERED / SUSPENDED / TRANSFER_PENDING |
| NSSF coverage | MLVT | `GET /mlvt/open-api/v1/coverages?person_id={id}&programme_code=NSSF` | `status`, `valid_until` |
| NSSF payments | MLVT | `GET /mlvt/open-api/v1/payment-statuses?person_id={id}` | `amount` is a string, `currency` KHR; `status` PAID / PENDING |
| Applications | MOI | `GET /moi/open-api/v1/people/{id}/service-applications` | `applicant_id` → `person_id`; `service_id`, `submitted_at`, `status` |
| Requester names | MOC | `GET /moc/open-api/v1/organizations/{id}` | `legal_name`, `kind` |
| Family mode | MOI | `GET /moi/open-api/v1/people/{id}/households` | households with `relationships[]`: `{ person_id, related_person_id, relationship, authority_status }`. PARENT / GUARDIAN with `VERIFIED` authority = may watch the related person |

**What the sandbox has and lacks.** Only government departments run ID checks (no banks or e-wallets), and there are no misuse cases: no check after a lost report, no low face score, no new or untaxed company. CamTrace therefore adds two demo institutions (Wallet X, Angkor Demo Bank), a *Simulate bank check* button, and one seeded story (Grandma Srey's proxy company).

**Demo cast.** PERSON-0001 MAO Socheata (national ID reported lost; simulated Wallet X check triggers the red alerts), PERSON-0055 KEO Ratanak (her verified guardian, family mode), PERSON-0002 KEO Sophea (clean footprint), PERSON-0006 LY Sreymom (real check where the date of birth didn't match), seeded `p-srey` / `p-rithy` (proxy company).

### 7.2 Proposed additions (mocked in our backend)

| Proposal | Shape | Why |
|---|---|---|
| `IDENTITY_CHECKED` event | `{ person_id, identity_verification_id, requester_id, check_type, checked_at, face_moi_score }` | Real-time alerts (today's event types don't cover ID checks) |
| `purpose` on identity-verifications | `"ACCOUNT_OPENING" \| "LOAN" \| "SIM" \| ...` | Alerts people can understand |
| `POST /disputes` | `{ person_id, record_type, record_id, reason }` → `{ case_id, routed_to, status }` | "This was not me" cases |
| `GET /signal/{id_number}` | `{ status: "CLEAR" \| "DISPUTED" \| "LOST", since }` | Bank warning without personal data |
| ID lock (later phase) | `{ person_id, locked: true }` + approval request | Owner approves each new check |

---

## 8. Risk rules

| Rule | Logic | Level |
|---|---|---|
| Used after lost report | `verification.checked_at > lost_report.reported_at` for that document | 🔴 High |
| Failed face match | `face_moi_score < 0.6` or `liveness_score < 0.6` or `incorrect_fields` not empty | 🔴 High |
| Mule pattern | ≥ 3 different `requester_id` within 7 days | 🟠 Medium |
| New business | organization with `owner_id` = person, registered in last 30 days | 🟠 Confirm |
| Ghost company | ACTIVE organization owned by person with no ACTIVE tax registration | 🟠 Medium |
| Vehicle transfer | vehicle `status = TRANSFER_PENDING` | 🟠 Confirm |
| Unknown application | new `service-application` with person as applicant | 🟡 Confirm |
| NSSF not paid | `payment-status = FAILED` | 🟡 Info |

Thresholds are demo defaults; tune with real data. Most alerts ask "Was this you?" rather than claiming fraud.

---

## 9. Operating model: who runs it, who pays

- **Operator (proposed):** TSC / CamDX team, as a CamDigiKey feature or a DG SuperApp mini-app. Alternatives: MOI as host, or a private member (harder: needs each ministry's approval).
- **Citizens:** free.
- **Banks / e-wallets:** pay per signal check (fits existing paid eKYC services on CamDX).
- **Our team's role:** designers and builders of the prototype; proposers of the new CamDX data standards; possible tech partner.

---

## 10. Privacy and security

- Login with CamDigiKey (face + liveness); citizens see **only their own** records.
- **No stored combined footprint:** fetched live; we keep only alert history, cases, settings and the IDs of records already seen (no record contents).
- Banks see **only a status** (CLEAR / DISPUTED / LOST).
- Every exchange goes through and is logged by CamDX.
- Family mode needs consent and a verified household relationship.
- New-login alerts; sensitive values masked.
- Designed for the right of access in Cambodia's draft Law on Personal Data Protection.

---

## 11. Limits and honest answers

| Limit | Answer |
|---|---|
| Willing mule account holders won't report | Pattern rules flag them to NBC; alerts deter lending IDs |
| False "not me" reports (e.g. to escape a loan) | A dispute = "check this", not "block this"; in-person verification for serious cases; repeat false reporters flagged |
| Only works if people sign up | On by default in CamDigiKey; prompts at key moments |
| Photocopy-only uses aren't visible | More digital checks = more misuse becomes visible |
| No real-time events today | Demo polls every minute; event is our proposal |
| No published count of ID misuse | Use documented cases + scale of ID checks; say the gap honestly |

---

## 12. Development guide

### 12.1 MVP scope (hackathon)

**Must have**
- [ ] Login (mock CamDigiKey) → choose demo person
- [ ] Footprint dashboard with 6 section cards
- [ ] Alert list + 4 rules: used after lost report, failed face match, new business, ghost company
- [ ] "This was not me" → case + status
- [ ] Bank screen: signal check shows DISPUTED / LOST / CLEAR
- [ ] "Simulate bank check" button for the live demo
- [ ] Family mode (basic): view a linked household member's footprint (needed for the Grandma Srey demo)

**Nice to have**
- [ ] NBC dashboard (disputes by institution)
- [ ] Telegram alert
- [ ] Full family mode (consent flow, household verification)

**Out of scope**
- ID lock, monthly summary, real CamDigiKey integration, real ministry case handling

### 12.2 Tech stack

| Layer | Choice |
|---|---|
| Framework | Next.js (App Router) + TypeScript |
| Backend | Next.js API routes (keeps the CamDX token server-side) |
| UI | Tailwind CSS; Khmer font (Kantumruy Pro / Noto Sans Khmer) |
| Storage | SQLite file via Node's built-in `node:sqlite` (hosted Postgres later; the schema is plain SQL) |
| Alerts | Telegram Bot API (optional) |
| Run | `npm run build && npm start` on the demo laptop; no deployment needed for judging |

### 12.3 Project structure

```
camtrace/
├─ app/
│  ├─ page.tsx                     # login / pick demo person
│  ├─ dashboard/[personId]/page.tsx
│  ├─ alerts/[personId]/page.tsx
│  ├─ bank/page.tsx                # bank onboarding screen
│  ├─ nbc/page.tsx                 # regulator dashboard (nice to have)
│  └─ api/
│     ├─ footprint/[personId]/route.ts
│     ├─ people/[personId]/alerts/route.ts   # alert list for one person
│     ├─ alerts/[alertId]/respond/route.ts   # me / not_me
│     ├─ disputes/[caseId]/route.ts
│     ├─ signal/[idNumber]/route.ts
│     ├─ simulate/check/route.ts             # demo only
│     └─ nbc/summary/route.ts
├─ lib/
│  ├─ camdx.ts      # fetch wrapper: base URL, Bearer token, paging, cache
│  ├─ footprint.ts  # joins all sections for one person
│  ├─ rules.ts      # risk rules
│  ├─ store.ts      # alerts, disputes, settings
│  └─ mock/         # seeded demo people + proposed endpoints
└─ .env.local       # never commit
```

### 12.4 Environment variables

```
CAMDX_BASE_URL=        # sandbox base URL from organisers
CAMDX_TOKEN=camdx_...  # never commit, never expose to the browser
USE_MOCK=true          # true = use seeded demo data
TELEGRAM_BOT_TOKEN=    # optional
```

### 12.5 Our API (backend contract for the frontend)

| Method | Route | Returns |
|---|---|---|
| GET | `/api/footprint/:personId` | `{ person, documents[], checks[], lostReports[], businesses[], vehicles[], employment[], applications[] }` |
| GET | `/api/people/:personId/alerts` | `[{ id, rule, level, title, detail, recordRef, createdAt, response }]` |
| POST | `/api/alerts/:alertId/respond` | body `{ response: "me" \| "not_me", reason? }` → `{ caseId? }` |
| GET | `/api/disputes/:caseId` | `{ caseId, routedTo, status, history[] }` |
| GET | `/api/signal/:idNumber` | `{ status: "CLEAR" \| "DISPUTED" \| "LOST", since? }` |
| POST | `/api/simulate/check` | body `{ personId, requesterId, faceScore }` → creates a check + runs rules |
| GET | `/api/nbc/summary` | `[{ institution, checks, disputes, disputeRate }]` |

### 12.6 Demo data (seed if the sandbox lacks it)

| Person | Seeded data | Expected result |
|---|---|---|
| **Sokha** | 1 valid ID, 2 checks by her bank, 1 motorbike | Clean footprint |
| **Dara** | ID reported lost 7 days ago; new check by "Wallet X", face score 0.42 | 🔴 two high alerts |
| **Grandma Srey** | Owner of a company registered 20 days ago, no tax registration; grandson linked as household member | 🟠 new business + ghost company |

### 12.7 Polling (demo stand-in for events)

Every 60 s (or on page load): fetch each enrolled person's checks/organizations/vehicles/applications → compare with the stored list of record IDs already seen → new items run through `rules.ts` → create alerts → add their IDs to the seen list.

Store only record IDs (e.g. `identity_verification_id`), never record contents, so the "no stored combined footprint" promise in [Privacy](#10-privacy-and-security) stays true.

---

## 13. Contribution guide

### 13.1 Roles

| Role | Owns |
|---|---|
| Backend lead | `lib/`, `app/api/`, mock data, rules |
| Frontend 1 | Login, dashboard, alert detail, "not me" flow |
| Frontend 2 | Alerts list, case status, bank screen, NBC dashboard |
| QA | Sandbox data discovery, demo-path testing, bug list |
| Pitch lead | Slides, script, Q&A, video |

### 13.2 Git workflow

- `main` is always demo-ready. Work on branches: `feat/footprint-api`, `feat/dashboard`, `fix/alert-badge`.
- Commit messages: `feat: add lost-report rule`, `fix: handle empty vehicles`, `docs: update Q&A`.
- Small PRs; one teammate reviews; merge often (at least every 2 hours during the hackathon).
- Backend publishes `/api/footprint` with mock data **first**, so frontend isn't blocked.

### 13.3 Rules

- Never commit `.env.local` or the CamDX token; never call CamDX from the browser.
- Values from the API are text: render with React (no `dangerouslySetInnerHTML`).
- Every screen works at phone width (400px).
- Khmer and English labels where possible.
- Keep the 3 demo paths green before adding features.

### 13.4 Definition of done

- Works on the demo data and with `USE_MOCK=false` where real data exists
- No console errors; loading and empty states handled
- Reviewed by one teammate; merged to `main`

### 13.5 Hackathon timeline

| When | Goal |
|---|---|
| Day 1 evening | Repo + mock `/api/footprint` + dashboard skeleton; QA checks sandbox data |
| Day 1 night | Rules + alerts + "not me" flow |
| Day 2 morning | Bank screen + simulate button + family mode + polish; NBC view if time |
| Day 2 before pitch | Freeze `main`; rehearse demo twice; backup video ready |

---

## 14. Demo script (about 3 minutes)

1. **Hook (15 s):** "Your ID could be opening bank accounts right now, and you'd never know."
2. **Sokha (20 s):** log in → clean footprint: 1 ID, 1 motorbike, 2 checks by her bank.
3. **Dara (60 s):** lost ID → press *Simulate bank check* → 🔴 "Wallet X checked your reported-lost ID, face match low" → "This was not me" → case routed to MOI.
4. **Bank screen (30 s):** new account attempt with Dara's ID → signal = DISPUTED → account stopped.
5. **Grandma Srey (30 s):** family mode → unknown company, no tax registration → reported to MOC.
6. **NBC view (15 s, only if built):** disputes grouped by institution. If not built, show slide 9's loop diagram instead.
7. **Close (10 s):** "Other countries let you see who used your identity. CamTrace lets you stop them."

**Backup:** screen-record the full demo in case Wi-Fi or the sandbox fails.

---

## 15. Slide deck plan

| # | Slide | On-slide content | Speaker notes | Visual |
|---|---|---|---|---|
| 1 | Title | CamTrace · Know where your ID is used · team name | Introduce team and one-line idea | Shield + ID icon |
| 2 | Hook | "Your ID could be opening accounts right now." | Ask: "Who here has ever given a copy of their ID to someone?" | ID with lines to bank, wallet, business |
| 3 | Problem | Mule accounts · proxy businesses · 20+ accounts / $253K case · IMF warning | Real cases, not hypotheticals | 3 evidence cards |
| 4 | Root cause | Data in 4 ministries; nobody shows the citizen | The information exists, it's just not combined | 4 separate boxes |
| 5 | What exists | SIM Verifier, eKYC, e-KYB, Estonia/Norway/Australia | Credit what exists; show the gap | Comparison table |
| 6 | Solution | Footprint view · alerts · one-tap report · fraud shield | Four parts, one loop | Phone mock-up |
| 7 | How it works | CamDX data flow, 12-step sequence (simplified) | Bank shares nothing new | Architecture diagram |
| 8 | Demo | Live demo | Follow the demo script | Live app |
| 9 | Why it's new | Fraud defence loop; 4 ministries; built for Cambodia | Not a log | Loop diagram |
| 10 | Users & model | Citizens free · banks pay per signal · TSC operates | Like SIM Verifier in DG SuperApp | 3 columns |
| 11 | Privacy & limits | Consent, no stored footprint, status-only for banks; honest limits | Show you've thought about risks | Two short lists |
| 12 | Impact & next steps | Metrics; pilot with 1 bank + MOI | What we'd measure in a pilot | Roadmap line |
| 13 | Close | "See it. Report it. Stop it." | Thank judges; invite questions | Title again |

**Design tips:** one message per slide, big text, white background with navy/teal and one red accent (use the same colours in the backup demo video), no more than ~20 words on most slides.

---

## 16. Pitch scripts

### 15-second (elevator)
> "Scammers use real people's IDs to open bank accounts and fake businesses, and the owners never know. CamTrace shows you every use of your ID across ministries, alerts you instantly, and turns your 'This was not me' into a warning for every bank."

### 1-minute
> "Your ID could be opening bank accounts right now. Police have broken up rings selling 20+ bank accounts opened with real people's IDs, and they warn people not to lend their ID for accounts or businesses. The data to catch this already exists, in MOI, MOC, MPWT and MLVT, but nobody shows it to the citizen.
> CamTrace connects them through CamDX. You see every ID check, business, vehicle and employer under your name. When something new appears, you get an alert. One tap, 'This was not me', sends a case to the right ministry and warns every bank before the next account is opened.
> Citizens use it free, banks pay for the signal, and it can run inside CamDigiKey, just like SIM Verifier."

### 3-minute
Use the slide plan (slides 2–7, then demo, then 9–13), keeping the 1-minute script as the spine.

---

## 17. Judge Q&A preparation

| Question | Answer |
|---|---|
| ⭐ How big is the problem? | No published count; that invisibility is the problem. Documented cases (20+ accounts, $253K), police warnings, IMF concern, and millions of accounts opened with ID checks the owner never sees. |
| ⭐ Isn't this SIM Verifier? | SIM Verifier covers SIMs and bank links. We add ID checks, businesses, vehicles, employers, applications, alerts and a bank warning. The next step after SIM Verifier. |
| ⭐ Estonia already has this. | Estonia shows a log but doesn't notify. We alert instantly, route reports and warn banks: a loop, not a log. |
| Couldn't TSC build it? | Yes, and that would be a win. We bring the design, prototype and data standards. |
| ⭐ How does the citizen get notified? | The bank's eKYC check already passes through CamDX to MOI and is recorded. We propose an `IDENTITY_CHECKED` event to CamTrace. The demo polls every minute. |
| Does the bank share data? | No. The alert uses the government-side record; banks only consume the status signal. |
| What's real vs mocked? | Every footprint section is live CamDX sandbox data from the owning ministry (MOI, MOC, MEF, MPWT, MLVT; see section 7.1). Simulated: the bank check (the sandbox has no banks) and one seeded proxy-company story. Disputes and the bank signal are CamTrace's own services; the real-time event is our proposal. |
| ⭐ Privacy risk? | Own data only after CamDigiKey login; no stored combined footprint; banks see status only; CamDX logs everything. |
| ⭐ False "not me" reports? | Dispute = check, not block; in-person verification; repeat false reporters flagged. |
| ⭐ Willing mule account holders? | Honest limit; pattern rules flag them to NBC; alerts deter lending IDs. |
| Why would anyone sign up? | Prompts at lost-ID report, bank account opening, SIM Verifier; on by default in CamDigiKey. |
| No smartphone? | Family mode; commune office help. |
| ⭐ Who runs it and pays? | TSC as part of CamDigiKey; free for citizens; banks pay per signal check. |
| Why would banks pay? | Fewer fraudulent accounts and less regulator pressure. |
| Next step? | Pilot: 1 bank/e-wallet + MOI; add the event in CamDX; measure blocked attempts. |

**Answering tips:** admit limits first, then the answer; one speaker per question; under 30 seconds; offer to show the demo.

---

## 18. Roadmap

| Phase | Scope |
|---|---|
| **0. Hackathon** | Prototype on sandbox; mocked event, disputes and signal |
| **1. Pilot (3 months)** | CamDigiKey login; `IDENTITY_CHECKED` event from CamDX; 1 bank/e-wallet uses the signal; MOI receives cases |
| **2. National** | All CamDX members; MOC/MPWT cases; NBC dashboard; family mode; Telegram + app |
| **3. Prevention** | ID lock (owner approves each check); on by default for every CamDigiKey user |

**Success metrics:** people enrolled (and in lost mode), alerts sent, % confirmed "it was me", accounts blocked before opening, time to resolve cases, mule patterns flagged to NBC.

---

## 19. Glossary

| Term | Meaning |
|---|---|
| **CamDX** | Cambodia Data Exchange: the government gateway for secure data exchange between institutions |
| **CamDigiKey** | Government eKYC and login system running on CamDX |
| **TSC** | Techo Startup Center: manages CamDX; hackathon organiser |
| **eKYC / e-KYB** | Electronic Know Your Customer / Business: identity and business verification |
| **MOI** | Ministry of Interior: ID cards, ID checks, lost reports |
| **MOC** | Ministry of Commerce: business registration |
| **MPWT** | Ministry of Public Works and Transport: vehicle registration |
| **MLVT / NSSF** | Ministry of Labour and Vocational Training / National Social Security Fund |
| **NBC** | National Bank of Cambodia: regulator of banks, MFIs and e-wallets |
| **Mule account** | A bank account opened with someone's identity and used to move scam money |
| **Proxy (nominee) business** | A company registered in someone's name for someone else |
| **Disputed-ID signal** | CamTrace status (CLEAR / DISPUTED / LOST) banks check before opening an account |

---

## 20. Sources

- Cambodian authorities warn citizens against online fraud (mule accounts via villagers' IDs): https://www.thestar.com.my/aseanplus/aseanplus-news/2024/06/22/cambodian-authorities-warn-citizens-against-online-fraud-as-criminals-deploy-new-tactics
- Six detained over bank account sales (20+ accounts, $253,000): https://english.cambodiadaily.com/?p=193192
- Public warned of money laundering scam (don't lend ID / act as proxy): https://phnompenhpost.com/national/public-warned-money-laundering-scam
- IMF and persistent scam activity (OCCRP): https://occrp.org/en/feature/cambodia-cracked-down-on-banks-allegedly-linked-to-cyber-scams-the-imf-says-the-problem-persists
- NBC 2025 figures (deposit, credit, e-wallet accounts): https://akp.gov.kh/post/detail/359962
- DG SuperApp and SIM Verifier: https://cambodianess.com/article/dg-superapp-why-it-matters-in-the-fight-against-online-scams
- Banks joining SIM verification: https://cambodiainvestmentreview.com/?p=29897
- CamDX platform (transaction log, MOI ID verification, consent): https://www.camdx.gov.kh
- MOI personal identity data services via CamDX: https://kh.andersen.com/?p=836
- e-KYB on CamDX, managed by TSC: https://kh.andersen.com/?p=633
- PPCBank joins CamDX (eKYC, e-KYB): https://www.ppcbank.com.kh/?p=89807
- CamDigiKey: https://apps.apple.com/us/app/id1509386989
- Sub-Decree 207 on CamDigiKey (service fees): https://data.opendevelopmentcambodia.net/en/dataset/214f5476-6075-405a-8226-2d02b5504b56/resource/e95ace4a-57ec-4f90-936b-6629fdd2ae0f/download/rgc_sub-decree-207_the-management-of-camdigikey-platform_en.pdf
- Company ownership data (Open Corporates / Global Witness): https://cambodiacorporates.globalwitness.org/
- Estonia Data Tracker (no notification): https://dspace.ut.ee/bitstreams/14f856af-7519-4b36-8747-df17d0f71fe0/download
- Australia Digital ID history: https://digitalidsystem.gov.au/setup-your-digital-id/manage-your-history-and-consent
- Norway ID history: https://stoe.no/en/faq/can-you-see-a-history-of-all-the-times-you-have-been-identified
- Cambodia draft Law on Personal Data Protection (rights incl. access): https://iapp.org/news/a/notes-from-the-asia-pacific-region-check-up-reveals-new-prescriptions-for-compliance
- Data protection law not yet enacted (DLA Piper): https://www.dlapiperdataprotection.com/index.html?c=KH&c2=MY&t=law
