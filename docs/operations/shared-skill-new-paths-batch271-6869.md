# Batch271 — Product MJS 자산 8개 정적 조사

- Fixed Product source: `ansqhd5774-Choi/zgmini@584c3aec41edb91ca0b3a51c467fcddc9efa9022`; recursive tree SHA `ddf902ad35713fd876843f0aacd2e61fb542e91d`; 3,057 entries, `truncated=false`.
- Starting canonical inventory: B75–B270, Blob SHA `db9b7683de9cde596f8689a1a90c3714cf9f4b60`; exact `repository + path` exclusion applied before selection.
- Selected 8 Product `.mjs` paths absent from all 1,127 prior canonical records. Exact-path duplicates: **0**.
- Each source fetched twice from the same pinned Product commit. Blob SHA repeatability **8/8**; each source SHA equals its pinned recursive-tree entry SHA **8/8**.
- Six supporting test files inspected statically; **no tests executed**. Direct tests cover financial ratios, history comparison, submissions intake/publication store, and supplemental publication orchestration. Vintage audit helper lacks a dedicated test in the reviewed sample; core history behavior is indirectly covered by the prior history source/public projection test family.

## Selected assets

1. `lib/ionq-financial-history-vintage.mjs` — Read-only audit helper that extracts selected historical CompanyFacts vintages for six IONQ financial series and a bounded set of periods. Fixed to the 2026-12-04 audit date and explicitly nonpublishable; it is a one-off reconciliation tool, not a general SEC ingestion path.
   - Source Blob SHA: `32ee491fda6a1ca3f41f5e05212887549c60febe`
   - Direct test: not found in the reviewed sample.
2. `lib/ionq-financial-history.mjs` — Core period-aware financial history builder. Validates issuer identity, fiscal calendar, accessions and source vintages; separates reported, derived-difference and missing periods, rejects ambiguous comparative facts and preserves filing lineage.
   - Source Blob SHA: `1bf04e5ccf9fd1c3738503e0a1d87eefd5ae9199`
   - Supporting tests: `tests/ionq-financial-history-source.test.mjs` and `tests/ionq-financial-history-public.test.mjs` (previous batch; inspected in earlier review).
3. `lib/ionq-financial-ratios.mjs` — Derives operating/net/operating-cash-flow margins, debt-to-equity, equity ratio and book value per share from already validated SEC period rows. Requires same accession/filed anchors, preserves signed values, and emits CANDIDATE/nonpublishable results.
   - Source Blob SHA: `8889fb087d38048a8fe6c764b9463ed0c9791382`
   - Test: `tests/ionq-financial-ratios.test.mjs` (Blob SHA `18660418f7215c5c9a7d99c1f40318cf164b7c6f`; inspected only).
4. `lib/ionq-history-comparison.mjs` — Matches only exact prior-year fiscal periods, including reported-period context for non-calendar issuers. Separates comparable percentage changes from negative/zero sign transitions and leaves unsupported or ambiguous matches null.
   - Source Blob SHA: `09e9b4c2bea2fb6bbd2cfe58c53fe6493175005a`
   - Test: `tests/ionq-history-comparison.test.mjs` (Blob SHA `825067909f9d5f3eed18d5d81cca64d4b0b82ff9`; inspected only).
5. `lib/ionq-submissions-public.mjs` — Strict public SEC filing-list schema and canonical parser/reader. Validates issuer, accession/form/doc path and SEC URL, bounds list length, reconciles overlapping filings and avoids regressing newer stored lists. Public snapshot reader performs only a read.
   - Source Blob SHA: `6523a114f5b9e41442c6b66549cb8ffa91ea3d91`
   - Test: `tests/ionq-submissions-intake.test.mjs` plus `tests/company-submissions-publication-store.test.mjs` (Blob SHA `70cd53d7d297aab7d589eecec572ce504b0cd984`, `3c477606085d8c27234c2726d281a7107a04b434`; inspected only).
6. `lib/ionq-supplemental-public.mjs` — Validates and projects a five-series IONQ supplemental SEC payload (R&D, capex, current assets/liabilities, stock compensation), plus derived metrics and canonical revenue/operating-cash-flow inputs. Enforces same filing anchor, fiscal period shape and reported-source lineage; projection itself does not write.
   - Source Blob SHA: `0a2e009b6624e3c2b75c0929d25bda24c4a67362`
   - Test: `tests/ionq-supplemental-publication.test.mjs` (Blob SHA `323812de3e03c253b6420feb468fe3093e555e31`; inspected only).
7. `lib/ionq-supplemental-publication.mjs` — Injected-effects publication coordinator for supplemental IONQ data. Uses ledger intent-before-write, one CAS insert/update and exact readback reconciliation; uncertain outcomes are preserved rather than replayed. It can issue remote DB write requests when invoked; no invocation occurred in this static review.
   - Source Blob SHA: `aa25229257984cca40380c2b8fcf6a39ad7054fd`
   - Test: `tests/ionq-supplemental-publication.test.mjs` (Blob SHA `323812de3e03c253b6420feb468fe3093e555e31`; inspected only).
8. `lib/ionq-supplemental-source.mjs` — Builds a supplemental candidate from one locally supplied SEC CompanyFacts archive, reusing the main filing candidate as a fiscal anchor and requiring matching same-accession source facts. No provider call or write in the pure extraction path.
   - Source Blob SHA: `aba4145f1fdecf63c70660565041901ab53fbc8e`
   - Test: `tests/ionq-supplemental-publication.test.mjs` (Blob SHA above; inspected only).

## Reuse and constraints

- Narrow general candidates: period/filing anchor matching; same-accession lineage validation; exact fiscal period alignment; sign-aware ratio/comparison presentation; durable intent-before-write plus exact remote readback reconciliation.
- IONQ identity, CIK, filing baseline, SEC field identities and fiscal periods remain company-specific adapters. Prefer extending the shared company SEC/fiscal contracts rather than copying hard-coded IONQ modules to other tickers.
- Supplemental publication is a write-capable coordinator. Preserve its single-request/CAS/readback semantics, source fingerprint, no-replay unknown-outcome handling and private ledger policy. Static inspection does not prove remote runtime correctness; no write was sent here.
- All public candidates remain behind existing publication authority and SEC source rights; no source collection, key use, new filing refresh, DB/D1 mutation or publication occurred.
- No common skill is approved or deployed by this static review.

## Reproducibility

| Check | Result |
|---|---:|
| New MJS paths | 8 |
| Exact path duplicates vs prior inventory | 0 |
| Source SHA double-fetch | 8/8 |
| Pinned Product tree SHA | 8/8 |
| Supporting test files inspected | 6 |
| Tests executed | 0 |

## Cumulative canonical coverage after Batch271

- Unique reviewed paths: **1,135** (Controller **292**, Product **843**).
- MJS reviewed: **1,119**; non-MJS: **16**.
- Duplicate register remains **83 paths / 98 additional occurrences**.
- MJS denominator: **3,485** (Controller 1,309 + Product 2,176).
- Comparable MJS coverage: **1,119 / 3,485 = 32.11%**; remaining **2,366 MJS**.
- Reviewed source paths are not the count of approved reusable skills or deployed skills.

Static-only. No tests, SEC/provider/network calls, PC access, DB/D1/API operations, local writes, production edits, publication, workflow, schedule or configuration changes.
