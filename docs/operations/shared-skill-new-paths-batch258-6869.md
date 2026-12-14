# #6869 Shared skill survey — Batch258

## Pinned source and selection proof

- Product repository: `ansqhd5774-Choi/zgmini`.
- Fixed Product commit: `584c3aec41edb91ca0b3a51c467fcddc9efa9022`.
- Fixed Product recursive tree: `ddf902ad35713fd876843f0aacd2e61fb542e91d`; 3,057 entries; `truncated=false`.
- Before selection, paths were compared against the canonical inventory and all #6869 issue-comment path references. Eight selected repository+path keys are new; exact-path duplicates: **0**.
- Each full source was fetched twice. Both fetches matched the expected Blob SHA and pinned Product tree: **8/8**. Supporting tests/call sites were inspected but are not separately credited as newly reviewed paths.
- All review in this batch is static. No test was executed.

## Eight newly reviewed Product MJS paths

| # | Product path | Fixed Blob SHA | Bytes |
|---:|---|---|---:|
| 1 | `lib/cnn-observed-history-r1.mjs` | `8fa9618d77c52f105702de80c9802c3f3dab46ad` | 4,058 |
| 2 | `lib/cnn-current-session-history-r4.mjs` | `98663c4127c926edbbdca4acda71c6a4fbb41a96` | 3,782 |
| 3 | `lib/us-market-inspection-r1.mjs` | `2202ebeb97a4557eb43f281a6245b0153a0223ef` | 2,333 |
| 4 | `lib/market-calendar-cftc-time.mjs` | `bb6d8f9179dea0c765ba05346d4a381f75c93151` | 1,184 |
| 5 | `lib/market-calendar-issuer-timing.mjs` | `9103105d45f757e0387b4d5f9bf7155af36261a9` | 1,179 |
| 6 | `lib/market-calendar-source-classifier.mjs` | `3cbebb65f7c4268b20664513f106ac6b52db0d10` | 3,140 |
| 7 | `lib/market-calendar-source-links.mjs` | `eafbf1515c632b71224e009180336f77db2919ae` | 5,135 |
| 8 | `lib/market-calendar-taxonomy-public.mjs` | `e8b853b4fa60ba5da39751e400ea846ecc91026b` | 3,144 |

## Static behavior and effect review

1. **CNN observed-history sidecar merge — bounded pure data transformation**
   - Validates finite 0–100 observations, future timestamp tolerance, and monotonic source observation time. Merges true observed points only, deduplicates timestamps, retains actual zero scores, computes daily first/last/low/high from observed samples, and bounds intraday history to 1,200 points / recent 8 days and daily ranges to 370 days.
   - It does not create OHLC bars, infer missing samples, backfill gaps, fetch provider data or write storage itself. Its return value is intended for the caller's existing feed-storage path.
   - Supporting `cnn-observed-history-r1.test.mjs` checks dip/rebound preservation, no repeated synthetic samples, expiry, legacy seeding, invalid/future/regressing observations and injected refresh-store integration. The test does not imply a live provider call in this survey.

2. **CNN current-session history — pure source-day projection**
   - Uses the IANA `America/New_York` zone to identify the current source-observation day; rejects impossible calendar dates that JavaScript parsing could normalize. Filters source observations to the current NY day only.
   - PC `checkedAt` timestamps are verification events, not CNN observations. They are accepted only if both check and source observation are on the active NY day and check time is not earlier than source time; at least two verified checks are required before using checks as supplemental plotted points. Actual source points take precedence at timestamp collisions.
   - Supporting `cnn-current-session-history-r4.test.mjs` covers prior-week/next-session exclusion, UTC midnight while NY day is unchanged, genuine zero values, invalid timestamps, source-vs-check time separation and no synthetic line creation.

3. **US market inspection selector — pure historical lookup**
   - Builds per-market date indexes from validated scores. Uses the exact New York market calendar date first; for a closed date it can reference only the immediately preceding scheduled market session for the non-USA comparison series. It does not skip a missing session, look ahead, or replace an actual single-market inspection point with a stale proxy.
   - Supporting `us-market-inspection-r1.test.mjs` verifies exact history, zero and null behavior, weekends/Thanksgiving, preceding session, and no-look-ahead/fallback leakage.
   - This is a US-market domain projection, not a source loader or trading signal.

4. **CFTC COT release time — pure timezone rule**
   - Validates an actual ISO calendar date and derives 15:30 America/New_York as UTC, testing the IANA timezone clock for that date rather than hardcoding a daylight-saving transition rule.
   - It does not fetch or parse CFTC data. The parser/retry integration has a separate test; no direct dedicated test for this tiny helper was found during review.
   - Useful as a bounded timezone helper, but schedule assumptions must stay explicitly tied to the official CFTC COT release calendar.

5. **Issuer IR timing — static, time-bound source evidence**
   - Contains two specific issuer-notice entries for FDS and MU on 2026-12-17, with release, presentation and call times represented separately. Lookup is an exact ticker/date match and makes no provider request.
   - This is not a reusable general skill: it is dated Product data tied to individual issuer IR notices. Null release times must not be inferred from presentation/call times. Data needs renewal and source re-verification before being relied on for a later schedule.

6. **Economic model-input source classifier — pure fail-closed mapping**
   - Maps known providers and source IDs to existing official-release IDs, prefix associations, market-daily/cadence policy or unscheduled classifications. Unknown providers and unmapped IDs throw rather than inventing event dates.
   - Reusable pattern: explicit allowlisted source classification and fail-closed mapping. The actual mapping table is ZGMINI economic-domain policy and must not be generalized or loosened without source-owner approval.

7. **Economic source-link registry and freshness coverage — pure contract / projection**
   - Normalizes provider/source/geography keys, validates input origin and eligibility, enforces official-release link presence, rejects semantic conflicts in duplicate source rows, and returns occurrence/unique counts by eligibility and origin.
   - Coverage is count-only: distinguishes a stored official event from a source whose READY checkedAt is fresh within 48 hours. It does not create events or contact providers; dates are not conflated with recent source checks.
   - Supporting `market-calendar-source-links-283.test.mjs` checks 1:N and many-to-one mapping, no synthetic events, freshness vs stored evidence, semantic conflict, invalid IDs and no raw identifiers in counts.
   - Candidate for a read-only registry pattern, but policy mapping, clock injection and source READY semantics belong to existing domain owners.

8. **Public market-calendar taxonomy — constrained licensed projection**
   - Produces sector/industry labels only for the eligible stored cohort. Requires the expected month, exact source-as-of value and attribution/credit URL; rejects unsafe labels, malformed ticker keys, unexpected fields or invalid counts. It omits market cap, prices, raw CSV and financial grades. SEC taxonomy can be merged as a fallback/precedence source.
   - Supporting `market-calendar-taxonomy-public.test.mjs`, `market-calendar-sec-taxonomy.test.mjs`, `market-calendar-taxonomy-display.test.mjs` and Korean taxonomy presentation tests cover cohort eligibility, license/credit preservation, invalid labels/identities, no financial metric leakage and UI projection.
   - This is a licensed, Product-specific publication-shape contract, not a generic data-publication permission. Source license, credit, exact cohort and public-field allowlist remain mandatory.

## Reuse classification

| Classification | Result |
|---|---|
| Pure general-purpose candidates | Bounded observation merge with no interpolation; strict IANA timezone conversion / NY-day selection |
| Pure domain projection candidates | US market inspection selector; CFTC 15:30 NY-time resolver |
| Fail-closed governance pattern | Economic source-ID classifier and source-link/freshness registry |
| Product/license-specific | Market-calendar taxonomy projection |
| Explicitly not generic/shared execution skills | Static issuer IR timing rows; any caller-controlled feed persistence, provider fetch, public publication or schedule automation |

The source classifier and source registry can be considered for reusable validation libraries, but their data mappings are ZGMINI policy, not globally authoritative facts. The CNN observation helper is pure, while the caller retains permission to persist its output. No storage/public-feed operation is authorized by this research entry.

## Cumulative canonical accounting after Batch258

- Prior unique paths: **1,023** (Controller 292 / Product 731).
- New unique Product MJS paths in Batch258: **8**; exact duplicates: **0**.
- Canonical unique paths: **1,031** (Controller **292** / Product **739**).
- MJS: **1,015**; non-MJS: **16** (CMD12 / TS3 / TSX1).
- MJS denominator: **3,485** (Controller 1,309 + Product 2,176), independently verified from complete fixed trees.
- Comparable MJS survey coverage: **1,015/3,485 = 29.13%**; remaining **2,470 MJS**.
- Duplicate-path reconciliation remains 83 paths / 98 extra occurrences; Batch258 adds none.

## Boundaries

Static source/test/call-site review only. Tests were inspected but not executed. No PC access, provider/network/API/D1/DB operations, persistence, publication, local writes, production edits, installation, workflow/configuration/schedule changes or operational execution. This inventory counts reviewed source paths, not skills approved or deployed.
