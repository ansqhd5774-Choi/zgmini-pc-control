# Batch343 — Product MJS 정적 조사

- #6869 / codex/shared-skill-library-20261212
- Fixed Product commit/tree: 584c3aec41edb91ca0b3a51c467fcddc9efa9022; recursive tree not truncated.
- Eight new paths; exact-path duplicate 0; two source reads matched 8/8; pinned tree SHA recorded. Selective static review.

| Path | Blob SHA | Static classification |
|---|---|---|
| scripts/seo-canonical-edge-health.mjs | 4e373d1c9e6c505332b16a012709b64d06d8ba32 | Exact permanent redirect status/location validator; fixed live edge cases and abort timeout. |
| scripts/seo-production-health.mjs | 95fe5ee525e3582460af560276bfdf635360465a | Deployment-linked SEO health runner; fixed sitemap/marker contract, HTML metadata, structured data, crawl and redirect checks; bounded concurrency. |
| scripts/supply-r10-calculate.mjs | 9b8ec29117d11c452ceb3287bd7b0745cf31680b | Read-only SQLite input, compressed snapshot decode, score/contribution invariants and observation cutoff comparison; writes research report. |
| scripts/supply-r10-compare.mjs | 786f8e4b108561d46bac879d27337ee97c88eb16 | Stored/current-vintage model comparison, alternative input sensitivity, correlation and contribution attribution; optional external fetch and report writes. |
| scripts/supply-r10-sensitivity.mjs | cfddea59d1f2cf3d0cfeecdd9632a64a991670a9 | Scenario matrix for weekly weighting, controls and PCE variants; paired differences, adjacent direction changes, cutoff checks; research output writes. |
| scripts/supply-r10-stored-audit.mjs | e84eed2df7b4fdc45f1251658c3b03d620f70f90 | Read-only latest snapshot inspection by fixed prefix, date/release metadata summary; local report writes. |
| tests/about-intro-bootstrap-browser-r6.mjs | fddb514b3139531628cd7b3b1439888cdfbb5533 | Browser fixture delays hydration, intercepts API/external requests, checks early dialog dismissal, preference persistence, expiry, responsive geometry and evidence nonmutation. |
| tests/alpaca-quota-worker.mjs | ed0120923224a44429a6f9884394e79c94119842 | Quota-ledger worker harness counts admitted/blocked attempts and writes result file; caller controls base and attempts. |

## Reuse and authority boundaries
- Candidates: exact redirect contract, deployment-linked crawl checks, score invariants, observation cutoff comparisons, paired scenario analysis, metadata-only audit, hydration interception fixtures and quota accounting harness.
- SEO runners perform real HTTP if invoked; production runner uses existing GitHub token and Cloudflare wait helper. Fixed URL count and content markers are version-specific; regex HTML parsing and JSON-LD type presence are not full semantic or indexability proof. Timeout and four-way batching do not bound response bytes. No live checks or credential access.
- Supply calculation and audit open SQLite read-only with query_only but write local research outputs. Compare may fetch FRED and World Bank data and write files on missing cache. Top-level code is not safe to import as a pure skill. Current-vintage observation truncation does not prove point-in-time release availability; correlation does not establish causal independence. Fixed date cutoffs and assumptions about nonempty paired samples require review. Compressed body and report reads lack explicit aggregate byte bounds.
- Sensitivity runs alternative aggregation/control/PCE configurations; score-range and contribution assertions are proposed evidence only here. Direction reversals are not real-world accuracy labels. Stored audit counts presence of release metadata, not verified publication vintage.
- Browser fixture launches Chromium with no-sandbox and configurable base, writes screenshots and modifies isolated browser storage; requires approved isolated test environment and verified target. Do not generalize its network interception into real production validation. Quota worker writes ledger/result effects and does not validate caller-controlled attempt count or output suffix locally; use only bounded isolated fixture paths. No browser or quota harness execution.
- Selective static review; tests executed 0. No PC/provider/D1/CI/subprocess execution, credential access, operational changes or global skill promotion.

## Inventory
- Product 1419; Controller 292; total 1711; MJS 1695/3485 (48.64%); remaining 1790; non-MJS 16.
- Duplicate register unchanged: 83 paths / 98 additional occurrences.
- Next: Batch344, next eight unregistered Product MJS.
