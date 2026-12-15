# Batch268 — Product MJS 자산 8개 정적 조사

- Fixed Product source: `ansqhd5774-Choi/zgmini@584c3aec41edb91ca0b3a51c467fcddc9efa9022`; recursive tree SHA `ddf902ad35713fd876843f0aacd2e61fb542e91d`; 3,057 entries, `truncated=false`.
- Starting canonical inventory: B75–B267, Blob SHA `7caa6dcf60954ed1a4bc58b6b96bd6c099782fbc`; exact `repository + path` exclusion applied before selection.
- Selected 8 Product `.mjs` paths absent from all 1,103 prior canonical records. Exact-path duplicates: **0**.
- Each source fetched twice from the same pinned Product commit. Blob SHA repeatability **8/8**; each source SHA equals its pinned recursive-tree entry SHA **8/8**.
- Eight supporting test files inspected statically; **no tests executed**. Direct R4 tests cover the seven individual economic display validators; a dedicated calendar-ready test covers the four-domain calendar adapter. Cross-domain calendar inclusion remains limited to exactly Growth, Earnings, Liquidity and Fund Flows.

## Selected assets

1. `lib/economic-earnings-stored-display-r4.mjs` — Validates published E1-R4/E1-R5 quarterly period, exact four- or thirteen-factor identity, approved weights and saved chart endpoint. UI-only; does not promote candidate observations or recalculate scores.
   - Source Blob SHA: `fcddd0132d2a730a658f7f161bbf8a22a5fc74e5`
   - Test: `tests/r4-economic-earnings-stored-display-55.test.mjs` (Blob SHA `f3ca9b1e7dcc0766f24097aee934a7b5303432d5`; inspected only).
2. `lib/economic-employment-stored-display-r4.mjs` — Verifies four-factor Employment R54 component identity/weights and source observation dates; permits older composite form only with exact R54 interpretation fingerprint. Preserves differing weekly/daily source clocks and does not force chart endpoint to as-of.
   - Source Blob SHA: `ba11afa0a2e52314f2e14a3a5574fc4e41e62dd7`
   - Test: `tests/r4-economic-employment-stored-display-50.test.mjs` (Blob SHA `8a9dac9c4964eecef05c71a4bfe6769aab9bf7d0`; inspected only).
3. `lib/economic-fund-flow-stored-display-r4.mjs` — Validates monthly SEC registered-fund R54 factors, official factor sources, four approved weights and observation month; rejects conflicting chart rows and never treats retrieval time as observation date.
   - Source Blob SHA: `826f98c9062f48ff04a62cccc295f6ac36967764`
   - Test: `tests/r4-economic-fund-flow-stored-display-57.test.mjs` (Blob SHA `2f2b360951923f2d6be2282fd8b941c75b37fc59`; inspected only).
4. `lib/economic-growth-stored-display-r4.mjs` — Validates the 24/24 G16 Growth R2 feature contract, approved weights, source/availability deadlines and score parity. Separately verifies current-vintage daily backcast and actual stored history; backcast is explicitly not PIT and remains separate from actual score history.
   - Source Blob SHA: `0a6b3b9bc09f7ce6dd4848fdddcf07e0b626a720`
   - Test: `tests/r4-economic-growth-stored-display-53.test.mjs` (Blob SHA `1fb569fd847837eaad91bc27a38bbc7cd58c3a72`; inspected only).
5. `lib/economic-inflation-stored-display-r4.mjs` — Verifies approved legacy four-factor or Inflation30 score identity, no missing factors, exact weighted parity and saved same-as-of trend; optional observation-period backcast is a distinct current-vintage non-PIT projection.
   - Source Blob SHA: `e5958f5dc44eb677cd156e7387de162937094458`
   - Test: `tests/r4-economic-inflation-stored-display-49.test.mjs` (Blob SHA `b9f75cf69cb60e239c05962296f7e3051007dfb3`; inspected only).
6. `lib/economic-liquidity-stored-display-r4.mjs` — Validates the active six-factor D3 stored headline using four visible source rows plus the separately published six-factor diagnostic parity. Does not re-normalize the four display rows into a false six-factor score; chart preserves missing gaps.
   - Source Blob SHA: `a9864311f950e29c102306dd20a76264986ff4f9`
   - Test: `tests/r4-economic-liquidity-stored-display-56.test.mjs` (Blob SHA `6b88ea2078e134dea76b7f26798628eb26fc0c40`; inspected only).
7. `lib/economic-rate-stored-display-r4.mjs` — Validates active RATE R3 four-component display, policy-target absence exception and score contract without manufacturing a missing policy score; saved chart endpoint cannot be called current unless it matches as-of headline.
   - Source Blob SHA: `41e726c38154d0e5b2ac6ead1c179ba3e1ba8d8c`
   - Test: `tests/r4-economic-rate-stored-display-51.test.mjs` (Blob SHA `b790b3588717a4bdb588564efc60a6cbdf22a99d`; inspected only).
8. `lib/economic-ready-calendar-display-r1.mjs` — Calendar-only composition adapter for exactly four ready groups (Growth, Earnings, Liquidity, Fund Flows). Delegates to each domain's existing score/chart validators and preserves UNKNOWN/SOURCE_FAILED retained tails; explicitly excludes other economic domains.
   - Source Blob SHA: `ba60c4c80d8eda8bce4a3667c68eaf5ded6b2266`
   - Test: `tests/economic-ready-calendar-display-r1.test.mjs` (Blob SHA `5758bd9b3cb5e58659872ddf29d1b4af3610e328`; inspected only).

## Reuse and constraints

- Narrow reusable patterns: score/weight parity check shape; conflict-aware dated history projection; source-observation versus retrieval/as-of clock separation; explicit current-vintage/backcast separation; fail-closed display contract composition.
- These are candidates for isolated pure helpers only. Factor identities, weights, freshness windows, rights/source attribution and methodology version gates remain owned by their respective R4/R2/R3/R54 contracts.
- Calendar adapter must not widen beyond the four declared groups without new explicit domain adapters/tests. A retained UNKNOWN or SOURCE_FAILED tail is not an official release or newly observed score.
- No common skill is approved or deployed by this static review. No provider call, PC access, DB/D1 write, score write, publication or operational authority change was made.

## Reproducibility

| Check | Result |
|---|---:|
| New MJS paths | 8 |
| Exact path duplicates vs prior inventory | 0 |
| Source SHA double-fetch | 8/8 |
| Pinned Product tree SHA | 8/8 |
| Supporting test files inspected | 8 |
| Tests executed | 0 |

## Cumulative canonical coverage after Batch268

- Unique reviewed paths: **1,111** (Controller **292**, Product **819**).
- MJS reviewed: **1,095**; non-MJS: **16**.
- Duplicate register remains **83 paths / 98 additional occurrences**.
- MJS denominator: **3,485** (Controller 1,309 + Product 2,176).
- Comparable MJS coverage: **1,095 / 3,485 = 31.42%**; remaining **2,390 MJS**.
- Reviewed source paths are not the count of approved reusable skills or deployed skills.

Static-only. No tests, PC access, provider/network calls, DB/D1/API operations, local writes, production edits, publication, installation, workflow, schedule or configuration changes.
