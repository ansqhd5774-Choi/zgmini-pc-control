# #6869 Shared skill survey — Batch191

## Scope and fixed evidence

- Control repository: ansqhd5774-Choi/zgmini-pc-control.
- Control branch: `codex/shared-skill-library-20261212`.
- Product source repository: ansqhd5774-Choi/zgmini.
- Fixed Product source commit: `584c3aec41edb91ca0b3a51c467fcddc9efa9022`.
- Previous completed batch: Batch190. Ledger blob `577cb6cf17409521aa9ff9e7650f5a666654beb1`; cumulative 759/3,485 (21.78%), Controller 292 / Product 467.
- Static source/test review only. No tests, source scripts, provider requests, DB access, public API reads, score calculation, publication, installation, PC operation or schedule/configuration changes. Test assertions below are source contracts, not execution results.

## Index/checkpoint and prior-path reconciliation

- Re-fetched B75 Product baseline index blob `48222b8b519b559721101a99e4bd7ea01f05a78c`, B76–164 consolidated index blob `88bf0d514330f701bf518785629468a825225d48`, and checkpoint blob `2f3302d0303237eea28570b38c8d8693787b2f4a`.
- Checkpoint manifest contains 85 completed records, COMPLETE state and matching `indexBlobSha` equal to the consolidated B76–164 index.
- Canonical index/checkpoint implementation remains PR #7129 (closed/merged=true), stacked on `codex/shared-skill-library-20261212`. #7109 is a closed duplicate draft (merged=false), not the merged PR.
- Fetched and scanned B165–190 delta ledgers in bounded groups. Each final candidate exact path is absent from these ledgers.
- Candidate exclusion:
  - `tests/earnings-r4-c-five-stored-pipeline.test.mjs` is present in B76–164 consolidated index and receives no credit.
  - `tests/w05-stored-sidecar-publication-r1.test.mjs` is already present in the consolidated index and receives no credit.
  - Previous Batch190 test paths and existing survey entries were excluded.
- Final eight paths have no exact-path matches in B75 Product baseline, B76–164 consolidated index or B165–190 delta ledgers.

## Full-source review register

All eight files were fetched from Product commit `584c3aec41edb91ca0b3a51c467fcddc9efa9022`. Each returned Blob SHA was then used to fetch its full blob body again. Tests were inspected statically and were not executed.

| # | Path | Blob SHA | Verified contract / reusable technology | Static boundary / improvement candidate |
|---|---|---|---|---|
| 1 | tests/market-score-api-r1.test.mjs | f219d81b0958623bbca5763877cc0542e3615c1d | Verifies public CM-R1 response returns truthful PARTIAL without renormalizing weights when domains are missing; overall remains null/not computable and reweighted=false. Includes conditional READY only when all explicit producers make every domain ready, and failure response must not fabricate zero. Verifies stored READY earnings components are mapped into the diagnostic's four-factor inputs. | Tests use injected synthetic collectors/orchestrators and explicitly set CURRENT_VINTAGE_ONLY/lookAheadSafe=false. A passing response contract is not PIT proof or live service evidence. Reuse the no-fabricated-zero and no-renormalization assertions, not its fixture dates/data as production truth. |
| 2 | tests/sector-etf-quota.test.mjs | 89524f55313dd754669dc9d475c81af9a35ce6b3 | Asserts the retired sector ETF collector returns EXCLUDED_BY_USER even when a fetch implementation is injected, both quota-protected and unprotected. It must make zero provider calls, retain the prior raw file byte-for-byte and create no additional files. | This is a retired-provider denylist contract. Do not treat the injected fetch argument or quota wrapper as permission to revive Alpaca collection. Keep the zero-call and byte-preservation assertions when maintaining the retirement boundary. |
| 3 | tests/employment-r6-public-display.test.mjs | 2a18e3962f181cf97d5b50cd6f94bad4abe951ea | Validates the 29 approved Employment R6 IDs, provenance, raw/score separation, period windows, summary counts, release metadata and rejection of fabricated/malformed values. Visitor GET reads one verified D1 public row and proves no provider fetch. Publisher tests require valid display, stale-source downgrade protection and exact readback after write. | Publisher fixture injects a fake remote store; it does not authorize a real D1 publication. Maintain strict one-year/recent-quarter windows and reject unverified source dates. A future asOf display can be structurally valid but must be rejected by the serving freshness boundary. |
| 4 | tests/market-operational.test.mjs | 071173e3d4c23f8782cc794a3af919f12ae9540e | Integration-contract coverage of operational job sequencing and persisted inputs: source failure preserves last-good batch and score; empty/partial rates, credit, BIS, macro, supply, fund-flow and consumption sources do not trigger calculation; official rate zero remains valid; input is stored before calculation; public reads do not collect; leases exclude concurrent collectors; stale storage does not invoke providers; safe provider diagnostics omit private raw data; failed multi-step paths release leases. | The suite uses in-memory SQLite and injected collectors/fetches. It exercises the real operational contract, so any helper must preserve job lease, readiness gates, source-specific failure state and atomic last-good preservation. A zero provider call on stored read paths must not be confused with zero calls on collection jobs. |
| 5 | tests/validated-pipeline-recovery.test.mjs | 2a1e1295278e13c4d11360ff2f658b84b27b91de | Tests all seven source batch boundaries reject empty/partial replacement before values or clocks change; repeated failures/expiry preserve public value and timestamp; failed multi-row score commit rolls back day/current/liquidity as one unit; independent validated outputs are not vetoed by another domain's failure; PARTIAL, SKIPPED and UNKNOWN are not promoted to COMPLETE. | This test imports both canonical and candidate store adapters. Reuse the transaction and recovery invariants, but do not infer parity merely from a shared test harness. Status allowlists must remain explicit; unknown values fail closed. |
| 6 | tests/employment-r6-web-route-contract.test.mjs | 773efbdc965395165d69b7a30a20b6f089e701aa | Verifies the R6 web endpoint serves only a complete stored 29-ID display. It accepts a structurally valid fixture, but refuses missing, future-dated and expired stored rows. Formula revision/hash and date-window builders are included in the display contract. | Structural validity does not imply temporal eligibility. Keep route serving tied to stored publication freshness and approved formula metadata; no live provider fallback is implied. |
| 7 | tests/credit-risk-full-parity-r2.test.mjs | 5a2a08c7a40478fc78a97bf096b78aa2415d3847 | UI and projection regression contract for credit risk: preserves nine stored indicator identities/order and five development candidates, responsive ten-column display, actual-history-only charts, human-readable factor explanations, official-vs-expected release calendar distinction, null missing aggregate history, legacy R1 scoring weights and bounded one-time display refresh. | This is partly a static UI contract and imports local files by path. It does not verify live DOM rendering or provider availability. Preserve separation between approved stored factors and development-only candidates, and do not synthesize missing aggregate history or official release dates. |
| 8 | tests/w01-official-consumption-gap-publication.test.mjs | 05f36e2c7d686335eef3c38da80f4626af879fb6 | Validates the exact official October 2025 missing YoY observation case: only specified nulls with matching stored acquisition evidence qualify; unrelated missing/stale/future/other-month/imputed values do not. Keeps numeric score null, preserves partial composite eligibility without renormalization, validates separate official-gap display/history, and binds the extension to the original CAS publication plan. | The test uses explicit staged evidence and synthetic source rows. It must not be used to classify arbitrary missing inputs as official gaps or to manufacture a score. Official-gap display does not remove current-vintage/look-ahead limitations or authorize score reweighting. |

## Cross-file conclusions and reuse boundaries

1. **No fabricated values is a cross-domain invariant.** Market-score tests, Employment R6 display and Consumption official-gap tests all preserve null/partial state rather than substituting zero, renormalizing weights or promoting a status.
2. **Collection, storage, calculation and public serving are separate trust boundaries.** Market Operational and Validated Pipeline tests enforce store-before-calculate, atomic commit/rollback, lease ownership, last-good preservation and no provider calls from public reads. Keep these responsibilities separate in reusable skills.
3. **Retired provider behavior is an explicit negative capability.** Sector ETF quota tests require injected fetch to remain unused and prior raw file bytes unchanged. Quota protection alone is not provider authorization.
4. **Public R6 display needs both structure and temporal eligibility.** Approved 29-ID schema, provenance, formula hash and date window are necessary, but route freshness still independently rejects future or expired publication.
5. **Official calendar gaps require evidence, not interpretation.** The Consumption test only accepts a narrow official-null fingerprint with independent acquisition timestamps and preserves null score. Similar gaps elsewhere must not inherit this policy without their own official-source proof.
6. **No runtime issue was reproduced.** No tests were executed. All observations are static code/test-contract findings.

## Accounting and resume

- Previous cumulative completed count reused: **759 / 3,485 = 21.78%**, Controller 292 / Product 467.
- New full-source reviews: **8** Product paths; exact-path matches in B75 Product baseline, B76–164 consolidated index and B165–190 delta ledgers: 0; partial reviews: 0; unreviewed: 0.
- New cumulative completed count: **767 / 3,485 = 22.01%**.
- New totals: Controller **292** / Product **475**; remaining **2,718**.
- Denominator remains the inherited historical survey population, not a fresh current repository file count.
- Batch191 is static evidence only. No test/source/DB/provider/publication/operating changes.
- Next: **Batch192**. Preserve B75–191 source and ledger pins; exclude all prior-mentioned paths; reuse the existing checkpoint/index and select only new Product source candidates.
