# #6869 Shared skill survey — Batch217

## Scope and fixed evidence

- Control repository: `ansqhd5774-Choi/zgmini-pc-control`.
- Control branch: `codex/shared-skill-library-20261212`.
- Product source repository: `ansqhd5774-Choi/zgmini`.
- Fixed Product source commit: `584c3aec41edb91ca0b3a51c467fcddc9efa9022`.
- Previous completed batch: Batch216. Ledger blob `8dd04ead7a49d7beb6699b7df1d281fab24478b6`; cumulative 967/3,485 (27.75%), Controller 292 / Product 675.
- This batch reviews eight Product test-contract files. The file sizes and Blob SHAs below are from the fixed Product commit. Each complete file was read twice and both Blob SHA values matched.
- Static source/test-contract review only. No tests or scripts were executed; no database/provider/API requests, PC access, production source changes, publication, installation, workflow or schedule/configuration changes were made.
- The denominator remains the inherited 3,485 historical survey units, not a live repository file count.

## Index and duplicate reconciliation

- Control branch tip before this batch: `2209048428ccd9236c92ceb730997cf9c8120079` (Batch216).
- Product tree at the fixed commit: recursive listing complete, `truncated=false`, 2,895 blob entries.
- Re-fetched B75 Product baseline and B76–B164 consolidated index from the control branch. Baseline Product path count: 124. Consolidated index blob: `88bf0d514330f701bf518785629468a825225d48`; checkpoint blob: `2f3302d0303237eea28570b38c8d8693787b2f4a`.
- Re-fetched all 219 comments on #6869 and compared each selected exact path against the full returned comment text. Exact-path matches: 0.
- Every selected path exists in the fixed Product tree and is absent from the B75 Product baseline and B76–B164 consolidated index.
- An early candidate, `tests/functional-provider-runtime.test.mjs`, was rejected because it exists in the B75 baseline. `tests/functional-provider-stored-proofs.test.mjs` was also rejected for the same reason. Neither was counted.
- No selected path is counted from prior batches or prior issue references.

## Full-source review register

| # | Product path | Blob SHA | Bytes | Static behavior / reusable contract | Boundary / reuse note |
|---|---|---|---:|---|---|
| 1 | `tests/fomc-month-collection-plan.test.mjs` | `2c7dab998588fd13b82869686c5effb034dfd43d` | 4,799 | Plans missing historical FOMC months from injected event data; deduplicates month keys; excludes collected, timed, malformed, future, unrelated-source and unrelated-ID events by default; applies an explicit bounded month limit and permits future months only with an explicit flag. | Inject current date and collection state; validate calendar dates and option types; do not infer missing history or depend on system clock. The planner does not perform collection or network access. |
| 2 | `tests/market-calendar-usda-nass-main-integration.test.mjs` | `f79f4adc2422c7984a1794deabb7ba3ee26da022` | 8,693 | Exercises NASS registration in the existing release-calendar collection loop, official date parsing, separate ICS UTC-clock matching, persisted source/event provenance, duplicate prevention and cache reuse. Failure cases retain previously published official events and distinguish date-source failure from clock/timing failure. | Synthetic fixtures only. Official release dates and UTC clocks remain separate evidence; failure of one feed must not erase the valid part of the prior snapshot or relabel stale timing as current. |
| 3 | `tests/collection-publication-policy.test.mjs` | `7242b5659310dced98cc2561f250824bd9beb8ce` | 6,416 | Separates collection health from publication eligibility: provider failure or quota exhaustion can permit publication only from independently validated stored inputs. Publication remains opt-in; degraded domains must be complete and valid. Exact lane, cycle ID, timestamps and child receipt are required; unknown, active, wrong-scope or inconsistent outcomes do not authorize publication. | A failed/unknown collection is not success. Do not replay an uncertain publication; do not turn partial/missing domains into a complete score or issue another provider request merely to publish stored results. |
| 4 | `tests/collection-failure-diagnostic.test.mjs` | `ff047a1cca71b77f1f3bcc9b84af439ba9a7546e` | 2,287 | Sanitizes collection errors into safe name/code and repository-relative module/line/column; excludes raw message, secret-bearing URL, local absolute path and untrusted external stack path. Collection events retain only validated cycle identity. | Diagnostic evidence must be useful without leaking credentials, URLs or machine-specific filesystem paths. Invalid identifiers are dropped rather than copied into logs. |
| 5 | `tests/company-directory-publication-store.test.mjs` | `4e7d7e5df52e655992279317fadfce3df02809e6` | 4,051 | Durable local publication ledger survives adapter recreation; optimistic concurrency rejects stale modifications and wrong scope; unsafe hard-linked ledger files are rejected. Pending save must precede remote write; uncertain outcomes remain SUBMITTING until exact committed data is read back and reconciled. | No approved publication scope means no filesystem or remote side effect. Do not retry an outcome-unknown remote write; reconcile exact data first. |
| 6 | `tests/company-public-directory.test.mjs` | `b5a56ce3c7a50a4684d845002b921b595806f164` | 3,242 | Public directory is projected only from explicitly approved identities and matching stored submission readbacks; raw candidates, duplicates, mismatched/future data and malformed entries are excluded. Public output is a narrow ticker/CIK/exchange projection with no score or provider call. | Candidate discovery is not publication approval. Public reader is read-only; no synthetic rows or inferred score fields. |
| 7 | `tests/company-registered-work.test.mjs` | `e1c5d7c049a63dbba007b1db718731769144dedb` | 1,780 | Separates candidate registry from approved collection and publication scopes; deduplicates approved securities and issuer counts; mismatched issuer, missing candidate and ambiguous identity cannot be dispatched. | Registration or source evidence alone grants no execution authority. Collection and publication approvals are independent and provider calls remain zero in the selector. |
| 8 | `tests/growth-r2-reference-history-2237.test.mjs` | `1fd59efc793cbb24fde409f5a4699c54f3516b4d` | 4,743 | Selects point-in-time reference rows with deterministic timestamp precision, validates observation and availability dates, excludes future rows/revisions, and separates actual daily score history from reference/backcast. Reference eligibility requires a strict 24-feature identity and look-ahead safety checks. | Current score, actual history and reference vintage use separate clocks and identities. A backcast cannot be presented as observed actuals; missing gates fail closed. |

## Cross-file conclusions and reuse boundaries

1. **Date-driven collectors need explicit planning inputs.** FOMC monthly backfill planning is a pure, bounded selection step and should remain separate from collection execution.
2. **Release dates and release clocks are independent source facts.** Preserve provenance for each, and retain last-known-good event/timing data on partial source failure.
3. **Collection success and publication permission are different state machines.** Publication can use only explicitly validated stored data and an exact current cycle receipt; unknown outcomes cannot be converted to success or replayed blindly.
4. **Failure telemetry should preserve diagnosis while removing secrets.** Use repository-relative source coordinates and validated identifiers, never raw stack/message content or local paths.
5. **Publication writes require durable intent and readback reconciliation.** Pending state precedes remote mutation; exact readback resolves uncertainty; CAS and file-safety checks prevent stale or unsafe replacement.
6. **Candidate discovery, collection approval and publication approval are separate authorities.** Public projections must whitelist fields and be derived from approved, matching stored evidence only.
7. **Reference history must not masquerade as observed history.** Preserve point-in-time availability, feature completeness, date validity and independent actual-history provenance.

These are reusable contracts observed in test files, not a claim that any corresponding production operation was executed or independently live-verified.

## Accounting and resume

- Previous cumulative count: **967 / 3,485 = 27.75%**, Controller 292 / Product 675.
- New full-source reviews: **8 Product paths**; each selected source file had two matching Blob SHA reads. Partial reads: 0. Unresolved selected paths: 0.
- Exact-path matches against #6869's 219 returned comments: **0**.
- B75 Product baseline and B76–B164 consolidated index exact-path matches: **0**.
- New cumulative completed count: **975 / 3,485 = 27.98%**.
- New totals: Controller **292** / Product **683**; remaining **2,510**.
- Denominator remains the inherited historical survey population, not a live repository file count.
- Batch217 is static evidence only. No tests/source scripts, database/provider/API, PC, production source, publication, installation, workflow or schedule/configuration changes.
- Next: **Batch218**. Preserve B75–217 source/ledger pins and exclude every previously indexed or mentioned path.
