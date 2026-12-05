# Final Handoff: Weber CS Tech Inventory Tracker

Last updated: December 5, 2026

Application URL on Weber network:
`http://timetracker.users.weber.edu/inventory-group2`

## 1) Polishing the Application

### What was stabilized before handoff

- Filter behavior is now route-scoped and session-safe:
  - Filters persist per page instead of leaking across pages.
  - Applying with no selections clears that page's filters and returns all records.
  - Filters are cleared on logout and on successful login.
- Asset add vs import validation was separated:
  - `api/src/assets/schemas.ts` is strict for normal add/edit workflows.
  - `api/src/imports/schemas.ts` is permissive for bulk CSV ingestion.
- Audit history details are resilient to sparse import rows:
  - UI validation for audit details now accepts nullable/missing fields and normalizes values.
  - Imported assets that were later audited no longer fail details rendering when optional fields are absent.
- Seed data was expanded for Davis-campus usage:
  - Additional Weber Davis rooms/buildings were added in `api/src/db/seed_data.ts`.
  - Patrick user/person seed row was included (`W01111115`).

### Current known issues / sticky bugs

- The My Requests navigation entry currently requires `ADD_EDIT_ASSETS`, even though the API supports any authenticated user viewing their own requests. If the intended audience is all signed-in users, change the dashboard availability rule in `web/src/navigation/Configuration.tsx`.

### Verified at handoff

- `api`: `npm run build` passes.
- `web`: `npm run build` passes.
- `api`: `npm test` passes all discovered API test files.
- Database init/seed flow works with the current scripts (`dbinit`, `dbseed`) and required `.env` values.

## 2) Clean Handoff Documentation

### Project topology

- `web/`: React + TypeScript + Vite frontend
- `api/`: Express + TypeScript backend
- `@types/`: shared permission/types contracts
- `Documents/`: project artifacts, references, and this handoff

### Startup checklist

1. Install dependencies in all packages.
2. Create `web/.env` and `api/.env`.
3. Confirm MySQL is running and credentials are valid.
4. Initialize and seed DB from `api`:
   - `npm run dbinit`
   - `npm run dbseed`
   - A fresh database starts with zero assets after `npm run dbseed`.
   - To add fictional demo assets for the Analytics dashboard, optionally run `npm run dbseed:analytics` from the `api` directory after setup.
5. Run both apps:
   - `web`: `npm run dev`
   - `api`: `npm run dev`

### Required environment variables

`web/.env`

- `VITE_API_URL=http://localhost:8080`

`api/.env`

- `PORT=8080`
- `DB_HOST=...`
- `DB_USER=...`
- `DB_PASSWORD=...`
- `DB_PORT=...`
- `DB_NAME=...`
- `JWT_SECRET=...`

### Seeded test accounts

These accounts are for local development and testing.
The initial password is `a`, unless changed in the local database.

| W Number | Purpose / Permissions |
|---|---|
| W01111111 | Full administrator access |
| W01111115 | Asset editing |
| W01111116 | Asset editing, archiving, and CSV import |
| W01111117 | Contact and list-option management |
| W01111118 | User and permission management |
| W01111119 | No assigned permissions |

Analytics access requires at least one assigned application permission (IDs 1–7).
Users without permissions, including W01111119, do not see the Analytics route;
direct calls to `GET /analytics/assets` return 403. Allowed users retain the existing
asset scope: permissions 1–2 are limited to assigned departments, while any of
permissions 3–7 grants the existing admin-equivalent scope across departments.

The five baseline contacts (W01111120–W01111124) are
contact-only records and cannot log in.

### Seed data coverage

- Added verified buildings and rooms for Davis and Ogden.
- Added five fictional baseline contacts, linked to SOC.
  D3, DSC, CCE, and D13 contacts have assigned locations;
  the DA contact remains unassigned pending confirmation.
- Satellite campuses are not included in this expansion.

See [Seeding Scope Notes](seeding-scope-notes.md) for room lists,
sources, and pending items.

### Architecture overview

#### Frontend

- Route/permission model:
  - `web/src/navigation/Configuration.tsx`
  - Page availability uses shared permission IDs from `@types/permissions`.
- Auth/session model:
  - `web/src/context/AuthProvider.tsx` handles token/permissions lifecycle.
  - Logout clears auth state and persisted filters.
- Filter model:
  - `web/src/filters/FilterProvider.tsx` stores filters by route key.
  - `web/src/filters/storage.ts` centralizes persistence keys/clear behavior.
- API client wrappers:
  - `web/src/api/*` modules validate response shapes with AJV.

#### Backend

- API composition:
  - `api/src/index.ts` mounts auth first, then token-protected routers.
- Database lifecycle:
  - `api/src/db/init.ts` recreates schema (drop/recreate behavior).
  - `api/src/db/seed_data.ts` seeds reference data, buildings, rooms, contacts, and users.
- Procedure layer:
  - `api/src/db/procedures/*` holds SQL data access used by route handlers.
- Validation:
  - AJV-based request guards are colocated with feature modules.

### Core workflows

- Asset Search/Add/Edit/Archive: `web/src/dashboards/Assets*` + `api/src/assets/*`
- CSV Preview/Import: `web/src/dashboards/ImportDataDashboard/*` + `api/src/imports/*`
- Audit Initiation/History/Details/Notes: `web/src/dashboards/Audit*` + `api/src/audit/*`
- System Notes UI/API: `web/src/dashboards/SystemNotesDashboard/*` + `api/src/systemNotes/*`
- My Asset Requests: `web/src/dashboards/MyAssetRequestsDashboard/*` + `web/src/api/approvalRequests.ts` + `api/src/approvalRequests/userRequests.ts`
  - The dashboard fetches the signed-in user's request history and displays the tag, description, request date, status, review date, and review note.
  - `GET /approval-requests/my-requests` is authenticated but does not require the approval permission. Its handler takes the user ID from the validated session, and `getUserAssetRequests` filters by `RequestedBy`; the client does not supply a user ID.
  - The separate admin pending/review routes remain restricted to `APPROVE_ASSET_REQUESTS`.
  - The dashboard is currently under the Assets menu and gated by `ADD_EDIT_ASSETS`.

### Changes committed by Hayden Swain-Schmit

- **Audit API consistency (September 2026):** Standardized audit equipment, details, initiation, and submission calls on the shared web API helpers and real API response shapes. Audit API methods live in `web/src/api/audit.ts`; scan-item remains a direct request because its response format is nonstandard.
- **Frontend loading/performance (September 2026):** Lazy-loaded dashboard routes and changed large PDF/export libraries to load on demand. The API also accepts requests from Vite preview on port 4173. The route-splitting change reduced the initial JavaScript bundle from about 1,065 kB to 424 kB.
- **Asset approval workflow (October 2026):** Added the `ApprovalRequest` table and the request path for asset additions that require approval. Permission 8 (`APPROVE_ASSET_REQUESTS`) controls the review queue; authorized reviewers can approve or deny requests and include a review note. Approval creates the asset and records the result.
- **Authorization and permission semantics (October–November 2026):** Added permission checks and a shared backend route-policy registry. Changing another user's permissions requires both permission 6 (user management) and permission 7 (permission management). Users retain access to their own user details/departments without permission 6.
- **My Asset Requests (November 2026):** Added the authenticated `GET /approval-requests/my-requests` endpoint, which derives the requester ID from the validated session and returns only that user's asset requests. Added the AJV-validated web API client and dashboard for request status and reviewer feedback.
- **Fall 2026 ERD (November 2026):** Added the editable diagram at `Documents/ERD_fall_2026.drawio` and its PDF export at `Documents/ERD_updated_fall_2026.drawio.pdf`.

### Notification status (important)

- SMTP/email notification pipeline is **not implemented in final handoff scope**.
- Notification UX controls are intentionally excluded in this final state.
- There are no production-ready `/notifications` endpoints or admin resend/history tools in this branch.

### Operational cautions for future teams

- `npm run dbinit` is destructive: it drops and recreates core tables.
- Keep dependency versions pinned to lockfiles; avoid broad upgrade commands without test verification.
- If login fails after environment reset, check:
  - `DB_NAME` and DB connection values,
  - seeded rows existence,
  - API started from the `api/` directory with local `node_modules` installed.

## 3) Unfinished Project Items

### High-priority unfinished items

1. Resolve Node/JWT test runtime incompatibility in auth test path (`buffer-equal-constant-time`) so `api` test suite is fully green.
2. Complete a production-grade notification subsystem only if SMTP access is approved (queueing, retries, templates, audit logs, and user preferences).
3. Finish permission-policy centralization to remove remaining duplicated checks across some route handlers and UI guards.
4. Improve List Options UX (bulk edits, discoverability, clearer add/archive flows).
5. Add integration tests for end-to-end flows (auth -> assets -> audit -> system notes) against a disposable DB.

### Medium-priority cleanup

1. Reduce frontend bundle size via route/component splitting.
2. Replace direct `fetch` usage in isolated spots with shared API helper conventions for consistent error handling.
3. Expand seed strategy for semester turnover (role-specific starter accounts, controlled fake data volume).

## 4) Final Semester Goals: Met vs Unmet

### System Enhancements

- Decouple add asset schema from import schema: **Met**
  - Separate schema files now enforce strict add rules and permissive import rules.
- Centralize permissions across codebase: **Partially met**
  - Shared permission IDs are in place and widely used; some enforcement logic remains distributed.
- Implement audit history (SystemNote) in UI: **Met**
  - System Notes dashboard and supporting API routes are available.
- SMTP server access and automated emails: **Unmet**
  - No institutional SMTP access was available during the project window.
- Seed database with initial data (rooms/users): **Partially met**
  - Core lookup tables, Davis-focused room data, and Patrick seed records were added; full client-validated canonical dataset is still pending.

### Bug Fixes

- Fix asset search validation/schema issue: **Mostly met**
  - Validation/schema split and audit-details normalization removed key blocking cases tied to imported sparse records.

### Backlog / Stretch goals

- Check in/ checkout ..
  - TODO

### Why some goals were unmet

- External dependency risk: SMTP ownership/access required institutional support outside team control.
- Time allocation shifted to stabilization and bug remediation needed for handoff-readiness.
- Data completeness depended on external canonical lists that were not fully available within the sprint window.

