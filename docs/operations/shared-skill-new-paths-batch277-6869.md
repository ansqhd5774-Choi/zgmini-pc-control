# Batch277 — Product MJS 자산 8개 정적 조사

- Fixed Product source: `ansqhd5774-Choi/zgmini@584c3aec41edb91ca0b3a51c467fcddc9efa9022`; recursive tree SHA `ddf902ad35713fd876843f0aacd2e61fb542e91d`; 3,057 entries, `truncated=false`.
- Starting canonical inventory: B75–B276, Blob SHA `95070f7f622355425edbe6044c3025d4b9a4dd2f`; exact `repository + path` exclusion applied before selection. Test files (`*.test.mjs`) excluded from product-library candidates.
- Selected 8 Product library `.mjs` paths absent from all 1,175 prior canonical records. Exact-path duplicates: **0**.
- Each source fetched twice from the same pinned Product commit. Blob SHA repeatability **8/8**; each source SHA equals its pinned recursive-tree entry SHA **8/8**.
- Eight supporting/adjacent test files inspected statically; **no tests executed**. Direct tests cover Korea Rev7 day parsing, Iran public view, December calendar display/publication, calendar banner and DeltaScreener public application/snapshot. R5 positive verification is indirectly exercised by the reviewed-R5 revision test; US breadth public validator and Korean alias helper have no dedicated direct test identified in this inspected sample.

## Selected assets

1. `lib/iran-progress/verified-positive-r5.mjs` — Marks a narrow set of material implementation claims (ceasefire implementation, military withdrawal, maritime reopening, nuclear agreement/signature or inspections resumed) as independently corroborated only when matching reports occur within one day, on different hosts, with adequate text overlap and at least one official source. It consumes already accepted stored articles; no network call. This is a claim corroboration helper, not a general event truth engine.
   - Source Blob SHA: `4e47ebc97805b5a75b920868f3a58677a60c1a39`
   - Supporting test: `tests/iran-r5-reviewed-revision-provisional.test.mjs` (Blob SHA `b94e671da4b89b3be12f09c2f944678ceac5b5d3`; broader R5 source revision/publication path; no direct isolated helper test found).
2. `lib/iran-progress/view.mjs` — Public view composer. Validates facts, R1/R2/R3 references and R5 provisional payload before display; fails closed on invalid/stale/future snapshots. It always exposes `currentStateVerified=false` for facts-only display and does not equate a reference-flow index with probability or an official peace determination.
   - Source Blob SHA: `bc0648b038a200e86d41f80982e7aa4bd96caaec`
   - Test: `tests/iran-progress-view.test.mjs` (Blob SHA `e464431249e83894a8c96c62db2a688455dac047`; inspected only).
3. `lib/korea-rev7-display-day-r4.mjs` — Strict KRX compact YYYYMMDD parser, cutoff-bounded history selector and display-score validator. Impossible dates are rejected instead of Date.parse normalization; rows beyond the stored observation date are excluded; explicit null displayScore remains missing.
   - Source Blob SHA: `d0a7aece647a37213418a1a5c31a00ae86d906bb`
   - Test: `tests/korea-rev7-display-day-r4.test.mjs` (Blob SHA `3bdc3ad8caba411699bd2d4597fed6d9d28b1191`; inspected only).
4. `lib/market-breadth/us-public-r1.mjs` — Strict public record schema for SP500-only stored MarketParquet free sample: minimum universe/count bounds, ≥98% coverage, count arithmetic parity and timestamp validity. Exposes a narrow summary contract rather than raw constituent/provider rows. No data retrieval or writer operation.
   - Source Blob SHA: `583bc31556775822f26c85132315d037125b98f9`
   - Direct test: not found in the reviewed eight test files; public-contract helper inspected statically.
5. `lib/market-calendar-banner.mjs` — Presentation adapter that parses already-produced own-site HTML for earnings rows, official macro calendar items and curated issuer favicon/sector labels. It makes no provider request and does not expose raw vendor JSON; the fixed ticker-domain map is intentionally curated and unknown issuers fall back rather than guessed URL.
   - Source Blob SHA: `db5bc4d077898c10dd25d5522bd6963bc9a29365`
   - Test: `tests/market-calendar-banner.test.mjs` (Blob SHA `bf096c0eb29944e11bea8b30f6135a899e2629ba`; inspected only).
6. `lib/market-calendar-company-ko.mjs` — Korean presentation aliases keyed by ticker, with English issuer hints to avoid applying an alias to reused/renamed symbols. Explicitly presentation-only; aliases must not enter raw snapshots, issuer matching, scoring or D1 storage.
   - Source Blob SHA: `24acb7d21c1cead49c28e6b1459234e77a9f0125`
   - Direct test: not found in reviewed test subset; alias/English-hint contract inspected statically.
7. `lib/market-calendar-dec2026-display.mjs` — Additive December 2026 calendar HTML-only snapshot validator and merger. Requires exact 31-day coverage, rejects raw vendor JSON/public JSON/redistribution, preserves only reviewed HTML rows and prevents a composed monthly calendar from inheriting false authoritative rolling coverage.
   - Source Blob SHA: `1c3ba6a48969868722af819142617e224e12e33b`
   - Tests: `tests/market-calendar-dec2026-publish.test.mjs` (Blob SHA `22f3317f59ca0526efd27a4d69dbbbb35dadf2fc`) and `tests/market-calendar-dec2026-er1-publish.test.mjs` (Blob SHA `24083eec6e33a38f4da08960d94929701754c144`; inspected only).
8. `lib/market-calendar-deltascreener-public.mjs` — Strict public R44 derived market-cap importance contract. Publishes only ticker grade tiers/counts and pinned source attribution; rejects arbitrary fields and raw USD market-cap values, validates grade counts and supports the explicitly named legacy method version.
   - Source Blob SHA: `17d80ef8d0273a0deea687aac673c1779241ecb7`
   - Tests: `tests/market-calendar-deltascreener-application.test.mjs` (Blob SHA `b87f5c01857b683eb2159d188db702a6abd5c6fd`) and `tests/market-calendar-deltascreener-snapshot.test.mjs` (Blob SHA `efb287f97f72d04e08497efe2982add8e4ecaa62`; inspected only).

## Reuse and constraints

- Narrow reusable patterns: independent same-event corroboration across distinct hosts; strict compact-date parsing and cutoff selection; fail-closed public schema validation; sanitizing existing HTML into display-only rows; ticker aliasing guarded by English issuer identity.
- R5 independent positive corroboration is limited to explicit real implementation event types and official+independent source evidence. It must not automatically certify every report or set current geopolitical state.
- US breadth public contract is SP500 stored free-sample only; keep universe/source/methodology/coverage bounds explicit. Do not widen to the full US market or expose constituents by reusing this reader.
- Earnings calendar/DeltaScreener outputs must remain HTML/tier-only where specified. No raw vendor JSON, CSV, USD values or redistribution; aliases remain display-only and unknown tickers must not be guessed.
- No common skill is approved or deployed by this static review. No market/news collection, translation, provider request, DB/D1 write, publication, PC access or operational authority change occurred.

## Reproducibility

| Check | Result |
|---|---:|
| New MJS paths | 8 |
| Exact path duplicates vs prior inventory | 0 |
| Source SHA double-fetch | 8/8 |
| Pinned Product tree SHA | 8/8 |
| Supporting/adjacent test files inspected | 8 |
| Tests executed | 0 |

## Cumulative canonical coverage after Batch277

- Unique reviewed paths: **1,183** (Controller **292**, Product **891**).
- MJS reviewed: **1,167**; non-MJS: **16**.
- Duplicate register remains **83 paths / 98 additional occurrences**.
- MJS denominator: **3,485** (Controller 1,309 + Product 2,176).
- Comparable MJS coverage: **1,167 / 3,485 = 33.49%**; remaining **2,318 MJS**.
- Reviewed source paths are not the count of approved reusable skills or deployed skills.

Static-only. No tests, news/market collection, provider/network calls, PC access, DB/D1/API operations, local writes, production edits, publication, workflow, schedule or configuration changes.
