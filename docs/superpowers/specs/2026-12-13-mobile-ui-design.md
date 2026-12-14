# CamTrace mobile UI redesign: design

Date: 13 Dec 2026, ~01:15. Code freeze 11:30 today. Branch: `feat/mobile-ui`.

## Intent

The demo runs from one laptop in front of judges. Today the frontend is a narrow, phone-sized web page sitting in a wide browser window, with a website header. Robin wants every screen to look and behave like a **phone app**, so judges see what a citizen (or a bank officer, or NBC) would actually hold, and a more distinctive, better-made look than the current navy-and-teal template. Approved by Robin on 13 Dec ("yes, use those skills for better UI": frontend-design and ui-ux-pro-max).

## Goals

- All screens render inside a **phone frame** on the laptop (and full-screen on a real phone).
- Native-app structure: app bar with title and back arrow, bottom tab bar, bottom sheets instead of pop-up dialogs, 44 px touch targets, safe areas.
- **Three apps, each in the frame:** Citizen (CamTrace), Bank (signal check), NBC (monitor). No screen looks like a website.
- A distinct visual identity (below), applied consistently.
- Ready by ~08:00 so the V5 click-through and rehearsals still happen.

## Non-goals

- No native app (React Native or Expo); same Next.js app.
- No backend changes: `app/api/**`, `lib/*` except UI helpers, `lib/types.ts`, and the exported function signatures of `lib/api.ts` stay as they are. All 117 tests must still pass.
- No new API routes. New screens use data the existing client already fetches.
- No dark mode.

## Anti-goals (a failure even if it works)

- Breaks any of the three demo stories (Socheata simulate, then not me, then DISPUTED; Srey via Rithy, family mode, report to MOC; Sophea clean) or the offline cast.
- Looks like a generic template (rounded-card kit, all-caps labels, gradient washes).
- Merged so late that the click-through can't happen.

## Constraints

- Next.js 16.5.1, React 19.3, Tailwind 4.3 (`@theme` in `app/globals.css`), `lucide-react` for icons. Read `node_modules/next/dist/docs/` before relying on older patterns (per `AGENTS.md`).
- `next/font/google` downloads fonts at build time: the build at 08:00 has Wi-Fi; runtime is offline-safe.
- Bilingual: every new string is added to `lib/i18n.ts` in both `en` and `km`. Khmer copy is flagged for Mengheng to check.
- The frontend is Mengheng's. Work happens on `feat/mobile-ui`; Mengheng holds off frontend pushes until it is merged (Robin to tell him).

## Approaches considered

| Approach | Trade-off | Verdict |
|---|---|---|
| **A. Restyle the existing pages inside a shared phone shell** (keep data loading, rewrite markup and components) | Keeps working data wiring; most of the time goes into visuals; moderate diff in Mengheng's files | **Picked** |
| B. Wrap the current pages in a phone frame only | Fast, but keeps the template look and the web header; doesn't answer "better UI" | Rejected |
| C. Native app (Expo) talking to the Next.js API | Truly native, but impossible before 11:30, and the demo is on a laptop anyway | Rejected |

## Visual direction (frontend-design pass 1, revised in pass 2)

**Subject:** a citizen protecting their national ID. Identity documents carry guilloche (fine interlaced security line patterns); that is the visual root.

**The one bold element: the ID pass.** On the citizen Home screen, a card in royal blue, ID-card proportions, with a fine guilloche SVG pattern, the person's name in Latin and Khmer, the masked ID number, and a **status band** along its bottom edge: CLEAR (green), LOST (amber), DISPUTED (red), always as icon plus word. When "This was not me" files a case, the band turns to DISPUTED with one short reveal: the single orchestrated motion in the app. Everything else is quiet.

**Color** (semantic tokens in `@theme`, no raw hex in components):

| Token | Hex | Use |
|---|---|---|
| `ink` | `#0E1B3D` | Primary text |
| `royal` | `#1C3FAA` | Brand, primary buttons, ID pass, active tab |
| `paper` | `#F3F5F9` | App background |
| `card` | `#FFFFFF` | Grouped lists, sheets |
| `line` | `#DCE2EC` | Dividers, borders |
| `muted` | `#566179` | Secondary text (≥ 4.5:1 on paper and card) |
| `gold` | `#B8892B` | Decorative only: guilloche foil on the pass. Never text |
| `clear` / `lost` / `disputed` | `#0A7A4B` / `#A45A00` / `#C2102D` | Status, always with icon and word, plus 50-tint backgrounds |

Blue is a nod to the Cambodian flag; red is reserved for risk, never brand.

**Type:** Atkinson Hyperlegible Next (Latin; built for legibility, suits a public-service app) with Kantumruy Pro (Khmer). Scale: 13 caption, 14 secondary, 16 body, 17 list title, 20 section, 24 screen title, 32 large title (Home greeting). Weights 400 / 600 / 700. Tabular figures for IDs, dates, counts. Sentence case everywhere: **no all-caps labels**, no tracked-out eyebrows.

**Layout:** iOS-style inset grouped lists (rows with icon, title, detail, chevron) instead of stacks of floating cards. Radius by hierarchy: frame 44, sheets 24, ID pass 20, list groups 16, chips full. One shadow, used only on the pass and sheets. 16 px side gutters, 8 px spacing rhythm.

**Motion:** sheets slide up (enter ~280 ms decelerate, exit ~180 ms); press feedback on rows and buttons; the pass status reveal. All respect `prefers-reduced-motion`.

**Pass 2 review (what changed and why):** the first plan reused the current navy + teal with white cards, which is the default for any "trust" app and what exists today: replaced with royal blue + paper and grouped lists. The design-system search suggested a slate/sky palette (generic) and Atkinson Hyperlegible (kept, for legibility). All-caps risk labels (`HIGH RISK`) become sentence-case chips with icons.

## Structure

### Phone shell (`components/shell/*`)

- At viewport width ≥ 640 px: the app renders in a 390 × 844 device frame (radius 44, thin bezel, status bar showing time, signal, battery) centered on a plain backdrop. A **demo panel** sits beside the frame (outside the phone): switch app (Citizen / Bank / NBC), switch person (back to login), reset demo, language toggle. Presenter controls never clutter the phone.
- Below 640 px: no frame, no demo panel; the app fills the screen with safe-area padding. Language and reset stay reachable from the login screen.
- The frame is the containing block for anything the app pins (tab bar, sheets, toasts): they must stay inside the phone, not the browser window. (A `transform` on the frame makes `position: fixed` descendants position against it; the scroll area is a child of the frame.)

### Citizen app

Tab bar (icon + label, max 4): **Home**, **Alerts** (badge = open alerts), **Family**, **Cases**.

| Screen | Route | Content |
|---|---|---|
| Sign in | `/` | Mock CamDigiKey: app mark, person picker as a grouped list (initials, name EN + KH, one-line story), sign-in button with verifying state. Bank and NBC entries live in the demo panel (and as small links at the bottom on phones) |
| Home | `/dashboard/[personId]` | Large-title greeting, ID pass, then: open alerts strip (if any), footprint sections as grouped lists (IDs, businesses, vehicles, NSSF, checks) |
| Alerts | `/alerts/[personId]` | Grouped list by level; row opens the alert sheet |
| Alert sheet / detail | sheet over current screen; `/alerts/[personId]/[alertId]` keeps working as a full screen | What happened, who checked, when, ministries involved; two buttons: "This was me" and "This was not me" (destructive style); not-me goes to reason, then confirmation with case ID |
| Family | `/family/[personId]` (new page) | Household from `fetchHousehold`; guardian can open a member's footprint (family mode, Rithy to Srey) |
| Cases | `/cases/[personId]` (new page) | Alerts with a `caseId` (from `fetchAlerts`); row opens case status |
| Case | `/disputes/[caseId]` | Status timeline, routed ministries |

### Bank app (`/bank`)

Own frame, own app bar ("Angkor Demo Bank"), no citizen tabs. ID number field (`inputmode` text, visible label), check button, result as a large status panel (CLEAR / LOST / DISPUTED with fixed wording and the date returned). Quick picks show the current cast's ID numbers (online `DOC-0001`, `DOC-0002`; offline the seeded ones), not hard-coded offline IDs. The existing simulator controls stay, in a secondary section.

### NBC app (`/nbc`)

Own frame, app bar ("NBC monitor"). Per-institution rows: checks, disputed, cases; tap for detail if the current page has one.

### Logins when switching apps (builder's call, Claude)

The backend keeps one session cookie, so Bank and NBC need their own role login, which replaces the citizen's. The demo panel handles this silently:
- Switching to Bank or NBC calls `loginSession({ role })` and remembers the citizen's person ID, the screen they were on and who was signed in (in `localStorage`, alongside `getLastActivePersonId`).
- Switching back to Citizen logs back in as the signed-in citizen (e.g. Rithy, not Srey) and returns to the remembered screen. The presenter never sees a sign-in screen mid-story.
- Any citizen screen that gets a 401 does the same re-login once before showing an error.

### Simulate bank check (builder's call, Claude)

It's a presenter action, not something a citizen does, so it lives in the **demo panel**: "Simulate: Wallet X checks this ID" runs `simulateBankCheck` for the person on screen with Wallet X and a face score of 0.42, using the current citizen session (any logged-in role may call it), then refreshes the screen so the 2 new red alerts appear. The bank app keeps its full simulator (institution and score pickers) as the fallback, and on phone-width screens where there's no panel.

### Family mode (builder's call, Claude)

Tabs always belong to the **signed-in** person (`fetchSession`). Rithy's Family tab lists Srey; tapping her pushes her Home (`/dashboard/p-srey`) with a back arrow and a "Viewing as guardian for Srey" bar. Her alerts, alert sheet and "report to MOC" happen from that pushed screen. The tab bar's alert badge stays Rithy's.

### Bank result wording (builder's call, Claude)

The signal returns a status and a date only, so each status gets fixed copy (e.g. DISPUTED: "The owner says this ID was used without them. Don't open an account; ask for another check").

### If time runs short: build order (builder's call, Claude)

Each step is a separate commit, so the branch can be merged after any of them:
1. Phone shell, demo panel, tokens and fonts
2. Sign-in
3. Home with the ID pass
4. Alert sheet and "not me" flow (Socheata story complete)
5. Bank app (DISPUTED shown)
6. Family mode and Family tab (Srey story complete)
7. Case screen
8. NBC app
9. Cases tab and Alerts list polish

Anything not reached keeps the current page, restyled with the new tokens only.

## Quality floor (ui-ux-pro-max checklist)

Text contrast ≥ 4.5:1; status never by color alone; visible focus rings; 44 px targets with 8 px gaps; labels on inputs; loading, empty and error states on every data screen (skeletons, not spinners); sheets close on Escape, backdrop tap and a close button; reduced motion respected; no emoji as icons; no horizontal scroll at 375 px.

## Verification

- `npm test` (117 pass), `npm run build` passes.
- Screenshots (Playwright) of every screen at 1440 × 900 (framed) and 390 × 844 (full-screen), reviewed against this doc.
- The three demo stories clicked through end to end on the built app.
- Lint: errors in files we rewrite should go away if cheap (the `set-state-in-effect` rule); not required.

## Left to the builder

Component breakdown, exact guilloche pattern, row and sheet details, how data loading is restructured within each page (as long as `lib/api.ts` is used unchanged), Khmer wording of new strings (flagged for review).
