# Batch278 — Product MJS 자산 8개 정적 조사

- Fixed Product source: `ansqhd5774-Choi/zgmini@584c3aec41edb91ca0b3a51c467fcddc9efa9022`; recursive tree SHA `ddf902ad35713fd876843f0aacd2e61fb542e91d`; 3,057 entries, `truncated=false`.
- Starting canonical inventory: B75–B277, Blob SHA `2470405ce5405c73cfc211cd006c83d5881f4b51`; exact `repository + path` exclusion applied before selection. Test files excluded from product-library candidates.
- Selected 8 Product library `.mjs` paths absent from all 1,183 prior canonical records. Exact-path duplicates: **0**.
- Each source fetched twice from the same pinned Product commit. Blob SHA repeatability **8/8**; each source SHA equals its pinned recursive-tree entry SHA **8/8**.
- Eight directly corresponding test files inspected statically; **no tests executed**. Tests cover Iran R1 reference flow; DeltaScreener parser; 283-input inventory and display; ER1 forecast bridge and saved adapter; FHS R3 public contract; private issuer alias coverage.

## Selected assets

1. `lib/iran-progress/reference-flow-r1.mjs` — Headline-quote candidate classifier and domain-weighted retrospective reference index. Requires exact source text quote, a publication date and asserted claim; rejects negation/proposals and mixed rules, deduplicates events, limits same rule to once per date, and carries prior valid output on collection failure. Explicitly probability=false and officialPeaceDetermination=false.
   - Source Blob SHA: `16e821911ee3951f4a403264889a80c5a336ab46`
   - Test: `tests/iran-reference-flow-r1.test.mjs` (Blob SHA `9b2447767c8d370792d279150423ffbbcf6b2a5f`; inspected only).
2. `lib/market-calendar-deltascreener-snapshot.mjs` — Offline parser for the dated 2026-11-03 DeltaScreener CSV, pinned upload SHA, US-listed exchange allowlist, duplicate ticker conflict detection and R44 market-cap grade derivation. Full profiles/market-cap values are private PC inputs; only derived grade/count contract may leave through the separate publisher. No CSV was fetched or parsed in this batch.
   - Source Blob SHA: `56e8cb8787865b699de17530e529f912843e30e8`
   - Test: `tests/market-calendar-deltascreener-snapshot.test.mjs` (Blob SHA `efb287f97f72d04e08497efe2982add8e4ecaa62`; inspected only).
3. `lib/market-calendar-economic-input-display.mjs` — Public counts-only projection for 283 economic model inputs: 186 official-calendar-eligible links and 97 date-ineligible/non-release inputs. Uses existing stored BLS/BEA/Census/Fed release events; a PARTIAL feed yields only a lower-bound display and unavailable/failed feed returns null, not inferred missing releases.
   - Source Blob SHA: `68c9464e3e18db42649c69be6c38d90e31dbe3fc`
   - Test: `tests/market-calendar-economic-input-display.test.mjs` (Blob SHA `52010cde7679051abe7a66d9945f5db549e9bc4b`; inspected only).
4. `lib/market-calendar-economic-input-index.mjs` — Fixed 283-key unique economic source manifest, deduplicated from 293 domain appearances, with pinned manifest SHA and explicit provider/geography/kind/domain identity. It is a census contract, not an active PC runtime inventory or authorization to change provider/formula contracts.
   - Source Blob SHA: `0509d9c80928862a421f9477228342c9d0f3ebaa`
   - Test: `tests/market-calendar-economic-input-283.test.mjs` (Blob SHA `db8be7891efd709917986d7b91dc4e4925df2203`; inspected only).
5. `lib/market-calendar-er1-forecast-publish-bridge.mjs` — Pure monthly preparation from all 30/31 saved daily snapshots, strict estimate-only scoring/public schema, body digest and local stage readback. D1 publication is a separate explicit-B-only call with approved body SHA, exact per-month key and verified/already-matched readback result; this coordinator has write capability only through caller-supplied effects. No stage or D1 effect was invoked.
   - Source Blob SHA: `8432652c695c26c7b531216fcb8a56c393ac4028`
   - Test: `tests/market-calendar-er1-forecast-publish-bridge.test.mjs` (Blob SHA `8e28fc0a2445a9341ad8ea8e9046f24098244bf9`; inspected only).
6. `lib/market-calendar-er1-forecast-saved-adapter.mjs` — Offline adapter from caller-supplied PC-saved calendar snapshots; validates NY/UTC as-of cutoffs, bounded symbol/date rows and lossless numeric metric strings, handles same-instant conflicts without inventing order, aliases share classes at issuer level and chooses upcoming estimate-only inputs. No provider, DB, file or network I/O.
   - Source Blob SHA: `7337fd983e1d62050e8a79b9be44a99ddc363094`
   - Test: `tests/market-calendar-er1-forecast-saved-adapter.test.mjs` (Blob SHA `23bc20e14bf8d4105867607d1a858b947b858bbb`; inspected only).
7. `lib/market-calendar-fhs-r3-public.mjs` — Converts private provisional FHS-R3 results to a narrow annual snapshot containing ticker, grade, score and source date only. Requires all sector/cash/filing verification flags to remain false and publishReady=false in private inputs; excludes SEC financials and sensitive risk fields from public output. Public snapshot is still explicitly PROVISIONAL.
   - Source Blob SHA: `793ea5e5d44c39d9db81eb70213e352386c4da73`
   - Test: `tests/market-calendar-fhs-r3-public.test.mjs` (Blob SHA `cb097036fa5484ca6e237e19903207b6d69dea1f`; inspected only).
8. `lib/market-calendar-issuer-alias-coverage.mjs` — PC-private report of missing Korean aliases among already-scored high-star issuers. Uses saved future calendar names and public score tickers, detects mismatched/unregistered issuer naming, bounds output to 1,000 candidates and makes zero provider requests. Issuer names/candidates must not be exposed in public score/D1/visitor GET.
   - Source Blob SHA: `6a89ff80319eb322bcdbdcf927d4537c0e52fdfa`
   - Test: `tests/market-calendar-issuer-alias-coverage.test.mjs` (Blob SHA `aff816db1d3bf04ab19ffb19c53cea9f35a43bc0`; inspected only).

## Reuse and constraints

- Narrow candidates: exact quote/source binding and dedupe; pinned offline CSV parser with duplicate conflict rejection; counts-only projection with partial-feed lower bounds; manifest SHA census; snapshot completeness/body digest/readback handshake; conflict-aware same-instant metrics; public allowlist projection; private alias coverage reporting.
- Iran R1 remains a publication-date headline index, not event truth, calibrated probability or official peace determination.
- DeltaScreener raw CSV/profiles/market-cap USD stay PC-private; only separately authorized grade/count output can be exposed.
- Economic input inventory is a static model-input census. 283 model input keys are not 283 scheduled official release events, and the 97 non-release inputs must not be treated as missing calendar events.
- ER1 forecast remains estimate-only and uses only already saved days. Publishing requires a separate explicit B authorization and verified stage/D1 readback; no publication was run.
- FHS R3 remains provisional/unverified. Issuer-alias coverage contains private issuer names and cannot enter public output.
- No common skill is approved or deployed by this static review. No CSV download, forecast scoring, stage, B authorization, D1 write, provider call, PC access or publication occurred.

## Reproducibility

| Check | Result |
|---|---:|
| New MJS paths | 8 |
| Exact path duplicates vs prior inventory | 0 |
| Source SHA double-fetch | 8/8 |
| Pinned Product tree SHA | 8/8 |
| Supporting test files inspected | 8 |
| Tests executed | 0 |

## Cumulative canonical coverage after Batch278

- Unique reviewed paths: **1,191** (Controller **292**, Product **899**).
- MJS reviewed: **1,175**; non-MJS: **16**.
- Duplicate register remains **83 paths / 98 additional occurrences**.
- MJS denominator: **3,485** (Controller 1,309 + Product 2,176).
- Comparable MJS coverage: **1,175 / 3,485 = 33.72%**; remaining **2,310 MJS**.
- Reviewed source paths are not the count of approved reusable skills or deployed skills.

Static-only. No tests, DeltaScreener CSV download, forecast scoring/staging/publication, D1 writes, provider/network calls, PC access, local writes, production edits, workflow, schedule or configuration changes.
