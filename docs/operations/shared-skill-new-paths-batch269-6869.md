# Batch269 — Product MJS 자산 8개 정적 조사

- Fixed Product source: `ansqhd5774-Choi/zgmini@584c3aec41edb91ca0b3a51c467fcddc9efa9022`; recursive tree SHA `ddf902ad35713fd876843f0aacd2e61fb542e91d`; 3,057 entries, `truncated=false`.
- Starting canonical inventory: B75–B268, Blob SHA `461a17b2d1e2730017dd05d34080d145e19c51cc`; exact `repository + path` exclusion applied before selection.
- Selected 8 Product `.mjs` paths absent from all 1,111 prior canonical records. Exact-path duplicates: **0**.
- Each source fetched twice from the same pinned Product commit. Blob SHA repeatability **8/8**; each source SHA equals its pinned recursive-tree entry SHA **8/8**.
- Seven supporting test files inspected statically; **no tests executed**. Economic chart null-gap, ETF G-F calculation, fear/greed state color, FOMC countdown and schedule, and inflation-candidate catalogs/public contracts have direct tests.

## Selected assets

1. `lib/economic-trend-chart-r60.mjs` — Converts published economic history into a trailing one-year chart. Explicit null, invalid and out-of-range values remain gaps; it does not fill or interpolate. Duplicated dates collapse to the last supplied value.
   - Source Blob SHA: `0437217921d60051e2616b0171f719ab026cb704`
   - Test: `tests/economic-trend-chart-r60.test.mjs` (Blob SHA `55b934b8412739ac30181537f07a9fbda982af52`; inspected only).
2. `lib/etf-market-fear-greed-gf-r1.mjs` — Research/candidate G-F one-year ETF sentiment method using seven ETF factors plus credit ETF proxy. Fixed weights, intermediate rounding and a 753-session requirement for 250 outputs; missing credit observations fail closed and `publicationAllowed=false`.
   - Source Blob SHA: `2cee22ddf877dcf000e3584e813b72a982f04810`
   - Test: `tests/etf-market-fear-greed-gf-r1.test.mjs` (Blob SHA `57703d2b93572321dcea079fe3567309dccf60a6`; inspected only).
3. `lib/etf-market-fear-greed-r2.mjs` — Daily ETF-only sentiment raw factors and rolling percentile normalization for Nasdaq, Dow and Russell proxy markets. It explicitly identifies ETF participation as a proxy rather than market-wide breadth; no network/storage/publication side effects in this calculation module.
   - Source Blob SHA: `3b5692c0793892e180054e25445c15e6e9b91f35`
   - Test evidence: `tests/etf-market-fear-greed-gf-r1.test.mjs` exercises R2 helpers/compatibility through G-F calculation. Dedicated standalone R2 suite was not located in this sample.
4. `lib/fear-greed-state-color.mjs` — Maps already-computed Korean/English fear/greed labels to presentation colors. Unknown/neutral states receive a neutral fallback; no scoring or thresholds.
   - Source Blob SHA: `af7515a427540c96f64a6ae422fd93cf35d5e9a2`
   - Test: `tests/fear-greed-state-color.test.mjs` (Blob SHA `879e2061ada7e7006eb918bd7c7158ab459cb725`; inspected only).
5. `lib/fomc-countdown.mjs` — Converts FOMC stored dates to absolute 14:00 Eastern instants, holds reached event status for 24 hours without claiming a decision, and formats KST display. Its event list is a manually maintained snapshot, not visitor/provider polling.
   - Source Blob SHA: `0687559298af52ca9365b091ae356429242402a6`
   - Test: `tests/fomc-countdown.test.mjs` (Blob SHA `6f07849c73820af223614b740abb3a99e1e496b1`; inspected only).
6. `lib/fomc-schedule.mjs` — Builds a bounded UI schedule from fixed official release entries and estimated large-cap earnings session anchors, applies Eastern/KST conversions, market-cap filter and item limit. Dates/earnings estimates are a checked snapshot; they require refresh from authoritative publishers before future operational use.
   - Source Blob SHA: `608b6ac402cb047345e7ee094ddf11c974d5303a`
   - Test: `tests/fomc-schedule-dropdown.test.mjs` (Blob SHA `9559956ef60fabd083bf124037eaea96593593a6`; inspected only).
7. `lib/inflation-causal-candidates-public-7-catalog.mjs` — Seven supplemental research-only candidate definitions for EIA, Treasury, BLS, Census and Federal Reserve inputs. Stable identifiers/metadata only; not a score, weight set or approved Inflation R2 replacement.
   - Source Blob SHA: `a51cb3c1018816924e6265fc0e4648c674d078e1`
   - Test: `tests/inflation-causal-candidates-public-7-r1.test.mjs` (Blob SHA `f5ae56c41adc7142de4b9e4d802e9d1fdf124cd8`; inspected only).
8. `lib/inflation-causal-public-catalog.mjs` — Nineteen research-only causal inflation candidate metadata rows, preserving original IDs and removing/merging specified candidate identifiers. It is not the currently approved four-factor economic inflation score or Inflation R2.
   - Source Blob SHA: `bbbfcf11ab9a432f63f40d3fc76c21bc9bfe9a80`
   - Test: `tests/inflation-causal-public-r1.test.mjs` (Blob SHA `d64775e9821ffde7ac267858f943c0a925ebfd95`; inspected only).

## Reuse and constraints

- Narrow candidates: null-preserving date-series projection; pure timezone/absolute-instant conversion; allowlisted label-to-presentation mapping. Keep date validation, market session rules and timezone explicit at the call site.
- ETF G-F/R2 formulas, factor weights, proxy interpretations and candidate publication gates are market-specific research methodology; do not merge with other market breadth/score families or lift publication restrictions.
- FOMC dates and earnings schedule are static snapshot data. Display utilities do not establish that listed future events remain current; official publisher verification is required before relying on dates. Do not auto-refresh or poll from visitor UI.
- Inflation causal catalogs remain research-only candidates. Their existence does not authorize scoring, weighting, source fetch, publication or replacement of approved Inflation methods.
- No common skill is approved or deployed by this static review; no provider call, PC access, DB/D1 write, publication or operational authority change was made.

## Reproducibility

| Check | Result |
|---|---:|
| New MJS paths | 8 |
| Exact path duplicates vs prior inventory | 0 |
| Source SHA double-fetch | 8/8 |
| Pinned Product tree SHA | 8/8 |
| Supporting test files inspected | 7 |
| Tests executed | 0 |

## Cumulative canonical coverage after Batch269

- Unique reviewed paths: **1,119** (Controller **292**, Product **827**).
- MJS reviewed: **1,103**; non-MJS: **16**.
- Duplicate register remains **83 paths / 98 additional occurrences**.
- MJS denominator: **3,485** (Controller 1,309 + Product 2,176).
- Comparable MJS coverage: **1,103 / 3,485 = 31.65%**; remaining **2,382 MJS**.
- Reviewed source paths are not the count of approved reusable skills or deployed skills.

Static-only. No tests, PC access, provider/network calls, DB/D1/API operations, local writes, production edits, publication, installation, workflow, schedule or configuration changes.
