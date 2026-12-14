# #6869 Shared skill survey — Batch221

## Scope and fixed evidence

- Control repository: `ansqhd5774-Choi/zgmini-pc-control`.
- Control branch: `codex/shared-skill-library-20261212`.
- Previous branch HEAD / Batch220 commit: `1d141aed143e09606340ea85307f13a9cb8406bd`.
- Previous Batch220 ledger blob: `dba0821d99b641c8fdb849750c4e2b96c9f42527`.
- Product source repository: `ansqhd5774-Choi/zgmini`.
- Fixed Product source commit: `584c3aec41edb91ca0b3a51c467fcddc9efa9022`.
- Previous cumulative count: 999 / 3,485 (28.67%), Controller 292 / Product 707.
- Eight complete Product test-contract files were inspected. Each was fetched twice from the fixed Product commit; all repeated Blob SHA values matched.
- Static source/test-contract review only. No tests or scripts were executed; no DB/provider/API calls, PC access, production source changes, publication, installation, workflow or schedule/configuration changes.
- Denominator remains the inherited 3,485 historical survey units, not a live repository file count.

## Index and duplicate reconciliation

- Re-fetched Batch220 ledger blob `dba0821d99b641c8fdb849750c4e2b96c9f42527`; branch HEAD before Batch221: `1d141aed143e09606340ea85307f13a9cb8406bd`.
- Re-fetched B75 Product baseline and B76–B164 consolidated index. Baseline Product paths: 124. Consolidated index blob `88bf0d514330f701bf518785629468a825225b48`; checkpoint blob `2f3302d0303237eea28570b38c8d8693787b2f4a`.
- Retrieved all 223 #6869 issue comments and compared exact selected paths to comment bodies. Exact-path matches: 0.
- Product tree at pinned source commit: recursive listing 3,057 entries, `truncated=false`.
- All eight selected paths exist in the pinned Product tree and are absent from the B75 Product baseline, B76–B164 consolidated index, and all 223 returned issue-comment bodies. Exact-path duplicates: 0.
- Two-fetch source SHA verification: 8/8 matched; partial or failed selected reads: 0.

## Full-source review register

| # | Product path | Blob SHA | Bytes | Static behavior / reusable contract | Boundary / reuse note |
|---|---|---|---:|---|---|
| 1 | `tests/d05-lineage-after-archive-r1.test.mjs` | `494101f31c94f624050a590ebe78829e9e5489c2` | 3,914 | Prepares a private D05 lineage candidate only after a local composite archive reports LOCAL_STORED and exact DB readback matches the calculation. Requires seven verified selected sources, source SHAs and a record time not earlier than calculation. UNCHANGED, failed archive, incomplete inputs, stale archive or unknown source identity do not produce a candidate. | Candidate preparation is local/read-only and explicitly does not prove complete D05 lineage, effective use or public D1 publication. Archive status alone is insufficient without exact readback. |
| 2 | `tests/d05-lineage-event-append-r1.test.mjs` | `6af9e615a8fc79b1b5cb7963f54811b9cf002782` | 10,903 | Appends durable local JSONL events only with an exclusive Writer lease; idempotent same-event append returns NOOP. Restricts creation to the approved private score-lineage path; rejects symlinks, path escapes, invalid contract, hash conflicts, partial/corrupt lines, held locks, lost leases and capacity overflow. Cooperative concurrency produces one event. | Lease proof precedes disk mutation. Never steal a lock, repair unknown/corrupt ledger state, overwrite conflicting evidence or create arbitrary directories. |
| 3 | `tests/d05-lineage-event-contract-r1.test.mjs` | `3f1cd9f8aeb78ecfbc0eb648b41105be6c349662` | 6,522 | Defines a stable, digest-bound event from a verified seven-source local archive link. Event identity derives from exact calculation time; receipt-time changes do not change stable digest. Distinguishes direct reader-ID evidence from retrospective shadow matching. Rejects incomplete sources, unverified link, duplicate IDs, digest tampering, unexpected private fields, malformed dates/scores and sources stored after calculation. | A seven-source selection witness is not complete D05 input lineage or proof of public D1/effective use. Keep raw source bodies and secrets out of the event. |
| 4 | `tests/d05-lineage-local-record-r1.test.mjs` | `4598e9f78fd20ed117e6cbb4d999f26268a9d17d` | 4,400 | Integrates archive readback, source identity and exclusive Writer lease into one local-record operation. A single saved event creates one verified JSONL entry; same event is NOOP; unchanged archive avoids DB read and ledger creation; missing lease or unknown runtime SHA prevents recording; conflicting evidence preserves the first receipt. | End-to-end local recording must not promote local evidence to public publication. Keep the first immutable evidence receipt on conflict. |
| 5 | `tests/d05-private-theme-final-events-r1.test.mjs` | `508e7d54c462989c14d156aee98d04ff8dfcd4eb` | 6,907 | Stores genuine clocked private final-score events with immutable content SHA and readback verification. Allows multiple real calculations from the same source snapshot, while producing one daily point; exact replay is idempotent. Preserves zero scores, rejects trend-derived synthetic PIT dates, source tampering, clock mismatch, conflicting same-time scores, corrupt immutable output, future events and invalid date ranges. | Final score, event timestamp and observation date must remain distinct. Private event storage must exclude raw/trend/secret indicator inputs and verify immutable bytes after write. |
| 6 | `tests/d05-writer-runlocal-bridge-r1.test.mjs` | `8e9e5540927ab786df8a1fb9b59e39e4a26c741e` | 3,638 | Verifies D05 witness is wired only to an inherited live Core publication owner and only after market calculation, local score save and successful composite archive. Captures one selected-input witness and passes explicit source/config hashes and lease to the private ledger. It also protects paid breadth/history selection, complete-market checks and no-network calculation boundary. | The bridge cannot invent the private ledger before local archive success. A failed market calculation preserves previous release; do not expose raw capture/input fields in the report. |
| 7 | `tests/d1-failure-diagnostics.test.mjs` | `12c66bac6758eaef93a0d4ccb5b4f6d0ce674b1e` | 4,864 | Records sanitized D1 HTTP/result/auth failures with database role, provider code, Cloudflare ray, phase, elapsed time and statement digest. Bounds and classifies non-JSON, malformed and oversized error bodies; retains safe structured codes when diagnostic disk write fails; excludes SQL, bind parameters, token, raw body and untrusted identifiers. | Diagnostic record must remain immutable when later success receipts are written. Preserve safe failure provenance without logging secrets, query text or untrusted extra fields. |
| 8 | `tests/d1-request-auth-refresh.test.mjs` | `86966eb7f9b0d48b44b88e537c710270a17c9173` | 5,822 | Resolves credentials at request time, refreshes expired or near-expiry tokens before dispatch, waits a bounded expiry boundary, reuses concurrently renewed credentials and reconciles timed-out CLI refresh against a valid renewed file. Only changed credentials allow one retry for reads; mutations are never replayed; repeated rejection stops. | Never retry a mutation after 401/403 or an uncertain result. Reuse exact refreshed-file readback and fail closed on stale/malformed credentials or repeated rejection. |

## Cross-file conclusions and reuse boundaries

1. **D05 lineage is a staged evidence pipeline:** selected input proof, local archive readback, stable event contract, exclusive-owner append and local record receipt are separate gates. Local evidence must not be relabelled complete lineage, public D1 publication or effective use.
2. **Immutable append requires ownership and fail-closed filesystem rules:** enforce an inherited Writer lease, approved leaf path, safe file type, stable digest, append capacity, lock integrity and idempotent same-event handling. Conflicting/corrupt history is preserved for reconciliation, not repaired or overwritten.
3. **Private final-score history must preserve true calculation clocks:** immutable SHA/readback, timestamp/date separation, exact replay idempotence and one daily projection prevent trends or retries from inventing point-in-time observations.
4. **Run-local integration must follow operation order:** calculate, save local score, verify composite archive, then prepare/append the lineage witness under the live Core owner. Any earlier failure must preserve previous release state and avoid new lineage claims.
5. **D1 diagnostics should be useful but non-sensitive:** preserve structured safe provider evidence, timing and statement identity while excluding SQL, parameters, OAuth tokens, raw bodies and untrusted fields.
6. **Authentication refresh is request-scoped and operation-aware:** refresh before network dispatch; reconcile uncertain refresh from the credential file; allow only one changed-credential read retry. Never replay a mutation or loop repeated authentication failures.

These are reusable contracts observed in source tests. No D05 lineage execution, private event write, live D1 call, credential refresh, PC operation or public publication was performed or newly verified in this batch.

## Accounting and resume

- Previous cumulative count: **999 / 3,485 = 28.67%**, Controller 292 / Product 707.
- New full-source reviews: **8 Product paths**; repeated Blob SHA matches 8/8. Partial reads 0; unresolved paths 0.
- Exact-path matches against #6869's 223 returned comments: **0**.
- B75 Product baseline and B76–B164 consolidated index exact-path matches: **0**.
- New cumulative completed count: **1,007 / 3,485 = 28.90%**.
- New totals: Controller **292** / Product **715**; remaining **2,478**.
- Denominator remains the inherited historical survey population, not a live repository file count.
- Batch221 is static evidence only. No tests/scripts, DB/provider/API, PC, production source, publication, installation, workflow or schedule/configuration changes.
- Next: **Batch222**. Preserve B75–221 source/ledger pins and exclude every previously indexed or mentioned path.
