# #6869 Shared skill survey — Batch218

## Scope and fixed evidence

- Control repository: `ansqhd5774-Choi/zgmini-pc-control`.
- Control branch: `codex/shared-skill-library-20261212`.
- Previous branch tip / Batch217 commit: `356b9892be05a8fe7a6ddddaa80e8d995301b627`.
- Previous Batch217 ledger blob: `f1eb1ea6979b28f49b6e5fc99baa62acfa24b24d`.
- Product source repository: `ansqhd5774-Choi/zgmini`.
- Fixed Product source commit: `584c3aec41edb91ca0b3a51c467fcddc9efa9022`.
- Previous cumulative count: 975 / 3,485 (27.98%), Controller 292 / Product 683.
- Eight Product test-contract files were reviewed. Each full file was fetched twice from the fixed Product commit; both Blob SHA reads matched for all eight paths.
- Static source/test-contract analysis only. No tests or scripts were executed; no DB/provider/API calls, PC access, production source changes, publication, installation, workflow or schedule/configuration changes.
- The denominator remains the inherited 3,485 historical survey units, not a live repository file count.

## Index and duplicate reconciliation

- Re-fetched Batch217 ledger: `docs/operations/shared-skill-new-paths-batch217-6869.md`, blob `f1eb1ea6979b28f49b6e5fc99baa62acfa24b24d`.
- Re-fetched B75 Product baseline and B76–B164 consolidated index from the control branch. Baseline Product count: 124 paths. Consolidated index blob: `88bf0d514330f701bf518785629468a825225d48`; checkpoint blob: `2f3302d0303237eea28570b38c8d8693787b2f4a`.
- Re-fetched all 220 comments on #6869 and compared each selected exact path against the returned issue-comment content. Exact-path matches: 0.
- Product source tree at the fixed commit was retrieved recursively and returned `truncated=false`; all eight selected paths exist in that tree.
- Every selected path is absent from the B75 Product baseline, B76–B164 consolidated index and all 220 returned #6869 comment bodies. Exact-path duplicates: 0.
- Product source SHA readback results: 8/8 second reads matched first reads and the pinned tree SHA. Partial or failed selected reads: 0.
- The source commit and denominator are inherited fixed survey pins; current live Product repository state is not claimed.

## Full-source review register

| # | Product path | Blob SHA | Bytes | Static behavior / reusable contract | Boundary / reuse note |
|---|---|---|---:|---|---|
| 1 | `tests/collection-checks.test.mjs` | `b253572001479b6d74089c7ad90594c53a71b993` | 1,663 | Records collection checks only from validated outcomes. WAITING_PUBLICATION after successful validation is success; cache/quota skips and later empty COMPLETE receipts do not renew the timestamp. HTTP 200 with failed validation remains failure; cached feeds are not new checks. | A transport status alone is insufficient for a successful check. Do not advance freshness on cache/quota no-op or validation failure. |
| 2 | `tests/collection-health.test.mjs` | `cc3b63d84f734921d6b7a7685bfcd01c7d2d13ae` | 7,397 | Builds owner and public health projections with distinct scopes; keeps a fixed 28-job owner accounting set while excluding a development-only primary from public counts. Recent validated checks, last-success retention, latest failures, missing/future/expired storage and a single stored GET are explicitly exercised. | Storage age and check age are separate. Success can remain within the eight-day window while a recent failure is independently visible; missing storage and expiry fail closed rather than publishing an all-clear. |
| 3 | `tests/collection-recovery-policy.test.mjs` | `87ebc0382f6c8edbe6f6a8e9cc1d1046213f479c` | 8,276 | Separates bounded source-recovery state from user-facing communication alerts. Confirmed retryable source failures can queue bounded recovery, while publication, quota, parse/database and nonretryable failures do not create generic popups. Recovery is cleared by actual success, escalated after bounded attempts/age, and scheduled ahead of ordinary feed rotation without bypassing rate priority. | Preserve distinct operational-recovery and communication-warning channels. Do not label a transient failure successful, issue generic alerts for non-transport failures, or allow stale recovery state to revive after expiry. |
| 4 | `tests/collection-recovery.test.mjs` | `740dfd30b5eb25735bbb413c6a7ca1a1d2ba368f` | 2,675 | A retired Alpaca collector returns EXCLUDED_BY_USER with zero requests and preserves original history/checkpoint/configuration. Core PCE credential rejection retains good data and emits only sanitized authentication diagnostics. | A retired provider path must be a hard no-call boundary. Credential errors must not expose response secrets or overwrite prior valid data. |
| 5 | `tests/collection-resource-assessment-1980.test.mjs` | `3c331ae4460a93e6cb6861ccda05a9a3ff474587` | 6,536 | Pure FED/SEC resource assessments distinguish OPTIONAL_UNAVAILABLE from UNVERIFIED. FED month coverage and attempt frames must reconcile exactly. SEC assessment validates same-run receipts, 500 issuer identities, metric coverage thresholds, CIK uniqueness, filing provenance, fact timestamps and required-vs-optional endpoint failures. A safe allowlist rejects malformed accounting and strips extra fields. | Optional 404s do not by themselves invalidate a valid core result, but required failures, stale or mismatched facts, missing provenance and coverage below threshold must fail closed. The assessment function must not mutate inputs. |
| 6 | `tests/collection-resource-assessment-integration-1980.test.mjs` | `7e4c9b6c0d28805c425304c52f5279776eb6125a` | 7,381 | Integrates resource diagnostics into actual FED release-calendar and SEC earnings collector test fixtures. Assessment callbacks are proven observational: throwing from the callback leaves requests, stored output and collector return unchanged. Required SEC failure remains UNVERIFIED; diagnostic persistence allowlists fields; NY Fed monthly failures are recorded without added requests or public fields. | Diagnostics must be side-channel only: no extra provider calls, no mutation of collection result/status and no public disclosure of internal resource assessments. |
| 7 | `tests/communication-only-alert.test.mjs` | `bbf55c8a8ee9003fa5e04dee4def1a5bcbf1eb47` | 6,646 | Communication classification accepts only complete, explicit endpoint HTTP evidence; ambiguous, quota-guarded or mismatched request counts remain UNKNOWN. Only a same-endpoint verified recovery clears the alert. Network/DNS/timeout evidence is distinguished from local errors, and logging remains within quota/owner-retirement admission with one final append. | Collection/score/publication failure cannot be misclassified as transport failure. A successful unrelated endpoint or cache hit cannot clear a live endpoint alert; raw URLs and query secrets are not logged. |
| 8 | `tests/communication-state-web-projection.test.mjs` | `ef20f6bdc895055f33b1dff70f16c49c815538ab` | 10,691 | Projects owner-observed endpoint state into a fixed 14-group API health denominator and a separately scoped HTTP summary. Exact endpoint identity, same-endpoint recovery, historical evidence reconciliation, freshness, malformed-state detection and count arithmetic are checked. Public output is stored-read-only, aggregate-only, and excludes host/diagnostic details; missing or mismatched observations remain UNKNOWN. | Calendar parsing, inferred cadence, unrelated hosts and transport fallback cannot fabricate health. Public projection must not leak endpoint names or internal diagnostics, or convert an unobserved roster into healthy. |

## Cross-file conclusions and reuse boundaries

1. **Collection check freshness must follow validated work, not transport or scheduler activity.** Successful validation may be recorded while publication is pending; cache hits, quota skips, empty completions and HTTP-200-but-invalid responses must not renew check timestamps.
2. **Health is a projection of separate clocks and scopes.** Preserve last validated success, latest failure, storage observation time and publication time independently. Owner accounting and public operating counts can intentionally differ, but neither may hide failures.
3. **Operational recovery and communication alerts are separate state machines.** Bounded retries apply only to eligible transient source failures. Publication, quota, parsing and database failures should not become generic transport popups.
4. **Retired provider paths must remain no-call boundaries.** Preserve existing checkpoint/history and configuration; credential diagnostics must retain the failure category without raw response text or secrets.
5. **Resource assessment is an evidence layer, not a collector side effect.** Optional endpoint failures can be tolerated only when the required evidence and coverage remain independently valid. Assessment callbacks must not change provider request count, stored result or collection outcome.
6. **Transport alerts require exact endpoint evidence and same-endpoint recovery.** Inferred cadence, unrelated successful paths, cache hits and generic task failures cannot establish transport success.
7. **Public health output is a narrow, stored aggregate projection.** It must preserve a fixed denominator and expose no endpoint roster, URL, raw diagnostic or internal per-host state. Unknown or missing evidence must remain unknown.

These are reusable contracts observed in test source, not a claim that collectors, provider endpoints, PC installation or public production state were executed or independently verified during this batch.

## Accounting and resume

- Previous cumulative count: **975 / 3,485 = 27.98%**, Controller 292 / Product 683.
- New full-source reviews: **8 Product paths**, each with two matching Blob SHA reads; partial reads 0; unresolved selected paths 0.
- Exact-path matches against #6869's 220 returned comments: **0**.
- B75 Product baseline and B76–B164 consolidated index exact-path matches: **0**.
- New cumulative completed count: **983 / 3,485 = 28.22%**.
- New totals: Controller **292** / Product **691**; remaining **2,502**.
- Denominator remains the inherited historical survey population, not a live repository file count.
- Batch218 is static evidence only. No tests/source scripts, DB/provider/API, PC, production source, publication, installation, workflow or schedule/configuration changes.
- Next: **Batch219**. Preserve B75–218 source/ledger pins and exclude every previously indexed or mentioned path.
