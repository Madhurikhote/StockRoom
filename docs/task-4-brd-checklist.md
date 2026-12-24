# Task 4 — BRD Requirements Checklist

| BRD Requirement | Verification Artifact | Status | Notes |
| --- | --- | --- | --- |
| Cross-company stock isolation (`GET /api/data` & `/movements`) | `api/test/tenant-isolation.test.ts` + `api/src/middleware/tenantScope.ts` | Implemented | Rejects mismatched `x-company-id` vs requested `companyId` with `403`; filters queries by `company_id`. |
| Immutable stock movement ledger & stock-on-hand aggregation | `api/src/routes/movements.ts` | Implemented | Scoped by `companyId`, `itemId`, and `siteId`; `PUT`/`PATCH`/`DELETE` return `405`. |
| Lehenga 15 Feb sale-or-return tracking | Client doc / BRD note | Deferred | Out of scope for December Phase 1 submission; confirm timeline with Nikhil Jain. |
