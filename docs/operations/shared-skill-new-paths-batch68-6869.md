# #6869 Batch68 workbook and statistics dependencies
Product tree 584c3aec41edb91ca0b3a51c467fcddc9efa9022. Reconstructed 311 unique baseline from 16 immutable ledgers; four new paths, zero overlaps.
| Path | Blob | Classification |
|---|---|---|
| scripts/supply-r10-extra-sources.mjs | 69bda2ca203b2da1d3ad601fcf3e76b7c109808f | restricted collector, B67 deferred credit resolved |
| lib/diagnostic-layer/xlsx-lite.mjs | ae7ff5e946ebd188b39d11b17e9c27b071c604b1 | existing reusable workbook reader, resource contract limitations |
| lib/diagnostic-layer/nyfed-worldbank-adapters.mjs | d9acdd337035f8c45c5ef92e4b7852ec180148c8 | provider schema adapters, date conversion |
| lib/diagnostic-layer/nyfed-worldbank-components.mjs | d626f7918ef92018eb760fa68908c82f9f7da1ff | existing normal CDF helper, domain scoring |
XLSX reader defaults 512 entries, declared 20,000,000 bytes per entry, actual aggregate 50,000,000 bytes. Deflate output materialized before aggregate check; declared entry size checked before inflate, actual size equality conditional on nonzero declaration. Not a hard streaming memory bound. ZIP64 unsupported, methods 0/8, selected entries held in Map; no disk extraction in inspected function. No security certification.
Adapter parseMonthText accepts date-shaped strings without UTC roundtrip, supports month strings, month names and rounded Excel serial from 1899-12-30. Distinct from strict Supply CSV validator. Number coercion may turn empty cell text into zero; preserve domain behavior until fixtures reviewed. Current-vintage rows do not establish point-in-time availability.
normalCdf rejects nonfinite inputs, uses existing erf approximation; already imported by supply-r10-candidate, no duplicate implementation needed. GSCPI score 100*Phi(-GSCPI); copper raw-only and CMDI unresolved scoring must remain domain-specific. No formula changes.
Extra sources guarded CLI, three parallel fetches, 45s timeout, validated storage and manifest write; not a passive skill. B67 deferred dedup now complete.
Cumulative 315/3485 (199 Controller,116 product), 3170 remaining, denominator historical. Source excerpts for XLSX and adapters, full components and prior extra-sources body. No tests/live calls/production changes. Next inspect remaining adapter bodies and existing workbook/statistical regression tests, compare storage contracts; denominator verification still blocked.
