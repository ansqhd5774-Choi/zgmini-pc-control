# #6869 Shared skill survey — Batch238

## Scope and fixed evidence

- Control repository: `ansqhd5774-Choi/zgmini-pc-control`.
- Control branch: `codex/shared-skill-library-20261212`.
- Previous branch HEAD / Batch237 commit: `354fece93237d1594a2ac507c29d55bbe8a0ae66`.
- Previous Batch237 ledger blob: `d4d0ca1dcd70f8f997140820a9e5f18dba0e390f`.
- Product source repository: `ansqhd5774-Choi/zgmini`.
- Fixed Product source commit: `584c3aec41edb91ca0b3a51c467fcddc9efa9022`.
- Product recursive tree: 3,057 entries; `truncated=false`.
- Previous cumulative count: 1,135 / 3,485 = 32.57%, Controller 292 / Product 843.
- Eight full Product test-contract files were reviewed. Each was fetched twice from the fixed Product commit; repeated Blob SHA values matched 8/8 and each matched the pinned recursive tree Blob SHA.
- Static source/test-contract review only. No tests/scripts, provider calls, raw collection, PC access, Windows task/scheduler operations, D1/database/API operations, publication, installation, production edits, workflow or schedule/configuration changes were performed.
- Denominator remains the inherited historical survey population of 3,485, not a live repository file count.

## Index and duplicate reconciliation

- Re-fetched Batch237 ledger and confirmed Blob SHA `d4d0ca1dcd70f8f997140820a9e5f18dba0e390f`.
- Confirmed dedicated control branch HEAD `354fece93237d1594a2ac507c29d55bbe8a0ae66`.
- Re-fetched B75 Product baseline and B76–B164 consolidated index. Product baseline: 124 paths; consolidated index: 183 verified asset versions, 0 UNKNOWN, 218 unique verified Product paths including baseline. Consolidated index Blob SHA: `88bf0d514330f701bf518785629468a825225d48`.
- Re-fetched all 240 #6869 issue comments. All eight final paths have zero exact-path matches in comment bodies.
- Re-fetched Batch217–237 delta ledgers (21 files). All eight final paths have zero exact-path mentions.
- All eight paths exist in the pinned Product tree and are absent from B75 Product baseline, B76–B164 consolidated Product entries, #6869 comments and Batch217–237 delta ledgers. Exact-path duplicates: 0.
- Two-fetch source Blob SHA verification: 8/8; tree SHA verification: 8/8; partial/failed reads: 0.
- Initial candidates `tests/theme-etf-provisional-r158.test.mjs`, `tests/theme-etf-rolling-r178.test.mjs`, and `tests/theme-gmh-seven-manual-backfill.test.mjs` were excluded after Batch230 identified prior mentions. They are not counted in Batch238.

## Full-source review register

| # | Product path | Blob SHA | Bytes | Static behavior / reusable contract | Boundary / reuse note |
|---|---|---|---:|---|---|
| 1 | `tests/theme-etf-628-warmup-r186.test.mjs` | `456c9f2f7600a9ac6689d92135a0ab0caaf322e8` | 1,245 | Checks R186 trailing-three score invariance between 628- and 701-session input windows; derives 628 observations as 125-session longest lookback + 251 prior rank observations + 252-item rank window. Explicitly notes scorer only materializes trailing three, not all 252 output points. | Reusable warm-up/window arithmetic and tail-stability check. Do not misread the 628-session input requirement as proof that this scorer emits a complete 252-point history. |
| 2 | `tests/theme-etf-only-candidate.test.mjs` | `7a4b96efc4089b7854ed13d3d3df1ef8dc19b9cd` | 1,908 | Converts seven R145 252-point research histories into a private candidate, strips prior/raw score metadata, preserves 40:20:40 indicator and 50:50 pair assumptions, and verifies publication remains unauthorized and public validator rejects it. Rejects missing 252 history, ETF-pair drift and missing source provenance. | Reusable research-to-private-candidate conversion with field minimization. A candidate is not public eligible; source timestamps and exact ETF identity are mandatory. |
| 3 | `tests/theme-etf-only-public.test.mjs` | `22fa0e40b497f561a92fde5febe68baa7c575237` | 4,625 | Public reader requires explicit publication authorization, upstream commercial rights, derived-license verification, exact ETF pairs and 40:20:40 weights, 252 ordered non-null observations and latest-score parity. Unapproved/stale/missing/read-failed rows return 503; authorized stored content exposes derived date/score only; route does not collect, score or write. | Reusable strict publication/read contract and raw-data minimization. A private score must never become public merely because a 252-point history exists. |
| 4 | `tests/theme-etf-only-r150-cycle.test.mjs` | `52ccc33ce5d0cf2e482301ad82820156f4802c49` | 1,095 | Guards the existing PC core runner from injecting the R150 ETF stage; the stage remains standalone opt-in, defaults DISABLED unless the explicit private-stage flag is set, verifies approved PC home, and has no provider fetch or DB access. | Reusable isolation of experimental/private stage from production core cycle. Explicit opt-in does not imply task scheduling, automatic invocation or publication. |
| 5 | `tests/theme-etf-only-r150-local-stage.test.mjs` | `1958c6ce96cde4b4781de9ef75e440107ceac7bd` | 3,288 | Stages precisely seven × 252 derived date/score histories without raw prices or license escalation. Rejects weight drift, missing dates and unexpected public payload; default check-only mode creates no files/directories; writes to arbitrary or C-drive fixture roots are denied. | Reusable local stage guard, minimal derived payload and approved-root containment. A local file-modified timestamp is explicitly not a provider price timestamp. |
| 6 | `tests/theme-seven-gmh-history-r1.test.mjs` | `0e9f4526bfcaca2f934f330944f7c3f58a61a92e` | 6,270 | Defines a 14-symbol 628-session GMH bridge that resumes bounded groups of four GET requests, then computes seven × 252 offline. Preserves provider-declared gaps as null; rejects ticker identity/order mismatch before manifest commit; failure/429 checkpoint prevents automatic retry and preview fallback; private save is deterministic/idempotent with SHA validation and zero public/D1 writes. | Reusable resumable data bridge with exact ticker/session provenance, gap preservation and stop-on-failure semantics. Tests use an injected fetch fixture; no actual provider request occurred here. |
| 7 | `tests/theme-seven-gmh-private-seed-r1.test.mjs` | `c106f599945e038e1a6181d358bdc32641b81364` | 5,540 | Reconciles private GMH 7×252 history against an older public seed by exact ETF identity and overlapping scores, strips raw fields, and keeps publication/rights flags false. One mismatched overlap, source contamination, invalid hash, session count, price mode, null score, bad date/order or stale source timestamp blocks seed preparation. | Reusable migration/seed reconciliation without rights inheritance. Historical public approval does not transfer to a new source; never backfill or alter an unmatched historical score. |
| 8 | `tests/theme-seven-gmh-r178-approved-writer-entry.test.mjs` | `5d97299742889c42af37db4147f38b04d3bd8fde` | 5,434 | Approved Writer reads only exact seed/R178/R32 keys; single R178 update uses stored_at compare-and-swap and exact body readback. Unknown effect, CAS collision, transport outcome uncertainty or readback mismatch never retries. R32/seed writes, stale preimage and clock regression are denied; without external approval record/verifier, it stops before source files or D1 access. | Reusable least-privilege single-key CAS and durable readback contract. Unknown write outcome requires reconciliation; never issue a second write automatically. This test does not authorize any write during this survey. |

## Cross-file conclusions and reuse boundaries

1. **Warm-up size and output size are separate contracts.** The 628-input arithmetic supports the rolling lookback/rank window, but the tested R158 scorer returns only a trailing subset; never claim complete 252-day output without a separate test.
2. **Research must pass through a private-candidate boundary.** Exact pairs, full dates, indicator weights and source provenance are validated; raw/prior fields are removed and publication remains false.
3. **Public exposure requires independent rights and approval evidence.** A 252-point score is not enough; the read API returns only allowlisted derived fields and turns stale/unapproved/read-failed state into unavailable, not an empty fabricated response.
4. **Experimental cycle stages must not leak into the production core loop.** An isolated script with explicit opt-in is preferable to implicit scheduler/task injection; the opt-in is not authorization to execute or publish.
5. **Local staging must be non-destructive by default.** Check-only performs no file creation; write mode requires an approved root, exact shape and no license escalation.
6. **Raw collection must be resumable but fail-closed.** Persist checkpoint state, reuse committed pages, preserve provider gap bars as null, and require explicit review after wrong ticker, malformed response or HTTP failure rather than automatic replay.
7. **A new private seed cannot inherit old public rights.** Reconcile the entire overlap by date, score and ETF identity; one mismatch blocks conversion, and no score interpolation/backfill is permitted.
8. **D1 publication is a narrow CAS transaction, not a retryable convenience call.** Use exact feed key, stored_at preimage, monotonic clock, one write, and exact readback. Any unknown effect/readback mismatch halts for reconciliation.

These are contracts found in Product tests. They do not prove current live provider data, current rights, actual D1 state, PC scheduler configuration, current publication approval or deployed public output.

## Accounting and resume

- Previous cumulative count: **1,135 / 3,485 = 32.57%**, Controller 292 / Product 843.
- New full-source reviews: **8 Product paths**; repeated Blob SHA matches 8/8 and pinned tree SHA matches 8/8. Partial reads 0; unresolved paths 0.
- Exact-path overlap with B75 Product baseline: **0**.
- Exact-path overlap with B76–B164 consolidated Product entries: **0**.
- Exact-path matches against #6869's 240 returned comments: **0**.
- Exact-path overlap with Batch217–237 delta ledgers: **0**.
- New cumulative completed count: **1,143 / 3,485 = 32.80%**.
- New totals: Controller **292** / Product **851**; remaining **2,342**.
- Denominator remains the inherited historical survey population, not a live repository file count.
- Batch238 is static evidence only. No tests/scripts, provider requests/collection, PC access, Windows task/scheduler operations, D1/database/API operations, publication, installation, production edits, workflow or schedule/configuration changes.
- Next: **Batch239**. Preserve B75–238 source/ledger pins and exclude every previously indexed or mentioned path.
