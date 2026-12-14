# #6869 Shared skill survey — Batch248

## Scope and fixed evidence

- Control repository: `ansqhd5774-Choi/zgmini-pc-control`.
- Control branch: `codex/shared-skill-library-20261212`.
- Previous branch HEAD / Batch247 commit: `0c4d28ffa37bb78d63cd3dae95d19cce5d74f0aa`.
- Previous Batch247 ledger blob: `4e48a8d9b27f903d09b6f16dc0435cb60cdb5f7e`.
- Product source repository: `ansqhd5774-Choi/zgmini`.
- Fixed Product source commit: `584c3aec41edb91ca0b3a51c467fcddc9efa9022`.
- Product recursive tree: 3,057 entries; `truncated=false`.
- Previous cumulative count: 1,215 / 3,485 = 34.86%, Controller 292 / Product 923.
- Eight complete Product test-contract files were inspected. Each was fetched twice at the fixed Product source commit; repeated Blob SHA values matched 8/8 and matched the pinned recursive tree SHA 8/8.
- Static source/test-contract review only. No tests/scripts, Ollama calls, provider requests, D1/DB/API operations, PC access, production edits, publication, installation, workflow or schedule/configuration changes.
- Denominator remains the inherited historical survey population of 3,485, not a live repository file count.

## Index and duplicate reconciliation

- Re-fetched Batch247 ledger; exact Blob SHA: `4e48a8d9b27f903d09b6f16dc0435cb60cdb5f7e`.
- Confirmed dedicated control branch HEAD: `0c4d28ffa37bb78d63cd3dae95d19cce5d74f0aa`.
- Re-fetched B75 Product baseline (124 paths) and B76–B164 consolidated index, Blob SHA `88bf0d514330f701bf518785629468a825225d48`.
- Re-fetched all 250 #6869 issue comments and Batch243–247 delta ledgers. All eight selected exact paths have zero matches in the comments and inspected delta ledgers.
- The eight selected paths are absent from B75 Product baseline and B76–B164 consolidated index.
- Product recursive tree at the fixed source commit is complete (`truncated=false)); all eight selected paths exist in the pinned tree.
- Exact-path duplicates against B75 baseline, B76–B164 consolidated index, issue comments and Batch243–247 delta ledgers: 0.
- Two-fetch source Blob SHA verification: 8/8; pinned recursive tree SHA verification: 8/8; partial/failed selected reads: 0.

## Full-source review register

| # | Product path | Blob SHA | Bytes | Static behavior / reusable contract | Boundary / reuse note |
|---|---|---|---:|---|---|
| 1 | `tests/asset-bubble-r10-history-archive-r4.test.mjs` | `411023841b92d2a7156eed2ff5a870c76a99dbe4` | 4,804 | Parses an archived read-only audit log only when provenance/exit status is complete; compares an archived six-factor, five-quarter snapshot with later current data while preserving the original source version, stored time, as-of date, batch fingerprint and exact price-source receipt. Verifies all six D1 raw factors and previous observation dates, retains genuine zero, and checks a runner CMD checksum pin plus explicit dry-run/apply confirmation shape. | Reusable immutable archive/current parity check. Later collection time does not authorize rewriting archived values or changing source lineage. A checksum-pinned apply command is evidence of a gated entry point, not permission to execute it; source rights and PIT status remain explicitly unverified/current-vintage rather than PIT. |
| 2 | `tests/asset-r10-marketparquet-stored.test.mjs` | `af4374881048a827e3db3baafbee6595406ee638` | 2,770 | Reads existing paid MarketParquet daily receipts/projections for 200 exchange sessions and matches 500-member PIT universes. Resolves valid class/delisted aliases only when unambiguous, checks full receipt/schema and missing sessions, and refuses to use data when a PIT date is missing. In every outcome publicationAllowed remains false and provider requests remain zero. | Reusable stored-data quality audit. Do not shorten/forward-fill missing sessions, accept a failed/free receipt, choose an alias by preference, or infer historical membership from current constituents. Paid-source storage/readability is not publication permission. |
| 3 | `tests/asset-r10-new-symbol-backfill-research.test.mjs` | `4b40375e2a88eb242c43256b5eef3439d98d6ed4` | 9,810 | Plans a bounded, research-only split-adjusted IEX request for a new symbol only when time-effective PIT membership, security identity, corporate-action price-basis review, explicit rights evidence and request/symbol budgets are present. Validates 200 consecutive exchange sessions, RFC3339 timestamps, requested ticker, pagination completion and per-response digest. Planning makes zero provider calls; validated results stay audit-pending/non-promotable. | Reusable request-plan and evidence-audit separation. Never dispatch from a research plan, default as-of mapping, inferred dates, unverified rights, invalid symbol path, duplicate/extra bars or incomplete pagination. 200 validated bars do not authorize promotion or production use. |
| 4 | `tests/beginner-copy-publication-r2.test.mjs` | `b95db4d7f076e321245801ccbb82b131c1398c4a` | 4,571 | Derives beginner explanations only from stored projection fields and validates a narrow public copy schema. Reuses an existing copy for a matching input hash without another model call; binds generated text to source version/time and generated time. Writer order is after local projection build and before remote publication; Ollama target is localhost-only, projection stored_at is preserved, and browser consumes only validated stored copy. | Reusable derived-copy enrichment with deterministic fallback and stored-copy reuse. Do not expose model identity/prompt metadata or allow model output to alter score/methodology. This source contract is not a request to invoke Ollama and does not establish model availability. |
| 5 | `tests/beginner-methodology-history-r1.test.mjs` | `818e4f7544896aae97f394555f2254d77d253183` | 7,228 | Shares method explanations and improvement history across eight beginner pages. Current methodology version is read from the stored API; history is filtered by exact version and only verified dated entries are shown. It explicitly labels candidate versions, unverified/hindsight-based history and limitations. Calculation/history accordions share accessible controls, preserve header position on open, support reduced-motion preferences and avoid forced upward scrolling. | Reusable version-bound methodology disclosure and accessible progressive detail. Never hard-code an active version, show cross-version changes as current, imply newest means more accurate, or change weights/formulas through explanatory UI. |
| 6 | `tests/cnn-observed-archive-r1.test.mjs` | `a9601e125599fbc015be5fe2bdc323c89c7f9f4c` | 28,761 | Merges only verified CNN observedAt points, de-duplicates repeated polling, retains late genuine observations and one-year history, and samples large history while preserving extrema. Publication uses local saved archive rows, remote verified readback and idempotent repeats. Current feed archives before advancing current output; late or invalid archive data cannot regress current state. Visitor observations route is stored/read-only and Korea view is kept separate. | Reusable append/merge archive and readback publication pattern. Do not synthesize quarter-hour observations, prune one-year data at an eight-day cache boundary, let a late observation regress current, or advance current if archival persistence fails. Fixtures do not prove the live feed, remote D1 contents or PC Writer state. |
| 7 | `tests/company-financial-history-public.test.mjs` | `224f199c6f03aa319e397294b491731c76a73226` | 8,776 | Generalizes SEC XBRL fact history beyond IONQ using resolved ticker/CIK/exchange identity and an issuer/security namespace. Validates issuer fiscal year end and reported quarter boundaries; preserves source/accession facts; rejects unsupported EPS or period subtraction, source mismatch, anchor-floor violations, fabricated quarter boundaries and extra/private projection fields. Public reader selects an exact identity key and rejects wrong issuer, malformed timestamp/body or future stored time; legacy IONQ reader remains compatible. | Reusable multi-issuer SEC history adapter with strict source/vintage and identity contract. Ticker alone cannot identify an issuer; do not fabricate quarter start or subtract EPS; public readers expose bounded canonical fields only. Static fixtures do not establish current SEC retrieval or published values. |
| 8 | `tests/company-universe-archive-coverage.test.mjs` | `01afbed303df046f2bdcdc65517912361458318c` | 10,118 | Runs offline universe coverage using a CRC-checked Company Facts ZIP keyed by CIK, listed-security universe, exchange/SEC mapping, stored price receipt and submissions directory. Separates missing, corrupt, duplicate and invalid CIK/facts; counts recent valid facts and coverage by SIC. It also joins two receipt-verified exchange directory files to existing submissions and reverse-matches stored price identities, keeping ambiguous, mismatch, duplicate and missing rows distinct. All research paths assert zero provider calls, zero operational writes and no invented SEC mapping. | Reusable offline archive validation and multi-source coverage reconciliation. Do not classify a corrupt ZIP/duplicate CIK as ordinary missing facts, treat existing submissions as a complete official exchange mapping, invent a CIK, or download/alter source archives during audit. |

## Cross-file conclusions and reuse boundaries

1. **Stored-data quality must prove both identity and lineage.** MarketParquet/Asset R10 requires paid receipt integrity, exact session coverage, point-in-time membership and unambiguous security aliases. A complete price series without matching historical universe evidence is not a verified PIT result.
2. **Research plans and provider execution are separate authorities.** New-symbol backfill planning binds PIT/security/rights/budget evidence and a digest-bound request contract; it deliberately makes zero calls. Even complete validated response pages remain audit-pending and non-promotable.
3. **Historical financial data must preserve issuer and fiscal identity.** Company history is keyed by resolved exchange/ticker/CIK, uses reported fiscal boundaries and exact accession provenance, and rejects unsupported arithmetic or fabricated quarter dates.
4. **Archive immutability is a first-class reuse pattern.** Asset Bubble and CNN archive contracts retain source timestamps, exact batch/input lineage and verified raw readback. Repeated writes should be idempotent; late history can be appended without regressing current state.
5. **Publication depends on persisted evidence, not successful local calculation.** Archive-first/current-second sequencing and exact remote readback distinguish saved source evidence from a successful score computation. Failure to persist the archive blocks advancing the current snapshot.
6. **Derived explanatory content must remain downstream of stored scores.** Beginner copy is a narrow copy-only projection; methodology history is version-matched and verified. Neither changes score, formula or weights, and model metadata is not a public field.
7. **Offline coverage reports must retain uncertainty categories.** Missing, corrupt, ambiguous, duplicate, exchange-mismatched and unverified records must stay distinct. Existing SEC submissions are a bounded stored subset, not a complete official universe map.

These are static test-source contracts. No MarketParquet/Alpaca request, Ollama invocation, SEC request, CNN collection, D1 read/write, PC Writer run, historical-price retrieval, company-facts archive mutation, PIT promotion or production publication was performed or independently verified in this batch.

## Accounting and resume

- Previous cumulative count: **1,215 / 3,485 = 34.86%**, Controller 292 / Product 923.
- New full-source reviews: **8 Product paths**; repeated Blob SHA matches 8/8 and pinned tree SHA matches 8/8. Partial reads: 0; unresolved selected paths: 0.
- Exact-path matches against B75 Product baseline: **0**.
- Exact-path matches against B76–B164 consolidated index: **0**.
- Exact-path matches against all 250 returned #6869 issue comments: **0**.
- Exact-path matches against Batch243–247 delta ledgers: **0**.
- New cumulative completed count: **1,223 / 3,485 = 35.09%**.
- New totals: Controller **292** / Product **931**; remaining **2,262**.
- Denominator remains the inherited historical survey population, not a live repository file count.
- Batch248 is static evidence only. No tests/scripts, provider/Ollama requests, PC access, DB/D1/API operations, production edits, publication, installation, workflow or schedule/configuration changes.
- Next: **Batch249**. Preserve B75–248 source/ledger pins and exclude every previously indexed or mentioned path.
