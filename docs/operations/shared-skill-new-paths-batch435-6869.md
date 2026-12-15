# Batch435 — Product MJS 정적 조사

- #6869 / codex/shared-skill-library-20261212
- Fixed Product commit: 584c3aec41edb91ca0b3a51c467fcddc9efa9022; recursive tree not truncated.
- Eight new paths; duplicate 0; two Contents reads matched text and Blob SHA 8/8 in preceding investigation; fixed tree SHA matched 8/8. Two shorter sources reviewed in full; six longer sources reviewed through selected declarations and validation expressions only.

| Path | Blob SHA | Static classification |
|---|---|---|
| worker/p0-production-fred-probe.mjs | d35abbd9377dcde6c6caf89acb9cbd4a6814c736 | Historical diagnostic wrapper: injected transport, runtime classification and upstream-enabled reporting; not proof of authorization or actual upstream requests. |
| worker/p0-runtime-signals.mjs | 9ca9095b1c71ef5cbc4b57a091c040842291e8ec | Runtime classification from host, build and platform signals; diagnostic-only response, method/query/expiry admission and no upstream fetch. Classification does not replace authentication. |
| worker/phase1-korea.mjs | b07ba81b8b1922ddbdf3f5bbcc702bbdd6992b3e | Selected numeric/period normalization, provider wrapper parsing, staged diagnostics, metadata filtering, KOSIS dimension and hierarchy checks; sanitization effectiveness not certified. |
| worker/phase2-bok-research.mjs | bcb38a582af188b3b00f37d108242cd9253fd11b | Selected table/item/unit identity matching, bounded response reading, request/time budget, pagination total consistency and repeated-page rejection. |
| worker/phase2-fsc-scoped.mjs | c5c634e3a710f604d2842dfbea82f4e68da552d5 | Selected scoped indicator input admission, date and row-count limits and delegated analytical helpers. |
| worker/phase2-korea-analysis.mjs | 050974128765451da43a4c54423d82209ad78480 | Selected quantile, tied rank, correlation, change and distribution helpers, credit composition comparison and tolerance checks. |
| worker/phase2-korea-history.mjs | 46cb6c135fe9aa76d3fff3d413e52004d4b55a9a | Selected history URL/page parsing, bounded JSON and provider error classification declarations; complete pagination behavior not certified. |
| worker/phase2-methodology.mjs | dce21ba1a3311b4e55348d5441e09e0b08e6ca35 | Selected observation cap, winsorization, rolling percentile, weights and component-count validation, composite and coverage analysis declarations. |

## Reuse and authority boundaries
- Candidates: runtime classification, provider response normalization, staged diagnostics, source identity checks, bounded pagination, statistical analysis and weight/coverage validation.
- P0 transport policy expired 2026-09-19T23:59:59Z. Historical references only; no reactivation or expiry change. Runtime classification is not authentication. Existing financial methodologies, weights, provider entitlements, credentials, collection schedules and publication authority remain unchanged.
- Statistical correctness, sanitization, actual request bounds and delegated behavior require independent verification. No tests executed, provider calls, browser execution, local writes, database writes, scheduled task changes or publication. Unread implementation and dependencies not certified.

## Inventory
- Product 2155; Controller 292; total 2447; MJS 2431/3485 (69.76%); remaining 1054; non-MJS 16.
- Duplicate register unchanged: 83 paths / 98 additional occurrences.
- Next: Batch436, next eight unregistered Product MJS.
