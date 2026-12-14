# #6869 Shared skill survey — Batch253

## Scope and fixed evidence

- Control repository: `ansqhd5774-Choi/zgmini-pc-control`.
- Control branch: `codex/shared-skill-library-20261212`.
- Previous branch HEAD / Batch252 commit: `ba6090de215aeb45e144cd471cf9d64ef717bad6`.
- Previous Batch252 ledger blob: `619247df4ba334c4c8f535db9564c2138cbc273b`.
- Product source repository: `ansqhd5774-Choi/zgmini`.
- Fixed Product source commit: `584c3aec41edb91ca0b3a51c467fcddc9efa9022`.
- Product recursive tree: 3,057 entries; `truncated=false`.
- Previous cumulative count: 1,255 / 3,485 = 36.01%, Controller 292 / Product 963.
- Eight complete Product test-contract files were inspected. Each was fetched twice at the fixed Product source commit; repeated Blob SHA values matched 8/8 and matched the pinned tree SHA 8/8.
- Static source/test-contract review only. No tests/scripts, PC access, provider requests, database/D1/API operations, production edits, publication, installation, workflow or schedule/configuration changes.
- Denominator remains the inherited historical survey population of 3,485, not a live repository file count.

## Index and duplicate reconciliation

- Re-fetched Batch252 ledger; exact Blob SHA: `619247df4ba334c4c8f535db9564c2138cbc273b`.
- Confirmed dedicated control branch HEAD: `ba6090de215aeb45e144cd471cf9d64ef717bad6`.
- Re-fetched B75 Product baseline (124 paths) and B76–B164 consolidated index, Blob SHA `88bf0d514330f701bf518785629468a825225d48`.
- Re-fetched all 255 #6869 issue comments and Batch248–252 delta ledgers. All eight selected exact paths have zero matches in comments and inspected delta ledgers.
- The eight selected paths are absent from B75 Product baseline and B76–B164 consolidated index.
- Product recursive tree at the fixed source commit is complete (`truncated=false)); all eight selected paths exist in the pinned tree.
- Exact-path duplicates against B75 baseline, B76–B164 consolidated index, issue comments and Batch248–252 delta ledgers: 0.
- Two-fetch source Blob SHA verification: 8/8; pinned tree SHA verification: 8/8; partial/failed selected reads: 0.

## Full-source review register

| # | Product path | Blob SHA | Bytes | Static behavior / reusable contract | Boundary / reuse note |
|---|---|---|---:|---|---|
| 1 | `tests/company-filing-candidate.test.mjs` | `e962f45827a5be0fc06436bf52ac115dc61a8bac` | 7,178 | Builds shared SEC Company Facts filing candidates for resolved issuer identity (ticker/CIK/exchange) and explicit as-of date/fiscal year-end. Handles calendar, non-calendar and 52/53-week fiscal calendars; uses filed/accession provenance; excludes future filings and conflicting same-period facts; preserves unavailable fields as null and sets publicationAllowed=false. | Reusable issuer-bound SEC fact projection with fiscal-calendar support. Ticker alone is insufficient; do not infer calendar fiscal year, use post-as-of facts, arbitrarily choose conflicting facts or treat a research candidate as publishable. |
| 2 | `tests/company-public-directory.test.mjs` | `b5a56ce3c7a50a4684d845002b921b595806f164` | 3,234 | Projects public directory entries only from an explicit approved identity list plus exact issuer-keyed stored submission readbacks. Raw candidates alone produce no entries; duplicate, mismatched, future, malformed and ambiguous rows are excluded. Public schema rejects duplicate entries and extra score fields; reader uses one exact snapshot-key SELECT and freshness check. | Reusable narrow public allowlist projection. Stored submissions do not imply directory approval; missing optional readback preserves the pilot directory; do not expose scores or unapproved issuer data. |
| 3 | `tests/company-registered-work.test.mjs` | `e1c5d7c049a63dbba007b1db718731769144dedb` | 1,780 | Treats stored registry entries as discovery candidates only. No collection or publication is selected by default. Separate approvedCollection and approvedPublication inputs deduplicate securities and preserve independent issuer counts; missing candidates, ambiguous ticker/CIK identities and invalid registry contracts cannot dispatch. Selector performs zero provider calls. | Reusable separation of discovery, collection approval and publication approval. Registry membership, source SHA or CURRENT_READBACK_ONLY evidence must never be interpreted as execution authority. |
| 4 | `tests/breadth-v9-one-year-history.test.mjs` | `390047cf627c4c69ff85f749647bfe253968e311` | 2,982 | Scans up to 312 US sessions to identify 253 possible historical dates without changing the 120-session base formula window. Missing stored PIT universe makes all candidate dates NOT_READY; no public projection/publication is accepted. Retired provider contract rejects truncated 61-point history and fabricated older scores. | Reusable separation of historical candidate dates from eligible scored observations. Calendar dates are not scores; missing PIT universe/history remains NOT_READY. The scan must not alter formula windows or revive retired publication paths. |
| 5 | `tests/cnn-current-session-history-r4.test.mjs` | `c63183826f549673a332db03b4090767bd5a5395` | 8,175 | Filters 1D history by the current New York observation day across UTC midnight. Rejects prior-week observations/checks, invalid dates/scores and check timestamps preceding claimed source observations. Preserves real observedAt/checkedAt distinctions, genuine zero and actual sidecar points; authentic source data wins same-time ties; no interpolation or synthetic line from one point. | Reusable New York session clock and actual-point chart contract. A new UTC day does not automatically mean a new NY session. A check cannot extend prior-session source data; keep original instants and never fabricate observations. |
| 6 | `tests/collection-resource-assessment-integration-1980.test.mjs` | `7e4c9b6c0d28805c425304c52f5279776eb6125a` | 7,381 | Adds optional resource assessment to FED calendar, SEC earnings and NY Fed collection while preserving baseline result, stored output and request counts—even when the assessment callback throws. Distinguishes optional 404s from required-source failures; required failures remain UNVERIFIED. Local collection-event diagnostics are allowlisted, private fields removed, and NY Fed month/code failures are stored separately from public feed fields. | Reusable observational diagnostics and public/private projection boundary. Assessment must not create extra requests or change collector outcome. Do not label required-source failure as optional-unavailable or expose internal diagnostics/secrets publicly. |
| 7 | `tests/d1-publication-transport-recovery.test.mjs` | `24c0bda764755eaff45dc564fddefc3b13c63506` | 5,144 | Retries SELECT network/body/503 failure exactly once with a bounded wait; does not retry 403, semantic batch failure or long Retry-After. Mutations with lost acknowledgement return D1_OUTCOME_UNKNOWN and are not replayed. Lease claim/release ambiguity is reconciled by exact lease ID, owner and expiry readback. Safe failure evidence survives later reports without raw URL/token/credentials. | Reusable different recovery semantics for reads and writes. Only transient reads receive bounded retry; unknown mutations require authoritative readback. Lease reconciliation must verify ownership; never blindly replay a write or expose credentials. |
| 8 | `tests/earnings-r5-g4-pit-ledger-r1.test.mjs` | `2078eebf5c2eefed844a27ec3f3355aaf2f3b8b3` | 5,926 | Defines append-only E1-R5 G4 PIT research ledger across S1/S2/S6/Growth/S12B, with no network calls, DB writes, retroactive backfill, production activation or formula/weight/normalization changes. S1/S2 use fiscal-common-anchor SEC pairs and filing-time provenance; missing components remain null/PARTIAL. Same-day identical checkpoints NOOP; older snapshots are rejected. | Reusable local research evidence ledger with monotonic append. No missing-factor filling/reweighting or retroactive insertion. Ledger completion is not production activation or score publication. |

## Cross-file conclusions and reuse boundaries

1. **SEC fact selection binds issuer, filing time and fiscal calendar.** Resolved ticker/CIK/exchange, filing accession and fiscal year-end must agree; future/conflicting facts remain excluded.
2. **Public directory entries are approved projections, not registry discoveries.** Candidate inventory, collection approval and publication approval are separate scopes. Exact stored-source readbacks are required alongside explicit publication approval.
3. **Historical breadth requires historical universe membership.** A 312-session calendar scan creates possible dates only; no stored PIT universe means NOT_READY, not a license to reuse current constituents or shorter history.
4. **CNN intraday history uses the New York session clock.** UTC rollover is evaluated against NY local date, and checkedAt never replaces source observation time. Preserve exact points and real zero scores.
5. **Optional resource diagnostics must be behaviorally neutral.** Additional assessment cannot change collection status, storage or provider request count. Public output excludes internal failure detail and secret-bearing metadata.
6. **D1 read/write recovery is intentionally asymmetric.** A transient read may retry once; a write with lost acknowledgement stays unknown until authoritative readback. Unique lease ownership and expiry are required to reconcile claims/releases.
7. **G4 PIT is an isolated append-only research lane.** Its snapshots retain component provenance and missing values, reject retroactive inserts and do not change production methodology, weights or activation.

These are static test-source contracts. No SEC filing was fetched, no company directory was published, no breadth historical score was generated, no CNN data was retrieved, no FED/SEC/NYFed collection ran, no D1 operation was performed, and no G4 snapshot ledger was written in this batch.

## Accounting and resume

- Previous cumulative count: **1,255 / 3,485 = 36.01%**, Controller 292 / Product 963.
- New full-source reviews: **8 Product paths**; repeated Blob SHA matches 8/8 and pinned tree SHA matches 8/8. Partial reads: 0; unresolved selected paths: 0.
- Exact-path matches against B75 Product baseline: **0**.
- Exact-path matches against B76–B164 consolidated index: **0**.
- Exact-path matches against all 255 returned #6869 issue comments: **0**.
- Exact-path matches against Batch248–252 delta ledgers: **0**.
- New cumulative completed count: **1,263 / 3,485 = 36.24%**.
- New totals: Controller **292** / Product **971**; remaining **2,222**.
- Denominator remains the inherited historical survey population, not a live repository file count.
- Batch253 is static evidence only. No tests/scripts, provider requests, PC access, DB/D1/API operations, production edits, publication, installation, workflow or schedule/configuration changes.
- Next: **Batch254**. Preserve B75–253 source/ledger pins and exclude every previously indexed or mentioned path.
