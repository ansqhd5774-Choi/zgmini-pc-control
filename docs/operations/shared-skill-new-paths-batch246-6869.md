# #6869 Shared skill survey — Batch246

## Scope and fixed evidence

- Control repository: `ansqhd5774-Choi/zgmini-pc-control`.
- Control branch: `codex/shared-skill-library-20261212`.
- Previous branch HEAD / Batch245 commit: `ac5c45b4de2d6eb69d9ecd2343398680dcd669ce`.
- Previous Batch245 ledger blob: `ddf36f7384e25ad4a7cc188f840f6a51ae77377d`.
- Product source repository: `ansqhd5774-Choi/zgmini`.
- Fixed Product source commit: `584c3aec41edb91ca0b3a51c467fcddc9efa9022`.
- Product recursive tree: 3,057 entries; `truncated=false`.
- Previous cumulative count: 1,199 / 3,485 = 34.40%, Controller 292 / Product 907.
- Eight complete Product test-contract files were inspected. Each was fetched twice at the fixed Product source commit; repeated Blob SHA values matched 8/8 and matched the pinned recursive tree SHA 8/8.
- Static source/test-contract review only. No tests/scripts, PC access, provider calls, database/D1/API operations, publication, installation, production edits, workflow or schedule/configuration changes.
- Denominator remains the inherited historical survey population of 3,485, not a live repository file count.

## Index and duplicate reconciliation

- Re-fetched Batch245 ledger; exact Blob SHA: `ddf36f7384e25ad4a7cc188f840f6a51ae77377d`.
- Confirmed dedicated control branch HEAD: `ac5c45b4de2d6eb69d9ecd2343398680dcd669ce`.
- Re-fetched B75 Product baseline (124 paths) and B76–B164 consolidated index, Blob SHA `88bf0d514330f701bf518785629468a825225d48`.
- Re-fetched all 248 #6869 issue comments. All eight selected exact paths have zero matches in returned comment bodies.
- The eight selected paths are absent from the B75 Product baseline and B76–B164 consolidated index.
- Product recursive tree at the fixed source commit is complete (`truncated=false)); all eight selected paths exist in the pinned tree.
- Exact-path duplicates against B75 baseline, B76–B164 consolidated index and 248 returned #6869 issue comments: 0.
- Two-fetch source Blob SHA verification: 8/8; pinned recursive tree SHA verification: 8/8; partial/failed selected reads: 0.

## Full-source review register

| # | Product path | Blob SHA | Bytes | Static behavior / reusable contract | Boundary / reuse note |
|---|---|---|---:|---|---|
| 1 | `tests/employment-r6-claims-pit-recovery.test.mjs` | `e9000d757d43b881b7abeb727823d8cca6a976e9` | 14,897 | Audits CURRENT/HISTORY key reconciliation for 51-state weekly claims. Distinguishes missing history from revision/provenance conflicts and unverified source metadata; validates as-of availability/retrieval clocks, full-week coverage, real zero versus blank/null, same-time conflicting revisions and last verified chart/scoring point. The 600-week fixture remains PARTIAL until complete history; audit reports zero provider calls/writes. | Reusable PIT reconciliation and repair-eligibility diagnostics. Missing keys are not automatically repair-authorized; future/malformed/unproven records, equal-time conflicts and incomplete geography must HOLD. Do not backdate, synthesize states or modify scoring weights. |
| 2 | `tests/growth-bls-recovery.test.mjs` | `83327ffd31404bc4b737310672c4417dedb05594` | 2,756 | BLS request wrapper retries one 503/network interruption with a bounded wait, registers configured identity, preserves genuine zero, and returns attempt count. Persistent 503 stops after two attempts with sanitized metadata; 403, long Retry-After/429, quota guard, invalid or empty successful payloads are not blindly retried. | Reusable provider-specific retry taxonomy. Only explicitly transient failures get one bounded retry; auth/quota/invalid payloads stop. Diagnostics must not expose registration key, raw upstream body or secret-bearing details. |
| 3 | `tests/growth-census-request.test.mjs` | `58f72067e967dfd2d6d2acb4df2c16375b34ac43` | 2,544 | Census JSON request helper retries one timeout or temporary 503, reports true request count, and sanitizes transport errors so credential-bearing URLs are not returned. 400/401/403/429, invalid JSON and aborted requests are one-attempt terminal failures; provider mismatch and non-GET methods are rejected. | Reusable allowlisted GET transport with one bounded retry. Keep provider and HTTP method pinned; never retry auth/quota/client failures or an explicit abort, and never echo credentials from URLs. |
| 4 | `tests/ionq-submissions-intake.test.mjs` | `70cd53d7d297aab7d589eecec572ce504b0cd984` | 4,899 | SEC submissions intake requires the existing shared guard, issues one fixed GET with redirects disabled, validates issuer identity/metadata and stores exact raw bytes. Repeat calls reuse verified storage; failed/wrong-identity responses preserve exclusive claim without retry; concurrency permits at most one guarded provider call. Core hook is limited to the existing collection lane and ordered after normal feeds/import-only exclusion. | Reusable single-attempt, identity-bound intake with durable local evidence. Guard failure must produce no claim/network call; invalid response is not replayed; preserve existing data. This source test does not prove a live SEC request or current stored record. |
| 5 | `tests/korea-funds-cache-recovery.test.mjs` | `48771bcd643374c5b8e4618b55123cb71a3f8bd0` | 3,316 | Revision 7 endpoint uses a shorter degraded-cache TTL while backfill is incomplete, retries readiness assessment after that TTL, and switches to normal cache behavior after a complete snapshot. It checks no row read before readiness and no fallback once current-version rows are ready. | Reusable cache policy separating degraded/incomplete freshness from healthy snapshot TTL. Incomplete backfill must not appear READY; healthy cache must not be needlessly refreshed. Fixture coverage is not a live cache observation. |
| 6 | `tests/market-score-employment-r6-auth-probe.test.mjs` | `208792954afcb27e1050aa886b61e2cd227cb234` | 1,994 | Internal auth probe returns only booleans for signature, signature-input, signature-agent, ChatGPT agent match and authorization presence. Tests prove no secret header values, database/provider calls, visitor-auth lookup or logging; contract declares both databaseWrite and providerCall false. | Reusable secret-presence diagnostic without credential disclosure or side effects. Never echo header contents, tokens, or convert the probe into an authentication bypass or operational authorization. |
| 7 | `tests/pc-writer.test.mjs` | `6624eda9efeb44cd9503d94a5f4647b271f0e9f6` | 6,936 | Defines read-only SQL admission (rejects mutation, stacked statements and mutating CTEs), verifies existing-schema reads without initialization writes, and tests publication plan guarded by existing pipeline lease plus prior generation/CAS. Read adapters reject remote writes/schema changes; local cycle separates collection degradation from validated stored publication and preserves prior releases. | Reusable read/write capability separation and lease/generation-conditional publication. A stale owner/generation or incomplete market envelope must fail without changing stored output. Test fixtures do not authorize D1 writes or establish live production state. |
| 8 | `tests/projection-writer-hotpath-r54.test.mjs` | `9af1eceabb2600624adade48062397fd893db1cf` | 1,107 | Projection writer performs one conditional upsert keyed by projection type/version without a pre-read; a zero-row/superseded result is rejected as SUPERSEDED_PROJECTION_JOB. | Reusable atomic conditional-write hot path. The caller must carry source freshness/version and treat a superseded write as failure; do not add an unconditional fallback or misreport it as saved. |

## Cross-file conclusions and reuse boundaries

1. **PIT recovery is an audit before any repair.** Compare current/history identities, source revisions, provenance and availability clocks; preserve real zero while distinguishing missing and invalid values. Conflict or incomplete coverage stays HOLD/partial, with no fabricated dates, records or score inputs.
2. **Retry policy belongs to the provider and failure class.** BLS and Census examples permit one bounded retry only for selected temporary transport/server failures. Authentication, quota, client errors, aborts and invalid payloads terminate without replay. Count actual attempts and sanitize diagnostics.
3. **SEC intake is a guarded single logical attempt.** Exact issuer identity, redirect rejection, shared quota guard, durable raw-source bytes and readback/reuse prevent wrong-company storage and duplicate requests. An uncertain/failed attempt is reconciled, not blindly repeated.
4. **Freshness should reflect completeness.** Degraded caches need their own bounded TTL and incomplete snapshots remain explicitly incomplete; healthy snapshots retain their regular cache interval.
5. **Diagnostics must reveal state, not secrets.** Presence booleans and safe structured provider metadata can support troubleshooting without returning header tokens, registration keys, raw upstream payloads or credential-bearing URLs.
6. **PC Writer publication is capability- and lease-bound.** Read-only adapters reject mutation; publication requires a valid lease, current generation and complete validated envelope; prior release is preserved on stale or incomplete input. A conditional upsert with zero affected rows is superseded, not successful.
7. **Audit, tests, and operational authority remain distinct.** These test contracts identify reusable patterns but do not authorize repair, provider execution, PC installation, D1 mutation, production deployment or scheduler changes.

These observations are static test-source contracts. No BLS/Census/SEC request, D1 access, PC Writer execution, Korea funds live-cache check, PIT repair, production publication, or current PC installation was performed or independently verified in this batch.

## Accounting and resume

- Previous cumulative count: **1,199 / 3,485 = 34.40%**, Controller 292 / Product 907.
- New full-source reviews: **8 Product paths**; repeated Blob SHA matches 8/8 and pinned tree SHA matches 8/8. Partial reads: 0; unresolved selected paths: 0.
- Exact-path matches against B75 Product baseline: **0**.
- Exact-path matches against B76–B164 consolidated index: **0**.
- Exact-path matches against all 248 returned #6869 issue comments: **0**.
- New cumulative completed count: **1,207 / 3,485 = 34.63%**.
- New totals: Controller **292** / Product **915**; remaining **2,278**.
- Denominator remains the inherited historical survey population, not a live repository file count.
- Batch246 is static evidence only. No tests/scripts, PC access, provider requests, DB/D1/API operations, publication, installation, production edits, workflow or schedule/configuration changes.
- Next: **Batch247**. Preserve B75–246 source/ledger pins and exclude every previously indexed or mentioned path.
