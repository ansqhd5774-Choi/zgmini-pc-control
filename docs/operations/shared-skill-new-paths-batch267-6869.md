# Batch267 — Product MJS 자산 8개 정적 조사

- Fixed Product source: `ansqhd5774-Choi/zgmini@584c3aec41edb91ca0b3a51c467fcddc9efa9022`; recursive tree SHA `ddf902ad35713fd876843f0aacd2e61fb542e91d`; 3,057 entries, `truncated=false`.
- Starting canonical inventory: B75–B266, Blob SHA `59bfc4a1c015aaba299a7b5a8ecbfc15ec85d297`; exact `repository + path` exclusion applied before selection.
- Selected 8 Product `.mjs` paths absent from all 1,095 prior canonical records. Exact-path duplicates: **0**.
- Each source fetched twice from the same pinned Product commit. Blob SHA repeatability **8/8**; each source SHA equals its pinned recursive-tree entry SHA **8/8**.
- Seven supporting test files inspected statically; **no tests executed**. Earnings projection-status and earnings-risk calendar tests are directly related. The four economic-domain R4 display tests directly cover Breadth, Commodity, Consumption, Credit and Dollar FX. Credit calendar display itself is statically checked through its underlying Credit R4 contract; no dedicated calendar-window test identified in the selected test set.

## Selected assets

1. `lib/earnings-info-projection-status-r1.mjs` — Maps a closed set of projection read/freshness errors to Korean UI status labels. Unknown error tokens are collapsed to a generic failure; when a previous valid payload exists it explicitly distinguishes retained valid data from current refresh failure. UI-only, does not fetch or score.
   - Source Blob SHA: `b4f24d3e9bbef25a8ad462dae407ffbc61c28d07`
   - Test: `tests/w06-earnings-info-projection-status-r1.test.mjs` (Blob SHA `f74deef004ecf8124aa1404c0377405d2bdea606`; inspected only).
2. `lib/earnings-risk-calendar-display-r1.mjs` — Validates Earnings Recession R1 or fiscal E1-R4 stored history with separate as-of/financial-period endpoints, then projects a retained/UNKNOWN calendar tail without inventing a new observation. Requires the source method, history kind and last point to reconcile.
   - Source Blob SHA: `2f50c03a955ef7afaffd263c90135095c9c3a444`
   - Test: `tests/earnings-risk-calendar-display-r1.test.mjs` (Blob SHA `78aff84aeae166e76de78dc2d71ce557d5ac8cda`; inspected only).
3. `lib/economic-breadth-stored-display-r4.mjs` — Read-only verification of active B1-R5 four-factor saved score, common source date, freshness/market-session gate and final stored EMA3 point. Retired V9/V11 alternatives are not substituted; chart rows are not re-scored client-side.
   - Source Blob SHA: `8524a4998c8b0583c1823bcda17b037db0b08543`
   - Test: `tests/r4-economic-breadth-stored-display-58.test.mjs` (Blob SHA `4ee1a59432513e87c118c807040b7494d3b55a16`; inspected only).
4. `lib/economic-commodity-stored-display-r4.mjs` — Verifies active K1-R2 four-source score, source month lags, exact weighted sum and last persisted monthly chart point; blocks legacy K1 or R3 shadow methodology substitution.
   - Source Blob SHA: `6a1c17cb85b4663c70f0fad0d569aede1ccad5fb`
   - Test: `tests/r4-economic-commodity-stored-display-60.test.mjs` (Blob SHA `0479aa96aa5b1e4f76900e34d4f94621f211a4c3`; inspected only).
5. `lib/economic-consumption-stored-display-r4.mjs` — Verifies active R5/R65 stored consumption composite and exact indicator schema/weights/source availability. Also renders a narrow official-data gap explanation only under a strict PARTIAL/no-score contract; never fills the gap or invents a composite score.
   - Source Blob SHA: `d339af11e565be34b35f68d1be52ba4db8d3a74c`
   - Test: `tests/r4-economic-consumption-stored-display-54.test.mjs` (Blob SHA `742e423ebc85c79ad0fd3f329c0d0aba83ebba48`; inspected only).
6. `lib/economic-credit-calendar-display-r1.mjs` — Projects the approved CREDIT_R2 historical chart into a display calendar while preserving different headline and weekly CMDI source clocks. Never appends the current headline as a synthetic history point; retained tail is explicitly unverified.
   - Source Blob SHA: `f6e20e661951aa9dbfbc6ac0144fd155c63e7d0f`
   - Supporting test: `tests/r4-economic-credit-stored-display-52.test.mjs` (Blob SHA `ac7183d33ef818bf2aca00b2dc1f9b6fd0596822`; inspected only). Direct calendar-window test not identified.
7. `lib/economic-credit-stored-display-r4.mjs` — Verifies active CREDIT_R2 four-factor scores, exact weights, allowable freshness and source dates; returns saved trend only if no date conflicts and never recalculates component scores.
   - Source Blob SHA: `4fcf32b4f0295a4ae0e858aefe27a14d1e19d1ba`
   - Test: `tests/r4-economic-credit-stored-display-52.test.mjs` (Blob SHA `ac7183d33ef818bf2aca00b2dc1f9b6fd0596822`; inspected only).
8. `lib/economic-dollar-fx-stored-display-r4.mjs` — Verifies active Broad Dollar R54 four-factor score, shared business-day source date, source label, weighted parity and saved chart endpoint. Does not assume NYSE holiday calendars equal Federal Reserve source calendars.
   - Source Blob SHA: `4a6f4f960b99be208a36f5d0db2c5829acdc30cb`
   - Test: `tests/r4-economic-dollar-fx-stored-display-59.test.mjs` (Blob SHA `7dfe226a24c778dd9399194b1deae058a0f14107`; inspected only).

## Reuse and constraints

- Narrow generic-pattern candidates: allowlisted error-to-status mapping; exact stored-provenance/score/weight parity checks; conflict-aware dated history projection; retained-tail status separation. These are pure/read-only patterns, not approved deployable skills until separated from domain schemas and independently tested.
- Domain-bound score gates must remain attached to approved B1-R5, K1-R2, Consumption R5/R65, CREDIT_R2 and Dollar FX R54 contracts. Do not recalculate, reweight, backfill, carry forward or replace saved history in UI code.
- Earnings calendar retains distinct evaluation and financial-period time axes. UNKNOWN/retained tails must not be presented as fresh official observations.
- No common skill is approved or deployed by this static review; no provider call, DB/D1 write, publication or operational authority change was made.

## Reproducibility

| Check | Result |
|---|---:|
| New MJS paths | 8 |
| Exact path duplicates vs prior inventory | 0 |
| Source SHA double-fetch | 8/8 |
| Pinned Product tree SHA | 8/8 |
| Supporting test files inspected | 7 |
| Tests executed | 0 |

## Cumulative canonical coverage after Batch267

- Unique reviewed paths: **1,103** (Controller **292**, Product **811**).
- MJS reviewed: **1,087**; non-MJS: **16**.
- Duplicate register remains **83 paths / 98 additional occurrences**.
- MJS denominator: **3,485** (Controller 1,309 + Product 2,176).
- Comparable MJS coverage: **1,087 / 3,485 = 31.19%**; remaining **2,398 MJS**.
- Reviewed source paths are not the count of approved reusable skills or deployed skills.

Static-only. No tests, PC access, provider/network calls, DB/D1/API operations, local writes, production edits, publication, installation, workflow, schedule or configuration changes.
