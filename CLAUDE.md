# Prospeva Admin Control

Admin panel for Prospeva staff. Next.js 16 App Router, React 19, Tailwind 4, shadcn/ui, pnpm. See README.md for the architecture.

## Working preferences

- **Libraries:** use standard libraries rather than hand-rolled code, and suggest them up front.
- **Next.js features:** keep them to a minimum.
- **Scope:** work in stages, e.g. architecture/API first and UI later. Don't touch areas outside the current stage.
- **Testing:** the user tests manually. Don't run long browser/e2e passes or write tests unless asked.
- **Commits:** the user commits. Don't commit unless asked.
- **Memory:** save anything worth remembering in this file, never in global or home-folder memory.

## Conventions

- **Browser only.** The app calls the admin API directly from the browser. Don't add Next API routes, server actions, middleware/proxy, or server-side data fetching.
- **Server data** goes through TanStack Query hooks in `lib/api/queries/`. Add each endpoint in three places: a Zod schema in `lib/api/schemas/`, a function in `lib/api/endpoints/`, and a hook in `lib/api/queries/`. Each folder has one file per area (`core.ts` for shell, auth and generic screens) and an `index.ts` that re-exports them, so imports stay `@/lib/api/schemas` etc.; a new area's endpoints are also spread into `endpoints` in `endpoints/index.ts`. Area query keys sit under `["module", slug, …]` so `useInvalidateModule(slug)` refreshes the whole screen; don't reuse the generic keys `screen`, `records` or `record` there (the page head caches the generic screen under `screen`, so an area screen query uses `area-screen`). Mutations toast through sonner. Small areas can skip their own hooks: `useApiList`, `useApiRead` and `useApiWrite` in `queries/core.ts` take an endpoint call.
- **Client state** goes in Zustand stores under `lib/stores/`. Use `persist` only for what must survive a reload. Never put server data in Zustand.
- **Forms** use React Hook Form with `zodResolver`. Form schemas live in `lib/forms/` (one file per area, re-exported by `index.ts`). A 400 from the API may list `data.missing` (kept on `ApiError.data`); mark those fields.
- **Screens** are listed in `lib/modules.ts` (`NAV`). Most render through the generic `ModuleScreen` in `components/screens/module/`, driven by `GET /<slug>` (screen) and `/<slug>/records`. A page's `key` in `NAV` is its API slug. `components/shell/page-content.tsx` picks the screen.
- **Layout:** `app/` holds routes only. UI lives in `components/` (`ui/` = shadcn, `common/` = shared bits and skeletons, `shell/`, `screens/`). Keep files small: one concern per file.
- **shadcn first:** build UI from `components/ui/` primitives, not hand-rolled elements. To keep the original look, put the existing `globals.css` class on the shadcn component. Plain CSS overrides Tailwind's layered utilities, so only add utilities to cancel shadcn defaults the CSS doesn't set (e.g. `gap-0 py-0` on Card).
- **Inputs with icons or buttons** use `InputGroup`, so the focus ring wraps the whole box. Old rules like `.content button{min-height}` hit shadcn's button-based controls (Switch, Checkbox); `globals.css` resets them.
- **Area panels** under a generic screen are registered by slug in `components/screens/extras/index.tsx` (`SCREEN_EXTRAS`; `handles` hides screen buttons the panels replace). Record sheets for rows with their own detail route are registered in `components/screens/details/index.tsx` (`RECORD_DETAILS`). Build lists with `ActionList` (rows, row actions with a dialog or a read-only `view`, a create form), forms with `ActionDialog` (fields from `DialogField`, including `file` and `record`), and calculators or checks with `ToolPanel`, all in `components/common/`.
- **Reference fields** (a field naming another screen's record) use `RecordPicker` (`components/common/record-picker.tsx`, Radix Popover + cmdk with server search), never a text box. Screen action fields get it from `REFERENCE_FIELDS` in `lib/reference-fields.ts` by field key; add new keys there. Base UI popups (the shadcn `Combobox`) can't be used inside Radix dialogs or sheets.
- **Tables** use `DataTable` in `components/common/data-table.tsx`. Module records page on the server through `ModuleRecords`; in-memory lists use `RecordsTable`; flat API rows go through `fromFlatRow` first. Short lists with no paging or export use `SimpleTable`. Module tables export through the server (`/<slug>/records/export`: GET for all matching rows, POST {refs} for selected) and sync page size and columns with `/tablePreferences/:slug` (`useTablePrefsSync`).
- **Pending states:** forms await `mutateAsync` and use `formState.isSubmitting`. Exports use `useExport` (CSV built in the browser) or `useFileExport` (the API's `/export` routes return `{ filename, mime, content }`), both in `lib/use-export.ts`.
- **Loading states:** use the skeletons in `components/common/skeletons.tsx` for data loads. `LoadingState` (spinner) is only for in-progress actions.
- **Persisted stores** must not be read before hydration. Use `useHydrated()` as `AdminApp` does.

## API

- **Admin Control API** (`/api/v1/adminControl`). `NEXT_PUBLIC_ADMIN_API_URL` in `.env` holds only the backend domain (see `.env.example`); `lib/api/client.ts` adds the path, and any path or trailing slash in the value is ignored. The QA backend is on Render and can take 30–60 seconds to wake up.
- **Route reference:** `docs/Prospeva_Admin_Control.postman_collection.aws-dev.json` (aws-dev, Dec 2026) lists request bodies but has no saved responses. Response shapes in `lib/api/` were found by probing Render.
- **Auth:** `POST /auth/signin` {identifier, password} → `challengeToken`, then `POST /auth/mfa/verify` {challengeToken, code} → `accessToken` + `staff`. Password: `POST /auth/forgotPassword`, `/auth/resetPassword`, `PUT /auth/changePassword`; `GET /auth/sessions`; MFA enrollment `POST /auth/mfa/enroll/start|confirm` (shapes guessed, not seen live). `POST /demo/start` opens a sample session on Render (403 on aws-dev). Staff accounts are separate from `/api/v1/admin` accounts. In demo sessions `/shell` sends `demoBar`; `DemoBar` (`components/shell/demo-bar.tsx`) switches the acting role (`POST /demo/actingRole` {role}: actor, requester, reviewer), so maker-checker steps can be tried by one person, and offers reset and exit.
- **Screens:** `GET /<slug>` returns metrics, actions, toggles, panels, `table` (columns) and `groups` (more tables, rows from `/records?group=`). Approvals, Audit Log, Roles & Access and View as User list rows from their own paths (`LIST_PATHS` in `endpoints/core.ts`); their sheets come from `RECORD_DETAILS`.
- **Writes:** row actions `POST /<slug>/records/:ref/actions/:key` {note} (from each row's server-filtered `actions`; 202 = sent for approval); screen actions `POST /<slug>/actions/:key` (workflow `fields` in the body) or the action's own `route`; toggles `PATCH /<slug>/toggles/:key` {enabled}.
- **Feature Controls Configure sheet** (aws-dev only, not on Render yet; `components/screens/feature-configure/`): `GET /feature-controls/records/:serviceRef/workspace` drives it; `GET /feature-controls/lookup?q=` finds a record; drafts `POST /records/:serviceRef/requests`, `PUT|DELETE /requests/:ref`; `POST /requests/:ref/submit` (400 → `data.missing`); attachment `GET /requests/:ref/attachment`. Requests are review records only and never change the service. Its schemas accept several spellings because no response sample has been seen; tighten them once aws-dev answers.
- **Account Restrictions** (`components/screens/restrictions/`): `GET /account-restrictions` (banner, counts, form choices), `/form-options?userType=` (scopes + accounts), `/register` (search, status, page; `/register/export`), `/history`; `POST /requests`, `/requests/:ref/review` {decision, note} (decides restrictions and restorations), `/requests/:ref/restore` {reason, evidenceRef} (Active or Scheduled only).
- **Revenue & Settlements** (`components/screens/revenue/`): `GET /revenue-settlements` (tabs, currencies) and `/summary`, `/allocations` (+ `/export`), `/receipts/:receiptNo`, `/partner-settlements`, `/fees-accounts` (all take `currency`), `/payout-batches`, `/statements`, `/history`. Writes: `POST /payout-batches` {kind: beneficiary|partner|agent|prospevaRevenue, payee, amount in USD} (409 with `availableUsd` when too high), `/payout-batches/:ref/decision`, `/mark-paid` (simulated), `POST /statements` {period, currency, kind}, `/statements/:ref/sign`, `POST /review-balances`.
- **Screen extras** (`components/screens/extras/`, `details/`), routes relative to the screen slug:
  - Approvals: `/approvals/:ref` (+ decide, execute, withdraw), drafts, `/policies` and `/policies/:key`, `/queue/export`.
  - Audit Log: `/events/:seq` (+ `/verify`), `/integrity`, `/exports` (approval first, then `/exports/:ref/download`).
  - Roles & Access: `/roles/:key` (+ `/review`), `/permissions`, `/staff` (suspend, reinstate, revoke, role), `/invitations` (resend, revoke), `/sessions/:sid/revoke`, `/access-requests` (approve, reject, return).
  - Reports: `POST /run` (returns the CSV in `run.content`), `/runs`, `/schedules` (pause, resume, delete), `/exports` (approval first). The screen sends `frequencies` and `datasets`.
  - Settings: `/platform-limits` (staged `POST /config-changes` {configRef, path, to, reason} → approval; `/config-changes/:ref/decision`), `/notifications` (+ `PUT /notifications/personal`), `/integrations` (request form choices), `/partner-config-requests` (draft, `PUT`, `/review` = completeness check, `/submit`, `/decision`, `DELETE`).
  - Employers: `/directory` (+ `/:id`), `/sync-status`, `/corrections` (one open per event; approve, reject), `/invitations` (409 for an email already invited).
  - View as User: `/sessions/:ref`, `/sessions/:ref/view` (masked data, shape varies), `/sessions/:ref/end`, `/elevation-requests` (approval), `/history`.
  - Feature Controls: the card switch stages `POST /records/:ref/stage` {enabled, reason, availability} (409 if one is staged); `/changes` (+ `/impact`, `/submit`, `DELETE`). Nothing changes until approval.
  - ProspevaAI: `/prospeva-ai/threads` (+ `/:id`, `DELETE`). Payment Rails: `/disclosure-standard`, `POST /disclosure/validate`. Fees & FX: `POST /fees-fx/quote`. Overview: `/overview/money-movement?currency=ALL|LRD|USD`.
  - Top bar: `/notifications` (+ `/:id/read`, `/readAll`).
- **Roles:** Executive Admin and Read-only Auditor get 403 on writes. `useReadOnly()` is true when `/auth/me` permissions lack act/approve/admin. 401 signs out; 403 is only shown.

## Current state

- **Integration plan from the Dec 2026 collection:** A (Account Restrictions, Revenue & Settlements), B (password, sessions, MFA enrollment) and C (screen extras, notifications, table preferences, server exports) are done; every route in the collection is used except those listed under "Not integrated on purpose". D (Operations Center, `/applications`, `/connections`) waits for the backend to confirm they belong in this panel.
- **API gaps to raise with the backend team:** `/records` has no `sort` parameter, so sorting only reorders the current page. Audit Log `metrics` arrive as raw Mongoose internals and are dropped. Revenue: `/allocations/export` wraps dates in extra quotes; `POST /statements` accepts any `period` and turns any `kind` into Monthly; statement signing stays 403 ("generator cannot sign") even after switching the demo acting role.
- **Card screens:** Render now sends `layout`, which decides; `CARD_SCREENS` in `module-screen.tsx` is the fallback when it is missing.
- **Not integrated on purpose:** the collection's self-registration, public access requests, invitation accept, `/refresh`, `/health` and `/public/landing` (skipped by decision, Dec 2026); Linked pages (group D, on hold); `/internal/*` (backend to backend). The old `/api/v1/admin/...` APIs are out of scope unless the backend team says otherwise.
- **CSV export** (`lib/csv.ts`) still prefixes every file with a "DEMONSTRATION DATA" line, including real module exports.
- **Styling:** mostly plain CSS classes in `app/globals.css`, from the original design.
