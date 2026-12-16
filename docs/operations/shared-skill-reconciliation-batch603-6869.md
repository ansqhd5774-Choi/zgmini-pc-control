# #6869 Batch603 — B55 reconciliation and app reference inventory
B55 and B602 each contain 77 IDs. All 67 named-symbol matches in B602 are also present in B55 mappings. Five previously inline entries remain inline; failure-proof was already inline in B55 (unlike B56). Four incorrect B55 associations: process-inventory-readonly, timeout-proof, source-audit, theme-nine-r32-raw-coverage-readonly. Use B602 branch locations and corrections, not original B55 handler mappings. No new distinct defect beyond B602's five. Lexical comparison only, not complete call graph.

Product fixed commit 584c3aec41edb91ca0b3a51c467fcddc9efa9022, tree ddf902ad35713fd876843f0aacd2e61fb542e91d. Excluded historical asset-bubble panel and eight B601 paths. Eight new bodies retrieved, SHA matches 8/8; selected excerpts reviewed.
| Path | Blob | Classification |
|---|---|---|
| app/companies/company-financial-history.tsx | 627222f86c059eb7c26f5e04e218f7ec77c5d115 | financial history composition, existing ratio/TTM helpers, accession dedup |
| app/companies/company-overview.tsx | 3ffca5bacb13e52432d009399ddc82b710077548 | fiscal period helper and financial unit presentation |
| app/companies/ionq/financial-history.tsx | bf5c66b12ee9fb5b7232ed007af6b0c0a6f7bef7 | compatibility re-export, not duplicate implementation |
| app/companies/ionq/ionq-overview.tsx | 32ecb02fc7fa429d68803e43a1509669557cd9fa | compatibility re-export |
| app/companies/ionq/page.tsx | 34d0cac91e9e50ec9d8e429a861552d5671940e6 | parallel stored reads and domain fallback |
| app/companies/page.tsx | f037f13f4530835ac62ba2c30f298d4b06b35587 | domain page composition |
| app/content-help.tsx | 742d33501b2f940e1ef140c461900e2a1eec4c0d | viewport-clamped help placement, event cleanup and pointer/keyboard behavior |
| app/core-pce-row.tsx | 55bed9c1dfe1df7339f34c5a8f5656c1f8ca23bb | domain chart, periodic stored API read and cleanup |
Reuse existing financial helpers and compatibility exports, not copied implementations. Review candidates: accession dedup granularity, fallback provenance, help positioning and focus, polling overlap/cancellation and runtime payload validation. No endpoint invocation or confirmed runtime defect.
Expanded source evidence 3798/3914 (97.04%), TSX 105/221, remaining 116 app TSX. No operating changes/tests. Next B604: reconcile B601/B603 app paths, inspect next eight; continue design lifecycle and discovery deliverables separately. Overall design not certified complete.
