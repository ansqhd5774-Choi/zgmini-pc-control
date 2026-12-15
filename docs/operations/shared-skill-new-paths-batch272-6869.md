# Batch272 — Product MJS 자산 8개 정적 조사

- Fixed Product source: `ansqhd5774-Choi/zgmini@584c3aec41edb91ca0b3a51c467fcddc9efa9022`; recursive tree SHA `ddf902ad35713fd876843f0aacd2e61fb542e91d`; 3,057 entries, `truncated=false`.
- Starting canonical inventory: B75–B271, Blob SHA `669a448981083c70a942f765b6eb1afc80212921`; exact `repository + path` exclusion applied before selection.
- Selected 8 Product `.mjs` paths absent from all 1,135 prior canonical records. Exact-path duplicates: **0**.
- Each source fetched twice from the same pinned Product commit. Blob SHA repeatability **8/8**; each source SHA equals its pinned recursive-tree entry SHA **8/8**.
- Eight supporting test files inspected statically; **no tests executed**. Direct tests cover issue-direction count arithmetic, paid R2 receipt-gated calculation, provider removal / public denial, market-breadth history selection and provisional UI behavior.

## Selected assets

1. `lib/market-breadth/compute.mjs` — Pure issue-direction arithmetic over already verified per-security session changes. Rejects duplicate IDs, invalid dates and insufficient coverage; missing changes remain invalid rather than being silently counted unchanged. It explicitly is not weighted/cumulative B1 or A/D breadth.
   - Source Blob SHA: `f9f79b0bb54cd63c35028fd56bb73fc6f611f064`
   - Test: `tests/market-breadth-r1.test.mjs` (Blob SHA `e814aa37048b579b4018004888c536c30ee1ac4e`; inspected only).
2. `lib/market-breadth/us-marketparquet-confirmed-history-percent-r32.mjs` — Intended R32 public-final percent-only history reader, with exact four-field points and 249/250 adjacent comparison-date constraints. Current implementation hard-returns HTTP 503 `PROVIDER_REMOVED_MARKETPARQUET_PUBLICATION_DENIED`; no DB read or legacy fallback is active.
   - Source Blob SHA: `6a62c35f171b4b0b1dad8a097b4388d1366434cf`
   - Supporting test: `tests/marketparquet-removal.test.mjs` (Blob SHA `afde035cc7c2e016f564519983222850ca5c7317`; inspected only).
3. `lib/market-breadth/us-marketparquet-confirmed-public-r2.mjs` — R20 staging-only candidate schema for full-US MarketParquet daily records, including source/universe/price mode, coverage, counts and SHA manifest evidence. It is explicitly STAGING_ONLY and not publishable.
   - Source Blob SHA: `ace8970db3819ac61b624595a5b65f64ac3ff284`
   - Supporting test evidence: `tests/us-marketparquet-paid-r2-adapter.test.mjs` exercises associated paid R2 evidence/calculator boundary; provider removal test inspected for publication denial. Dedicated full staging schema test not separately identified in this set.
4. `lib/market-breadth/us-marketparquet-confirmed-reader-r2.mjs` — Intended public-final reader and percentage-only projection. It rejects publication until a distinct final record validator passes; the current validator returns false unconditionally and reader hard-returns HTTP 503 with provider-removed denial.
   - Source Blob SHA: `e941be438449a42fcffa7000657ba46bd0d8699a`
   - Test: `tests/marketparquet-removal.test.mjs` (Blob SHA above; inspected only).
5. `lib/market-breadth/us-marketparquet-paid-calculator-r2.mjs` — Pure candidate arithmetic from two adjacent full-market paid stock_daily row sets. Preserves missing-prior-row-as-unchanged policy with a separately disclosed imputed count; invalid stored price, duplicate symbol or date mismatch fail closed; output is unpublished.
   - Source Blob SHA: `c88b200051e0c5df969acc1a5ab7e702954f38fa`
   - Test: `tests/us-marketparquet-paid-r2-adapter.test.mjs` (Blob SHA `2b052023ba153d75eb3342af53f49ed837d292a3`; inspected only).
6. `lib/market-breadth/us-marketparquet-paid-r2-adapter.mjs` — Requires two distinct, date-matched, SHA/projection-SHA receipts for full paid stock_daily data and returns private counts/quality/evidence plus a percentage preview. A receipt is explicitly not a license certificate; publicationAllowed remains false.
   - Source Blob SHA: `bdf2e17ccd54cf52cb2e1ec6d6bd76d1e66bf561`
   - Test: `tests/us-marketparquet-paid-r2-adapter.test.mjs` (Blob SHA above; inspected only).
7. `lib/market-breadth/us-provisional-r1.mjs` — Intraday SP500 IEX provisional slot calculator, with NYSE session/early-close handling, paired current 15-minute bar and prior daily reference, freshness and pagination diagnostics. It is separate from confirmed R1/R2 and retains explicit missing coverage.
   - Source Blob SHA: `5c46f67cdd941b297f6b68b425de26bfcb13808d`
   - Supporting test: `tests/theme-ai-marketparquet-provisional-r2.test.mjs` is only related provider/price boundary evidence; no direct US provisional R1 test identified in this sample.
8. `lib/market-breadth/us-provisional-ui-r4.mjs` — Chooses newest already-validated public IEX percentage payload by slot end and collection time. Invalid/unavailable incoming data must be cleared by caller; it never revives a retired confirmed-source snapshot.
   - Source Blob SHA: `278ded75e88d2bfc363cb9947616d7348af80278`
   - Supporting UI test: `tests/market-breadth-history-hover-r1.test.mjs` (Blob SHA `64e3fedbab09df18ee11da01a51546b2c7f4e533`) covers adjacent chart/display interactions, not this selector's internal ordering logic.

## Reuse and constraints

- Narrow candidates: unweighted issue-direction counting; exact receipt/digest validation shape; fail-closed public projection; latest-validated timestamp selection. Extract only with separately versioned method, source rights and consumer contract.
- MarketParquet removal is a hard boundary. Both confirmed current and history readers are deliberately disabled with 503; do not bypass with staging, paid receipts, R1 fallbacks or direct visitor-side calls.
- Paid MarketParquet rows and receipts are evidence-gated inputs only. A matching SHA receipt does not prove redistribution/license rights. The adapter deliberately returns a PRIVATE, nonpublishable candidate; this batch did not access purchased source data or call any provider.
- Provisional IEX is an intraday SP500 lane with distinct schedule/coverage semantics; do not merge it into confirmed full-market daily history or advertise it as whole-market.
- No common skill is approved or deployed by this static review; no provider, PC, DB/D1, publication or operational authority change occurred.

## Reproducibility

| Check | Result |
|---|---:|
| New MJS paths | 8 |
| Exact path duplicates vs prior inventory | 0 |
| Source SHA double-fetch | 8/8 |
| Pinned Product tree SHA | 8/8 |
| Supporting test files inspected | 8 |
| Tests executed | 0 |

## Cumulative canonical coverage after Batch272

- Unique reviewed paths: **1,143** (Controller **292**, Product **851**).
- MJS reviewed: **1,127**; non-MJS: **16**.
- Duplicate register remains **83 paths / 98 additional occurrences**.
- MJS denominator: **3,485** (Controller 1,309 + Product 2,176).
- Comparable MJS coverage: **1,127 / 3,485 = 32.34%**; remaining **2,358 MJS**.
- Reviewed source paths are not the count of approved reusable skills or deployed skills.

Static-only. No tests, MarketParquet provider calls, purchased data retrieval, IEX collection, PC access, DB/D1/API operations, local writes, production edits, publication, workflow, schedule or configuration changes.
