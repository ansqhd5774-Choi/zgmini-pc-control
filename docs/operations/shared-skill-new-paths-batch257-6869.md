# #6869 Shared skill survey — Batch257

## Pinned source and selection proof

- Product repository: `ansqhd5774-Choi/zgmini`.
- Fixed Product commit: `584c3aec41edb91ca0b3a51c467fcddc9efa9022`.
- Fixed Product recursive tree: `ddf902ad35713fd876843f0aacd2e61fb542e91d`; 3,057 entries; `truncated=false`.
- Existing canonical inventory and all #6869 issue-comment references were checked first. The eight selected repository+path keys are new and exact-match duplicates are **0**.
- Each selected full source was fetched twice. Both reads matched the expected Blob SHA and fixed Product tree: **8/8**. Supporting caller/test references were reviewed as corroboration, not added to the batch numerator.
- This is static review only; no tests were executed.

## Eight newly reviewed paths

| # | Product path | Fixed Blob SHA | Bytes |
|---:|---|---|---:|
| 1 | `lib/calendar-score-display-window-r1.mjs` | `d201b86e993aad1e283da720ee448fe2c71885c0` | 3,234 |
| 2 | `lib/cnn-tooltip-calendar-date-r1.mjs` | `d7fefe8038716e042673c1f4b4f6733c86f25fdd` | 1,005 |
| 3 | `lib/economic-score-trend-date.mjs` | `b6bc8bdc00839cd5d9c08847e60e4bc79ac93e1a` | 417 |
| 4 | `lib/market-calendar-cross-source-dedupe.mjs` | `68b2715c74b5a2b48b8e421383f0157df80c79da` | 1,433 |
| 5 | `lib/market-calendar-importance-toggle.mjs` | `0107e7f568b60366bd4c0ab18dbf902330690be5` | 542 |
| 6 | `lib/market-calendar-importance.mjs` | `01493952fa48dc37e833a9c7ac4d6789e2ead26e` | 1,350 |
| 7 | `lib/company-history-display.mjs` | `22fbabb19bd247e1c834dea9872b6c690199ea5a` | 1,119 |
| 8 | `lib/public-feed-cache.mjs` | `52ef36080991d58c2d77b3f525d6586723962b41` | 947 |

## Static behavior, callers and reuse assessment

1. **Calendar score display projection — constrained reusable pattern**
   - Builds a display-only window from verified series supplied by an adapter; maps observed points, missing periods, retention segments and period deltas. It delegates to the previously inspected strict chart-window module.
   - Caller review found use in Recession, Supply, Credit, Asset Bubble and Earnings stored-display adapters. The adapters supply the source status/effective data.
   - The helper itself does not fetch or persist, but a caller-supplied state such as `NO_NEW_RELEASE` affects retention classification. Freshness and provenance remain caller obligations; never let untrusted input self-certify verification.

2. **CNN US tooltip calendar date — pure formatting**
   - Preserves a valid date-only historical observation as published; converts timestamp inputs to the America/New_York market calendar day. Invalid date/type returns a neutral placeholder.
   - Used by USA fear/greed chart and market hover-axis presentation. Supporting `cnn-us-tooltip-calendar-date-r1.test.mjs` covers EST/EDT midnight crossings, date-only preservation and invalid dates.
   - General timezone/date formatting candidate with explicit zone semantics; not a market-data source or clock correction.

3. **Economic score trend date guard — pure validation**
   - Accepts only strict `YYYY-MM-DD` and rejects impossible calendar days rather than relying on JavaScript date normalization.
   - Used by Economic detail panel before admitting score trend points. Supporting `economic-score-trend-calendar-day-r62.test.mjs` checks leap days, month edges, invalid formats and preservation of null/zero gaps.
   - Broadly reusable strict date predicate, but callers still define what an observation means and must preserve missing points.

4. **BEA/Census cross-source display de-duplication — exact domain pair**
   - Collapses only the same-day, same-report-period U.S. International Trade in Goods and Services release when source-specific ID, title and source match. Prefers BEA for an exact BEA/Census pair; preserves unmatched Census rows and other release periods.
   - Called at Market Calendar display merge. Supporting `market-calendar-r41-cross-source-dedupe.test.mjs` checks exact pair, distinct period/date, unrelated Census rows and spoofed metadata; no array mutation.
   - Reusable algorithm shape is exact-key de-duplication, but this implementation and source contract are market-calendar/BEA/Census-specific. It is presentation-only and does not delete stored records.

5. **Importance multi-select state transition — pure UI reducer**
   - Validates only levels 1/2/3; independently toggles a selected level; `null` means all and deselecting the final level restores `null`.
   - Used by Market Calendar star-filter controls. Supporting `market-calendar-r36-multiselect.test.mjs` exercises the complete toggle sequence and verifies default-all behavior.
   - Small deterministic UI-state helper candidate; no persistence or event sourcing.

6. **Release importance ranking — domain editorial taxonomy**
   - Maps known economic release IDs/title phrases to deterministic 1/2/3 expected-impact labels; GDP revision tiers are distinguished. The value is editorial expected impact, not observed market reaction. Also filters rows for an exact selected date.
   - Used by Market Calendar client. Supporting `market-calendar-importance-r1.test.mjs` checks known and fallback labels, selected-day behavior and UI integration.
   - Reuse only with explicit ownership of the ZGMINI editorial taxonomy. Do not generalize it as objective event truth or market reaction.

7. **Company-history fiscal labels and SEC filing URL — company-domain display**
   - Resolves reported fiscal-period metadata where present, otherwise uses validated fiscal-calendar behavior; supports point/annual/quarter labels. SEC filing URL builder accepts only 10-digit CIK and accession-number shape.
   - Used by company financial history view. Supporting `company-detail-route.test.mjs` exercises non-December fiscal calendars and expected SEC archive URL construction.
   - Pure display/link helper; it does not make an SEC request. Preserve upstream verified company identity and do not infer issuer identity from ticker alone.

8. **Public feed GET cache — bounded server-response utility candidate**
   - Uses per-instance in-memory TTL, coalesces concurrent in-flight loads, caches successful responses only, does not cache failures, preserves response body/status/headers, and applies `X-Robots-Tag: noindex` plus browser `Cache-Control: no-store`.
   - Supporting `public-feed-cache.test.mjs` checks concurrency coalescing, TTL boundary, unchanged observation date, and repeated failure behavior.
   - General cache wrapper candidate, but `load` is caller-supplied and may have network/effects. Do not treat this helper as a network client or use it without explicit public/non-personalized feed scope, response-size bound and caller-owned timeout/retry policy.

## Reuse classification

| Classification | Result |
|---|---|
| Pure utility candidates | Strict calendar-day validation; US-zone calendar-date formatting; deterministic multi-select reducer |
| Bounded presentation candidates | Verified-series calendar projection; company fiscal label / URL formatting |
| Contract-specific display candidate | Exact BEA/Census trade-release duplicate collapse; ZGMINI release-impact taxonomy |
| Controlled server helper | In-memory public-feed cache wrapper (load callback remains authority-bearing) |

No selected path is an approved operational operation yet. Any future promotion needs caller-by-caller review, versioned input/output schemas, source and freshness responsibility, timeout/failure behavior and negative evidence. Do not transfer caller authority to a skill wrapper.

## Cumulative canonical accounting after Batch257

- Prior unique inventory: **1,015** (Controller 292 / Product 723).
- Batch257 unique Product MJS paths: **8**; exact duplicates: **0**.
- Canonical unique paths: **1,023** (Controller **292** / Product **731**).
- MJS: **1,007**; non-MJS: **16** (CMD12 / TS3 / TSX1).
- MJS denominator: **3,485** (Controller 1,309 + Product 2,176), independently verified from complete pinned trees.
- Comparable MJS survey coverage: **1,007/3,485 = 28.89%**; remaining **2,478 MJS**.
- Duplicate reconciliation stays at 83 repeated paths / 98 additional occurrences; Batch257 adds none.

## Boundaries

Static review only. Supporting tests were inspected but not run. No PC access, provider/network/API/D1/DB operations, publication, local writes, production edits, installation, workflow/configuration/schedule change, or operational execution. The canonical inventory counts reviewed source paths, not approved shared skills.
