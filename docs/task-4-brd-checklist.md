# Task 4 — BRD Requirements Checklist

| BRD Requirement | Verification Method / Command | Artifact / Link | Status | Notes |
| --- | --- | --- | --- | --- |
| Cross-company stock isolation (`GET /api/data` & `/movements`) | `TEST_BASE_URL=http://localhost:5000 npm run test:isolation` (inside `api/`) | `api/test/tenant-isolation.test.ts`, `api/src/middleware/tenantScope.ts` | Pending live DB run | Rejects mismatched `x-company-id` vs requested `companyId` with `403`; filters queries by `company_id`. |
| Immutable stock movement ledger & stock-on-hand aggregation | `POST /movements`, `GET /movements/stock/:itemId/:siteId`, `DELETE /movements/:id` -> `405` | `api/src/routes/movements.ts` | Implemented | Scoped by `companyId`, `itemId`, and `siteId`; `PUT`/`PATCH`/`DELETE` return `405`. |
| Prisma schema tenant column & index | `npx prisma db push` / `npx prisma generate` (inside `api/`) | `api/prisma/schema.prisma` | Pending DB push | Adds `companyId` (`@map("company_id")`) and `[companyId, itemId, siteId]` index. |
| Lehenga 15 Feb sale-or-return tracking | Client doc / Nikhil Jain confirmation | Client documents | Deferred | Out of scope for December Phase 1 submission; confirm timeline with Nikhil Jain. |
