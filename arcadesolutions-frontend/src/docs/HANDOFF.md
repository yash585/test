# Session handoff

Keep this file concise and current. Update it at the end of meaningful work or before handing off a session. Link durable product facts, decisions, and contracts to their own documents rather than duplicating them here.

## Current state
- First frontend draft is in place: shared sign-in screen and responsive monitoring overview, organized under `src/pages/` with app-specific shared UI under `src/components/`.
- The dashboard uses native design-system components for KPI cards, site/date filters, readings table, breadcrumb, buttons, badges, icons, and avatars; selecting a site filters the readings. Sign-in uses the mock auth service (see Routing and auth).
- A repository source scan found no Swasthya/EMR branding; the page title is `ArcadeOT`.
- Local browser review verified the sign-in-to-overview flow and date-range filter. Fixed the dropdown stacking order and removed the app-wide focus outline from design-system controls so each field uses one focus indicator.
- Native components and tokens are in `src/design-system/`; Google Sans Flex (400/500/600) loads from Google Fonts.
- The component showcase, its entry points, and its dedicated build configuration have been removed. Component source and tests remain.
- Product purpose, planned web/mobile/Windows products, user hierarchy, customer/site/equipment structure, and team responsibilities are captured in [PROJECT.md](PROJECT.md).
- The screens use frontend-only presentation data; no application API or database integration exists. The collector-to-backend data exchange format remains under discussion.
- React Router is installed and wired (see Routing and auth). TanStack Query is selected but not installed; Zustand is conditional.

## Backend connection (latest)
- The app talks to `arcadeweb-backend` (contract and limits in [API.md](API.md), decisions D024-D026). Code: `src/api/`. Real sign-in, sign-up, session refresh, profile, company name, password confirmation, sites/PLCs/sensors with latest values (polled every 5 s), 24h/7d/30d history and config-file upload/list/download.
- Live data is read-only. The desktop collector creates sites, PLCs and sensors, so with live data there is no setup flow, no onboarding card and no Site ID / password panel. Alerts are derived from PLC status; the notification drawer is empty.
- `VITE_AUTH=mock` runs everything on the mock and sample data (no backend). `npm run dev` proxies `/api` to `VITE_API_PROXY` (default `http://127.0.0.1:9000`). On the server nginx serves `dist/` from `/var/www/arcadesolutions/arcadeweb-frontend/` and forwards `/api` to the backend (`arcadeweb-backend/deploy/nginx.conf`).
- Not done: single sign-on, password reset, server-side enforcement of the password check on files, push updates, alerts and notifications feeds, PLC model, site credentials.
- Fixed on the way: the Profile page no longer remounts after a save (that hid the "Saved" badge).
- Tests: `tests/api.test.tsx` (mapping, auth service against a stubbed backend, live pages, files, whole app). 173 tests pass; `npm run typecheck` and `npm run build` pass. Also checked in a browser against the real backend (sign-up, data, history, files, profile, 65 s of token refreshes, sign-out).

## Verification and environment notes
- `npm run typecheck` passes. `npm test` passes: 2 test files and 77 tests. `npm run build` passes: token generation, typecheck, and Vite production build.
- Start Vite with `npm run dev -- --host` as documented in the README and root `AGENTS.md`. The user-started Mac host server was used for local browser review. This sandbox itself rejects listening sockets with `EPERM` on both `0.0.0.0:5173` and `127.0.0.1:5173`.
- This repository defines only the web app server. The FastAPI backend is maintained separately and has no start command in this repository.
- The `animation-vocabulary` skill is installed at project scope in `.agents/skills/animation-vocabulary`; `.claude/skills/animation-vocabulary` links to the same files.
- This agent sandbox has no outbound network. Do not retry dependency or skill installs here or change npm registry/DNS settings. If a new dependency is needed, provide its name so it can be installed from the host.
- Run `npm run typecheck`, `npm run build`, and `npm test` directly when checks are needed; dependencies are already installed.
- The project is a Git repository, but `node_modules/` (about 4,269 files), `dist/` and `prototypes/` were committed in the initial commit despite `.gitignore`; untrack the first two with `git rm -r --cached`.

## Visual system status
- The design system uses Google Sans Flex, a blue primary theme, zinc neutral tokens, and shared component styles.
- Dashboard layout, typography scale, and native component usage have been updated in `src/pages/` and `src/design-system/`.
- Google Sans Flex loaded successfully in the local browser.

## Figma alignment gaps (reference file `B7GqLFAa7Tu1yuC5SUWmP9`, read-only; different product, only the visual language is borrowed)
- The Figma MCP has a per-seat call limit that was hit once: read nodes one at a time, never in parallel fan-out.
- Verified against Figma node values: tokens (typography, colors, chart ramps, toast and tooltip shadows), Button (md all types/states, lg primary), Field, Textarea, Menu, Calendar, Slider, selection controls, Dropzone, FileItem, Tabs, Pagination item, Table, KpiCard, Avatar, Alert, Toast, Modal (desktop + mobile sheet rules), Tooltip, Stepper (md; sm size added), Charts, StarRating, NotificationItem, Reaction, EmptyState, sidebar, page header, status-card panel. Browser check at 1440 and 375 wide: h1 40/48/600/-1.2px; sidebar 240, nav item 34, search 320x34, table cells 54, KPI 138 high.
- Also verified this round: ToggleButton (default, hover, selected hover, selected disabled fixed to disabled-foreground), Dropdown (applied/open), TimePicker, OtpInput (cell 48, gap 12, label, hint).
- NOT yet verified: Button loading/icon-only/lg non-primary types, ToggleButton focus/lg, Select, NumberStepper, OtpInput digit text style and filled/focus states, Breadcrumb (Figma's page-header "breadcrumb" is title + inline "/ Section", not a trail above the title), Tag, table hover/selected colors, sign-in screen (no Figma node read; uses h1-hero 40/48), collapsed sidebar width (66 assumed), mobile layouts, icon-tile radius (assumed), Toast/Alert content offset where Figma counts the 1px stroke, zinc 600-900 (standard zinc, unverified).
- Unresolved details: dropzone background pattern, radio/checkbox SVG geometry, slider tooltip arrow, variables `color-border-default` (#eaeaea) and `theme/foreground` (#0a0a0a) with unclear use, avatar ring #d5e5ff (not a token, not applied), hover-glow blur radius, mobile KPI.
- `.claude/launch.json` defines the `arcade-dev` preview (`npm run dev -- --host`).

## Layout decisions (user-directed, override Figma)
- Full-width navbar on top (logo left (the `arcade` wordmark, see Logo exploration), centred search, bell and account on the right); fixed 240px non-collapsible sidebar below it with a flat item list, Help & support and Settings pinned to the bottom. No profile or workspace/role selector in the sidebar; account (Adi Sakhare, with Sign out) lives in the navbar. On narrow screens the sidebar becomes a scrollable row under the navbar.
- Home page has no chart, no second breadcrumb and no date-range filter (it only drove the chart). Page-level spacing and sizes follow the 4pt/8pt grid (controls 40, navbar 56, table rows 56); the design system was moved onto the grid too, deliberately deviating from Figma: control-md 34 -> 36, KPI card, panel and page-content padding 20, Toast/Dropdown padding 16, table rows 56, tabs/segmented chips 28/32, sidebar padding 16, navbar max search width 400 (page content is left-aligned with no centring margin). Remaining off-grid values are glyph internals (icons 18, tooltip arrow 6, radio dot 10, chart plot geometry) and the text line heights from the type scale.

## Latest page changes
- Lengths in tokens and component/page CSS are in rem (hairline 1-2px borders stay px) so the UI scales with the browser font size; browser inspectors still display computed px.
- Home page: title is 18/24 (heading/h4), no welcome strip or footer. A Live/Offline badge sits next to the logo (Offline when any site in `siteList` has status `offline`).

## Registration and setup flows (latest, frontend only)
- Screens are routes (see Routing and auth). Registration contains no site step. Nothing is sent to a backend; contracts are unresolved in [API.md](API.md).
- `SignUpPage`: first name and last name (two fields, one row), work email, phone, password (typed, show/hide, min 8; no generator), workspace ID (auto-slug from both names until edited, `@` prefix, 3-30 lowercase letters/numbers/hyphens; availability is not checked, needs backend). Errors show after blur or submit. Helpers and validators: `src/lib/registration.ts`; tests: `tests/registration.test.tsx`. The dashboard greeting uses the first name.
- Setup is a separate flow from the dashboard. `OverviewPage` takes an optional `setup` prop (sites, PLCs, save callbacks), passed only for just-registered accounts. `SetupCard`: "Set up your first site" -> "Add your first PLC" -> "Your equipment" (list of PLCs plus Add site / Add PLC). `SetupFlow` (full-screen overlay portaled to body: gradient rail with step list and a live "Your setup so far" tree, form on the right; Escape or Exit setup closes; the app root is inert while open) runs site -> PLC -> sensors, or PLC -> sensors when a site exists; the site is saved when its step is completed, a PLC (>= 1 sensor) when finished; duplicate site names are rejected. Model, option lists (placeholder PLC types, sensor types with units) and validators: `src/lib/equipment.ts`; tests: `tests/equipment.test.tsx`. State lives in `App.tsx` (memory only, lost on reload).
- All auth screens share `src/components/AuthLayout.tsx` (40/60 split, theme toggle, art panel with the real dashboard as mockup via `?preview=dashboard`).
- The dashboard's KPIs, site list and readings still show sample data; they do not reflect the created sites, PLCs or sensors. Wiring them needs the backend contracts.

## Routing and auth (latest, frontend only)
- URLs: `/sign-in`, `/sign-up`, `/overview` (also `/`), `/sites`, `/equipment`, `/alerts`, `/files` (old `/reports` redirects), `/help`, `/settings`, `/profile`; unknown URLs go to `/overview`. `App.tsx` uses `BrowserRouter`; `?preview=dashboard` renders the shell in a `MemoryRouter`. The sidebar still uses design-system Buttons that call `navigate` (not anchor links).
- Auth: `src/auth/types.ts` (`AuthService`, `AuthError`), `AuthContext.tsx` (`AuthProvider`, `useAuth`), `guards.tsx` (`RequireAuth`, `GuestOnly`; a signed-out visitor returns to the requested page after sign-in, but not after an explicit sign-out), `mockAuthService.ts` (dev only: fake user table and session in browser storage; "Keep me signed in" uses localStorage for 30 days, otherwise sessionStorage for 8 hours; cross-tab sign-out via the `storage` event). Demo login is shown on the sign-in page in dev builds only (`DEMO_CREDENTIALS`); the demo account sees the sample dashboard data, every other account starts empty (`isSampleWorkspace`).
- To connect the backend: write a second `AuthService` against the confirmed contract and pass it to `<App authService>`/`createMockAuthService` in `App.tsx`; pages do not change. Duplicate email and workspace ID errors from `signUp` are shown on their fields. "Continue with your organization" (SSO, D010) is disabled until a contract exists. Password reset and email verification are not built.
- Tests: `tests/auth.test.tsx` (service, guards, redirects), `tests/helpers.tsx` (in-memory storage, router/auth render helpers).

## Latest changes
- People page removed (D017): no route, sidebar item, sample people/roles or tests. Help & support is FAQ only (no guide cards or shortcuts list).
- Detail pages (D018): `/sites/:siteId` (status, details, PLC table, alerts, Add PLC), `/sites/:siteId/plcs/:plcId` (details, sensor table, alerts) and `/sites/:siteId/plcs/:plcId/sensors/:sensorId` (latest value, min/avg/max, history chart with 24h/7d/30d, readings table, CSV, details, or a waiting state with no data). Reached from home site rows and spotlight, the Sites table, Equipment (PLC and sensor names) and breadcrumbs; unknown ids show a not-found state. URL helpers: `sitePath`, `plcPath`, `sensorPath` in `src/routes.ts`; shared parts in `src/components/DetailParts.tsx`. Site ids are slugs of the site name (`SiteRow.id`); rows carry `siteId`/`plcId`. History is generated sample data (`src/lib/sensorHistory.ts`), alerts are matched to a site or PLC by their source text. No edit or delete yet. The four home KPI cards link to Sites, Equipment, Equipment sensors and Alerts; the Equipment tab lives in the URL (`?tab=sensors`).

## Simplification pass (D019)
- Alerts are read-only (no state, Acknowledge/Resolve/Reopen, tabs, critical banner, CSV state column). The home "Latest readings" panel and its site filter are removed. Sites and Equipment put search, filter and the Add button in the page header (Sites' filter is by status, Equipment's by site). FAQ items are full-width stacked cards in an accordion (one open at a time, animated, arrow flips when open, focus ring on the whole card).

## Modals
- All overlays (design-system `Modal`, spotlight, notification drawer) dim the page to 55% black and blur it by 6px.

## List page layout
- Sites and Equipment: header controls (search, filter, Add button) are one row, all 40px tall. A table-only panel (`page-panel page-panel--table`) is flush, with no empty bar above the table. Count and pagination live in `src/components/ListFooter.tsx` (10 per page via `usePagination`), outside the table, pinned to the bottom of the page. Pagination shows only with more than one page. Name cells are plain links (no chevron). Alerts are cards directly on the page (no wrapping panel). 

## Site credentials (D022, latest)
- Site-level logins replace people and roles. Web: creating a site (setup flow, mode "site") generates a Site ID and password (`src/lib/siteCredentials.ts`: `<first word of company>-<site name>-<4 scrambled lowercase characters>`, e.g. `elecdesign-nashik-plant-k7m4`, and `xxxx-xxxx-xxxx`, no look-alike characters, unique among the IDs the portal knows; the backend must enforce global uniqueness) and the flow ends on a new "Your site credentials" step with copy buttons (`src/components/CredentialFields.tsx`). `SiteRow.credentials` holds them (sample sites have fixed dummy pairs; Nashik is `elecdesign-nashik-plant-k7m4` / `Wd7k-Qm4p-Zx9a`). The site details page has a "Windows app sign-in" panel with the values hidden; "View credentials" asks for the admin's password (same `PasswordConfirmDialog` and `onConfirmPassword` as Files) and then shows `SiteCredentialsDialog`. The popup also has **Regenerate password** (confirmation first): it replaces only the password, keeps the Site ID, and the Windows app at the site would need the new one (memory-only override in `OverviewPage`; the Windows prototype is not linked to it). Tests: `tests/credentials.test.tsx`.
- Windows app: sign-in takes Site ID and password (the demo pair above is prefilled), rejects an email-looking or malformed ID (needs company, site and suffix parts joined by dashes), and loads only that site's plant. The account menu shows the plant name and Site ID instead of a person. No email, no people.

## Files page (config.toml per PLC, D020)
- Reports was renamed to Files (`/files`, sidebar icon `files`) and rebuilt around one `config.toml` per PLC, so a PLC can be restored on a new system without configuring it again. CSV downloads were dropped.
- Naming: `<site>__<plc>.config.toml` (slugs of the names), e.g. `nashik-plant__nashik-plc-01.config.toml` (`src/lib/configFiles.ts`). Layout: a search box in the header, then one collapsible card per site (shared `src/components/Accordion.tsx`, also used by the Help FAQ; `icon` adds a leading tile and indents the open content to line up with the title; content has space above it; several cards can be open, the first starts open, searching opens matching sites) with a "N files" badge. Only the chevron rotates when a card opens; each row's file icon starts exactly where the site name starts. Each card is a list (not a table) with one single-line row per PLC: file icon, PLC name (no file name, normal font, not a link), size, "Replaced <time>" when a file was uploaded, and icon actions with tooltips (Preview, Download, Replace file). The whole row is clickable and opens the preview (stretched-button pattern; the action buttons sit above it). The file name appears in the preview title and downloads. No source or sensor-count columns, no CSV (`csv.ts` and the sensor-page CSV button are gone).
- Password confirmation (D021): previewing (row click or Preview), downloading and replacing a config file each first open a "Confirm your password" dialog (`PasswordConfirmDialog`); a wrong password shows an error and the action does not run, every time (no grace period). It calls `AuthService.confirmPassword` via `useAuth` and `OverviewPage`'s `onConfirmPassword` prop; with no prop (sample preview, isolated tests) no check is made.
- Every PLC already has a file (generated from its setup), so uploading is always a replace: "Replace file" opens a dialog (drop or browse a `.toml`, max 256 KB, light shape check) and the new file keeps the convention name. Preview opens a full-width viewer with TOML syntax colours and line numbers (`src/components/TomlView.tsx`).
- Uploads live in memory in `OverviewPage` (lost on reload). The generated TOML layout is a dummy placeholder by decision; the real collector schema, versioning and file API are unresolved (API.md).

## Dashboard pages and account menu (latest, frontend only)
- `OverviewPage` is the app shell (navbar, sidebar, spotlight, notifications) and renders the page for the current URL (descendant `<Routes>`; URLs in `src/routes.ts`): Overview, [Sites](../pages/SitesPage.tsx), Equipment, Alerts, Files, People, Help & support, Settings, and Profile (opened from the account menu, not in the sidebar). Each page is `src/pages/<Name>Page.tsx`; shared header is `src/components/PageHeader.tsx`; styles are in `src/pages/app-pages.css`.
- Data: `src/lib/sampleData.ts` holds sample sites, generated PLCs (18) and sensors (126) whose counts match each site, alerts. `mergeCreated()` adds what the user made in the setup flow (new sites/PLCs/sensors show status "Waiting for data") and the dashboard KPIs, site list, Sites and Equipment are computed from the merged lists. Dashboard "Latest readings" is still four fixed sample rows.
- Sites/Equipment: search and filters, Add site / Add PLC open the setup flow; Equipment lists PLCs only (sensors are reached from a PLC page). Alerts: a read-only list (no tabs, states or actions, D019); the sidebar badge counts all alerts. Help: FAQ only. Settings: Appearance (light/dark), Notifications and Workspace (company name updates the navbar, time zone); notification and time zone preferences are kept in localStorage (`src/lib/usePrefs.ts`). Profile: edit name, email, phone (saved in memory; registered accounts update via `App`).
- Account menu: name and email, Profile, Settings, Help & support, Sign out; closes on outside click or Escape.
- Design-system `Modal` re-focuses its panel whenever `onClose` changes identity; pass stable `onClose` callbacks to avoid stealing focus from inputs.
- Nothing is persisted or sent to a backend; contracts for alerts, reports, profile and settings are unresolved (see [API.md](API.md)).

## Navbar, overlays, theme (latest)
- Navbar is 72px: logo + Live/Offline badge, then icon buttons (search, light/dark toggle, notifications) and an avatar-only account menu (Sign out). No search field and no name in the navbar.
- Spotlight (`src/components/Spotlight.tsx`): centered command palette opened from the search icon or Cmd/Ctrl + K; searches pages, sites and readings; arrows/Enter/Esc. Notification drawer (`src/components/NotificationDrawer.tsx`): right slide-in with All/Unread tabs, mark-all-read and empty state. Both use `src/components/overlays.css` (ease-out enter, faster exit, reduced-motion safe). Notification and alert data is frontend-only sample data.
- Dark mode: `data-mode="dark"` on `<html>`, defined in `theme.json` -> `dark` (an ArcadeOT addition, not in Figma). `index.html` applies the saved/system choice before paint; `src/theme.ts` holds the toggle (localStorage key `arcade-theme`).
- All icons render at 18px (exceptions: checkbox tick 14, small stepper 12); icon stroke is a non-scaling 1.5px.
- Typography follows the StyleGuide page: nav items body/label, avatar initials caption/strong, table header body/label. A DOM audit found every rendered text node matches a Figma text style. The logo is the SVG wordmark in `src/components/Brand.tsx`, 24px (1.5rem) tall; letters use the foreground token, the signal bars the primary token (dark mode works).
- Select popovers open right-aligned when the trigger is near the right edge, so the page never scrolls horizontally.

## Typography system (latest)
- `src/docs/TYPOGRAPHY.md` and `src/design-system/tokens/typography.ts` are generated by `npm run tokens` from `tokens/source/typography.json`, which holds all 22 Figma styles (verified against the Figma variables, node 4744:2), their "Use it for" / "Seen in" text, the four rules, the quick picker and the ArcadeOT policy.
- Policy: 14px is the minimum for readable text; 12px only for chips/badges, avatar initials, input helper text, timestamps, chart axes, keyboard hints and group labels; 10px only for xs/sm avatar initials. Pages, spotlight and drawer follow it; KPI trend text was raised to 14px. A DOM audit of sign-in, home, spotlight and drawer found only those allowed 12px uses.

## Logo exploration

- Direction chosen by the user: a wordmark in a rounded-terminal geometric sans (stroke 20, antenna bars 20 (matched), optically spaced via per-pair equal-area gaps with a 10-unit minimum, no pointed stem tips) inspired by their "signal" reference, with the second "a" (between c and d) carrying two antenna bars above the bowl; the "a" stem stops at the bowl's midline so no horn rises above it (the reference's g flipped). Files live flat in `src/assets/Logo/` (4 colour variants, `arcade-mark.svg`, `arcade-app-icon.svg`). Letters are stroke/path-built SVG (not outlined). Wired into the app via `Brand.tsx` (ink letters + blue signal, 24px tall); the old `logo.svg` mark and `OT` word are no longer used.

## Next work
Get the backend auth contract and write the real `AuthService`; then review the first-pass sign-in and dashboard direction and define the first-release scope and detailed user journeys. Obtain the backend contracts listed in [API.md](API.md) before implementing integration. Populate [DATABASE_SCHEMA.md](DATABASE_SCHEMA.md) only after receiving backend developer information.

## Live data (current)
- The web app talks to `arcadeweb-backend` through `src/api/` (sign-in, sessions, plants, readings, config files). The sample data in `src/lib/sampleData.ts` and `mockAuthService` remain only for tests, the sign-in art preview and `VITE_AUTH=mock`.
- Still not live: notifications, alerts feed beyond PLC status, subscription plan (placeholder), prepaid billing.
