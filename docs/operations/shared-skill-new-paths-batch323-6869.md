# Batch323 — Product MJS 정적 조사

- #6869 / codex/shared-skill-library-20261212
- Fixed Product commit/tree: 584c3aec41edb91ca0b3a51c467fcddc9efa9022; recursive tree not truncated.
- Eight new paths; exact-path duplicate 0; two source reads and pinned tree SHA matched 8/8.

| Path under scripts/pc-writer | Blob SHA | Static classification |
|---|---|---|
| inflation-census-m3-archive-headers-readonly.mjs | ab34d908afbae940377a0cb2d5698118659b48c1 | Offline archive header diagnostics; bounded year/file scope, symlink and hash checks, repeated reads, redacted summary. |
| inflation-r2-trend-date-refresh.mjs | 5ac33f63bcc786b6451e8046dd55f5f434a6ad22 | Pure legacy-shape compatibility gate; strict calendar and score validation, final trend point correction only. |
| inflation-sce-collector.mjs | 2622d37c06f5983795b4a20399ab611838d25824 | Injected fetcher, HTTPS host/redirect/stream bounds, immutable SHA archive and staged latest pointer readback. |
| inflation-sce-source.mjs | 0ab6eca82e19b3d26f2808bb343833653f0fa9da | Exact worksheet series parsing, YYYYMM and numeric validation, missing-month distinction; no direct IO. |
| inspect-earnings-r5-forward-overlap-map-r1.mjs | 9f9934b08a62d2beef6121475510f0fbbf136cc2 | Research-only component semantic mapping and descriptive multi-point readiness; production gate always false. |
| ionq-filing-publication.mjs | 230f7949421a6d39b3e357a4f3fe822153e2e6e0 | Stored filing projection; archive fingerprint, preimage CAS, submitting ledger and exact readback without replay. |
| ionq-financial-history-publication.mjs | f4c9dcf8eb9a4b3044963505d97867fd3b070257 | Identity namespace/fiscal context, monotonic anchor and historical preservation, CAS and unknown outcome reconciliation. |
| ionq-submissions-intake.mjs | 57f3f9a7593195185f4493149a508876d16b349b | Identity-driven SEC intake, exclusive attempt claim, bounded stream, non-replacing hard link and hash readback. |

## Reuse and authority boundaries
- Candidates: bounded offline header inspection, strict shape-specific repair, source series parser, immutable archive with readback, exclusive attempt and exact preimage CAS reconciliation.
- Archive inspector is source-only; lstat/realpath/hash checks are not a general race-proof filesystem guarantee. Trend repair is methodology-specific, not generic historical rewriting.
- SCE current vintage is explicitly not look-ahead safe. Fetch timeout depends on injected fetcher honoring abort. Immutable archive and mutable pointer can have partial effects. Caller-approved path and quota require independent verification.
- Overlap map is descriptive only; E1-R4 proxies are not exact E1-R5 history. Readiness counts are not proof of PIT alignment or activation approval.
- Issuer publishers have local ledger and remote D1 effects; preserve namespace, historical fiscal context, existing single-owner lock and authenticated remote authority. Fingerprint is metadata, not content hash. Intake uses caller-supplied SEC guard; boolean alone does not prove quota/authentication. Exclusive claim intentionally preserves failed attempts; no automatic replay. No delegated implementation or runtime authority certified.
- Selective static review, tests executed 0. No PC/provider/D1/CI/subprocess execution or operational changes; no global executable skill promotion.

## Inventory
- Product 1259; Controller 292; total 1551; MJS 1535/3485 (44.05%); remaining 1950; non-MJS 16.
- Duplicate register unchanged: 83 paths / 98 additional occurrences.
- Next: Batch324, next eight unregistered Product MJS.
