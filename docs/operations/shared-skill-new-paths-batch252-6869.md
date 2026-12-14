# #6869 Shared skill survey — Batch252

## Scope and fixed evidence

- Control repository: `ansqhd5774-Choi/zgmini-pc-control`.
- Control branch: `codex/shared-skill-library-20261212`.
- Previous branch HEAD / Batch251 commit: `4b42ed3472ad9ddb27f79c0861559881a2ec0776`.
- Previous Batch251 ledger blob: `16d40bf47582f465d05341d001e9ad95ae80a181`.
- Product source repository: `ansqhd5774-Choi/zgmini`.
- Fixed Product source commit: `584c3aec41edb91ca0b3a51c467fcddc9efa9022`.
- Product recursive tree: 3,057 entries; `truncated=false`.
- Previous cumulative count: 1,247 / 3,485 = 35.78%, Controller 292 / Product 955.
- Eight complete Product test-contract files were inspected. Each was fetched twice at the fixed Product source commit; repeated Blob SHA values matched 8/8 and matched the pinned recursive tree SHA 8/8.
- Static source/test-contract review only. No scripts/tests, PC access, provider requests, DB/D1/API operations, production edits, publication, installation, workflow or schedule/configuration changes.
- Denominator remains the inherited historical survey population of 3,485, not a live repository file count.

## Index and duplicate reconciliation

- Re-fetched Batch251 ledger; exact Blob SHA: `16d40bf47582f465d05341d001e9ad95ae80a181`.
- Confirmed dedicated control branch HEAD: `4b42ed3472ad9ddb27f79c0861559881a2ec0776`.
- Re-fetched B75 Product baseline (124 paths) and B76–B164 consolidated index, Blob SHA `88bf0d514330f701bf518785629468a825225d48`.
- Re-fetched all 254 #6869 issue comments and Batch247–251 delta ledgers. All eight selected exact paths have zero matches in comments and inspected delta ledgers.
- The eight selected paths are absent from B75 Product baseline and B76–B164 consolidated index.
- Product recursive tree at the fixed source commit is complete (`truncated=false)); all eight selected paths exist in the pinned tree.
- Exact-path duplicates against B75 baseline, B76–B164 consolidated index, issue comments and Batch247–251 delta ledgers: 0.
- Two-fetch source Blob SHA verification: 8/8; pinned tree SHA verification: 8/8; partial/failed selected reads: 0.

## Full-source review register

| # | Product path | Blob SHA | Bytes | Static behavior / reusable contract | Boundary / reuse note |
|---|---|---|---:|---|---|
| 1 | `tests/company-filing-candidate.test.mjs` | `e962f45827a5be0fc06436bf52ac115dc61a8bac` | 7,178 | Builds a shared issuer-specific SEC filing candidate from Company Facts using resolved ticker/CIK/exchange identity, an explicit fiscal year-end and as-of date. Supports calendar, non-calendar and 52/53-week reporting periods; uses filing date/accession lineage; excludes future filings and conflicting same-period facts; preserves unavailable fields as null and keeps publicationAllowed false. | Reusable multi-issuer filing candidate with issuer and fiscal-calendar binding. Ticker-only matching is insufficient; do not infer fiscal year from calendar year, use post-as-of filings, resolve conflicting same-period facts arbitrarily or present a candidate as publishable. |
| 2 | `tests/company-public-directory.test.mjs` | `b5a56ce3c7a50a4684d845002b921b595806f164` | 3,234 | Projects directory entries only from explicit approved identities plus exact issuer-keyed stored-submission readbacks. Raw candidates alone yield no entries; duplicate, mismatched issuer, future, malformed and ambiguous approval/readback rows are excluded. Public schema rejects extra scores/duplicate entries and reader is a stored-only exact-key SELECT with as-of freshness. | Reusable narrow public company directory allowlist. Stored submissions do not imply directory approval; retain the existing pilot directory when the optional public readback is absent and never expose score or unapproved issuer data. |
| 3 | `tests/company-registered-work.test.mjs` | `e1c5d7c049a63dbba007b1db718731769144dedb` | 1,780 | Treats a stored company registry as discovery candidates only. No execution/publication is selected by default. Independent approvedCollection and approvedPublication scopes deduplicate securities while keeping issuer counts separate; invalid registry, missing candidate and ambiguous ticker/CIK keys cannot dispatch. Selector itself performs zero provider calls. | Reusable separation between candidate discovery, collection approval and publication approval. Never interpret registry membership, source SHA or CURRENT_READBACK_ONLY evidence as execution authority. |
| 4 | `tests/breadth-v9-one-year-history.test.mjs` | `390047cf627c4c69ff85f749647bfe253968e311` | 2,982 | Evaluates up to 312 US sessions to form 253 possible historical observation dates while preserving the 120-session base market window. Without stored PIT universe membership, all candidate dates remain NOT_READY; no public projection or publication candidate is accepted. Contract explicitly labels the provider path retired and refuses truncated 61-point histories or fabricated older scores. | Reusable separation of potential historical dates from eligible scored observations. A date in the market calendar is not a score; missing stored universe/history must remain NOT_READY. The 312-session scan does not change the underlying formula window or permit republishing the retired provider lane. |
| 5 | `tests/cnn-current-session-history-r4.test.mjs` | `c63183826f549673a332db03b4090767bd5a5395` | 8,175 | Filters 1D history by the current New York observation day across UTC midnight; rejects prior-week observations/checks, invalid dates/scores and checks earlier than their source observation. Keeps actual observedAt/checkedAt distinctions, valid zero, genuine sidecar points and same-time precedence of authentic source observations; does not interpolate missing samples or turn one point into a line. | Reusable New York session clock and actual-point chart contract. A PC check from a new UTC day cannot extend yesterday's NY session when its CNN source belongs to the prior day. Preserve source instants and zero; never fabricate intraday observations. |
| 6 | `tests/collection-resource-assessment-integration-1980.test.mjs` | `7e4c9b6c0d28805c425304c52f5279776eb6125a` | 7,381 | Injects optional resource assessment into FED calendar, SEC earnings and NY Fed collection. It records raw attempt counts and verified scope while preserving existing collector return, stored output and request counts—even when the optional callback throws. Required-source failure remains UNVERIFIED; optional 404s are separated from required failures. Local collection-event diagnostics are allowlisted and strip private fields; NY Fed failure month/code detail is stored separately from the public feed. | Reusable non-invasive optional diagnostics and public/private projection separation. Assessment must not trigger additional requests or change collector outcomes; do not classify required failures as optional unavailable, expose internal failure details publicly or persist secret-bearing evidence. |
| 7 | `tests/d1-publication-transport-recovery.test.mjs` | `24c0bda764755eaff45dc564fddefc3b13c63506` | 5,144 | Retries SELECT transport/network/body/503 failures exactly once after a bounded wait, but does not retry 403, semantic batch failure or long Retry-After. Mutations with lost acknowledgement return D1_OUTCOME_UNKNOWN and are never replayed. Lease claim/release uncertainty is reconciled by exact lease identity/owner/expiry readback; diagnostic failure evidence survives later reports without raw URL, token or credential. | Reusable read-only retry and write-uncertainty protocol. Retry only bounded transient reads; never replay a mutation with unknown outcome. Resolve lease operations by ownership-bound readback, retain safe failure evidence and never expose credentials. |
| 8 | `tests/earnings-r5-g4-pit-ledger-r1.test.mjs` | `2078eebf5c2eefed844a27ec3f3355aaf2f3b8b3` | 5,926 | Defines append-only E1-R5 G4 PIT research storage for S1/S2/S6/Growth/S12B with no network, DB writes, retroactive backfill, production activation, formula/weight/normalization changes. S1/S2 use same fiscal anchor SEC pairs and filing-time provenance; missing components remain null/PARTIAL instead of filling or reweighting. Stable same-day checkpoint deduplicates as NOOP and older snapshot appends are rejected. | Reusable research-only component ledger and monotonic append policy. It does not alter or activate production E1-R5; do not fill missing factors, change weights, backfill retroactively or treat local ledger storage as a production score release. |

## Cross-file conclusions and reuse boundaries

1. **SEC filing candidates require full issuer and fiscal-period identity.** The resolver's ticker/CIK/exchange tuple, filing accession/time and fiscal-calendar boundaries must agree; future or conflicting facts stay excluded.
2. **Directory membership is an approval projection, not a discovery result.** Registered candidates, collection approvals and publication approvals are different scopes. Only explicit publication scope plus valid stored submission readbacks can become public entries.
3. **Historical breadth dates are not equivalent to historical scores.** A 312-session scan merely identifies candidate dates. Without a stored PIT universe and eligible price evidence, each date remains NOT_READY; do not backfill older chart points with current members or a shorter trend.
4. **CNN intraday display follows the New York source session.** UTC midnight may still belong to the same NY observation day; PC check times are not source publication times. Keep actual points only and preserve valid zero values.
5. **Optional diagnostics must be observational.** Resource assessment callback failure cannot alter collection results, stored outputs or network calls. Keep internal diagnostics out of public feeds and strip secrets/private metadata before appending collection events.
6. **D1 reads and writes need different recovery semantics.** A transient read can have one bounded retry; mutation acknowledgement loss remains UNKNOWN until a unique receipt/lease is read back. Never use a retry to guess whether the first write committed.
7. **G4 PIT snapshots are append-only research evidence.** A stable checkpoint prevents duplicate same-day records; older snapshots cannot be inserted retroactively. Missing factors remain visible and must not be filled or reweighted; this lane has no production activation.

These are static test-source contracts. No SEC filings were fetched, no directory/readback was published, no breadth history was generated, no CNN data was retrieved, no FED/SEC/NYFed collection was executed, no D1 operation was performed, and no G4 ledger was written in this batch.

## Accounting and resume

- Previous cumulative count: **1,247 / 3,485 = 35.78%**, Controller 292 / Product 955.
- New full-source reviews: **8 Product paths**; repeated Blob SHA matches 8/8 and pinned tree SHA matches 8/8. Partial reads: 0; unresolved selected paths: 0.
- Exact-path matches against B75 Product baseline: **0**.
- Exact-path matches against B76–B164 consolidated index: **0**.
- Exact-path matches against all 254 returned #6869 issue comments: **0**.
- Exact-path matches against Batch247–251 delta ledgers: **0**.
- New cumulative completed count: **1,255 / 3,485 = 36.01%**.
- New totals: Controller **292** / Product **963**; remaining **2,230**.
- Denominator remains the inherited historical survey population, not a live repository file count.
- Batch252 is static evidence only. No tests/scripts, provider requests, PC access, DB/D1/API operations, production edits, publication, installation, workflow or schedule/configuration changes.
- Next: **Batch253**. Preserve B75–252 source/ledger pins and exclude every previously indexed or mentioned path.
