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
- **Server data** goes through TanStack Query hooks in `lib/api/queries.ts`. Add each endpoint in three places: a Zod schema in `lib/api/schemas.ts`, a function in `lib/api/endpoints.ts`, and a hook in `queries.ts`. Mutations invalidate with `qk.*` and toast through sonner.
- **Client state** goes in Zustand stores under `lib/stores/`. Use `persist` only for what must survive a reload. Never put server data in Zustand.
- **Forms** use React Hook Form with `zodResolver`. Form schemas live in `lib/forms.ts`.
- **Screens** are listed in `lib/modules.ts` (`NAV`). Most render through the generic `ModuleScreen` in `components/screens/module/`, driven by `GET /<slug>` (screen) and `/<slug>/records`. A page's `key` in `NAV` is its API slug. `components/shell/page-content.tsx` picks the screen.
- **Layout:** `app/` holds routes only. UI lives in `components/` (`ui/` = shadcn, `common/` = shared bits and skeletons, `shell/`, `screens/`, `legacy/`). Keep files small: one concern per file.
- **shadcn first:** build UI from `components/ui/` primitives, not hand-rolled elements. To keep the original look, put the existing `globals.css` class on the shadcn component. Plain CSS overrides Tailwind's layered utilities, so only add utilities to cancel shadcn defaults the CSS doesn't set (e.g. `gap-0 py-0` on Card).
- **Inputs with icons or buttons** use `InputGroup`, so the focus ring wraps the whole box. Old rules like `.content button{min-height}` hit shadcn's button-based controls (Switch, Checkbox); `globals.css` resets them.
- **Tables** use `DataTable` in `components/common/data-table.tsx`. Module records page on the server through `ModuleRecords`; in-memory lists use `RecordsTable`.
- **Pending states:** forms await `mutateAsync` and use `formState.isSubmitting`. Exports use `useExport` (`lib/use-export.ts`).
- **Loading states:** use the skeletons in `components/common/skeletons.tsx` for data loads. `LoadingState` (spinner) is only for in-progress actions.
- **Persisted stores** must not be read before hydration. Use `useHydrated()` as `AdminApp` does.

## API

- **Admin Control API** (`/api/v1/adminControl`). `NEXT_PUBLIC_ADMIN_API_URL` in `.env` holds only the backend domain (see `.env.example`); `lib/api/client.ts` adds the path, and any path or trailing slash in the value is ignored. The QA backend is on Render and can take 30–60 seconds to wake up.
- **No route reference.** The backend's `Prospera_Admin_Control` Postman collection was never shared. Routes and shapes in `lib/api/` were found by probing Render (Dec 2026). `docs/admin-api/` and the Websites collection describe the old `/api/v1/admin/controlPlane` API, which the app no longer uses.
- **Auth:** `POST /auth/signin` {identifier, password} → `challengeToken`, then `POST /auth/mfa/verify` {challengeToken, code} → `accessToken` + `staff`. `POST /demo/start` opens a sample session on Render (403 on aws-dev). Staff accounts are separate from `/api/v1/admin` accounts. No password-reset or profile-update route was found, so neither is in the UI.
- **Screens:** `GET /<slug>` returns metrics, actions, toggles, panels, `table` (columns) and `groups` (more tables, rows from `/records?group=`). Approvals, Audit Log, Roles & Access and View as User list rows from their own paths (`LIST_PATHS` in `endpoints.ts`) and have no detail route.
- **Writes:** row actions `POST /<slug>/records/:ref/actions/:key` {note} (from each row's server-filtered `actions`; 202 = sent for approval); screen actions `POST /<slug>/actions/:key` (workflow `fields` in the body) or the action's own `route`; toggles `PATCH /<slug>/toggles/:key` {enabled}.
- **Roles:** Executive Admin and Read-only Auditor get 403 on writes. `useReadOnly()` is true when `/auth/me` permissions lack act/approve/admin. 401 signs out; 403 is only shown.

## Current state

- **Legacy UI not yet refactored:** `components/legacy/` (`revenue.tsx`, `restrictions.tsx`) comes from the v13 demo export. They're minified one-liners, and they're the only source of `pnpm lint` errors. They're out of scope until their API exists.
- **Demo-only screens:** Revenue & Settlements and Account Restrictions have no API and use browser-local demo data.
- **API gaps to raise with the backend team:** `/records` has no `sort` parameter, so sorting only reorders the current page. Feature Controls rows have an `enabled` switch but no route changes it (shown read-only). Audit Log `metrics` arrive as raw Mongoose internals and are dropped.
- **Card screens:** Payment Rails, Feature Controls and Onboarding & KYC (`CARD_SCREENS` in `module-screen.tsx`) until aws-dev sends `layout`; then the flag decides.
- **More admin APIs exist beyond the control plane:** Postman folders 20–36 (`/api/v1/admin/...` CRUD: KYC, push notifications, user/agent/lender management, CMS settings, etc.) and the guide's `/admin/mobile/organizations` and `/admin/mobile/settlements` (likely the Revenue & Settlements API). The docs don't say whether this panel should use them; ask the backend team before integrating.
- **CSV export** (`lib/csv.ts`) still prefixes every file with a "DEMONSTRATION DATA" line, including real module exports.
- **Styling:** mostly plain CSS classes in `app/globals.css`, from the original design.
