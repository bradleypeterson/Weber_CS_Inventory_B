# Issues observed during Sprint 4

These findings record the Sprint 4 baseline. Sprint 5 resolved the two navigation and cache items below.

<!-- Preserve the original observations so the follow-up tests can be traced to the reported behavior. -->

| Area | Observation | Suggested follow-up |
| --- | --- | --- |
| Frontend lint | `src/api/fiscalYears.ts` has one explicit `any`; `ImportDataDashboard.tsx` has two; `AssetsDetailsDashboard.tsx` declares an unchanged variable with `let`. | Resolve these four existing lint errors separately. |
| Frontend lint warnings | Existing Fast Refresh warnings and an audit callback dependency warning remain. | Review separately without expanding the search-state change. |
| Asset details navigation | The back button is limited to users who can edit assets; its no-history fallback points to Asset Details. | Resolved in Sprint 5. See `web/src/test/assetDetailsNavigation.test.tsx`. |
| Authentication cache | The shared React Query client is not cleared by the existing logout function. | Resolved in Sprint 5. See `web/src/test/sessionCache.test.tsx`. |
| Local build speed | The existing dependency installation took several minutes before completing the baseline build. A fresh installation built substantially faster. | Use `npm ci` to reproduce the locked dependencies when troubleshooting. |
