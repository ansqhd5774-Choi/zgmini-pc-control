# #6869 Shared skill survey — Batch256

## Pinned source and selection proof

- Product repository: `ansqhd5774-Choi/zgmini`.
- Fixed Product commit: `584c3aec41edb91ca0b3a51c467fcddc9efa9022`.
- Fixed Product recursive tree: `ddf902ad35713fd876843f0aacd2e61fb542e91d`; 3,057 entries; `truncated=false`.
- Canonical inventory and #6869 issue-comment path references were checked before selection. Exact repository+path matches for the eight selected modules: **0**.
- Each complete selected module was independently fetched twice. Both reads returned the expected Blob SHA and matched the pinned Product tree: **8/8**. Partial/failed selected reads: **0**.
- Supporting test modules and adjacent dependencies were inspected as corroboration; they are not credited as additional newly surveyed paths in this batch.

## Eight newly reviewed Product MJS paths

| # | Product path | Pinned Blob SHA | Bytes |
|---:|---|---|---:|
| 1 | `lib/chart-time-axis-retention-r1.mjs` | `d5b0507629d8645611b4161fbade54e0799b17f1` | 1,835 |
| 2 | `lib/chart-time-window-r1.mjs` | `7513aa5dfcafff46314836e3dcaf2cd06a291576` | 5,536 |
| 3 | `lib/chart-tooltip-unique.mjs` | `41cdbbf58e718d70913351446aff5ea2133f7341` | 594 |
| 4 | `lib/iran-progress/chart-history.mjs` | `b35b8dbef21188812a0a2cfaf954b1f71143685e` | 971 |
| 5 | `lib/market-breadth/history-public-r2.mjs` | `8bcf13cd22ea8e06f305d8f626fdc65486b8d91e` | 1,897 |
| 6 | `scripts/iran-progress/score-news-input-r1.mjs` | `7d4a338d47efc441c768044191ed8f180dacc661` | 5,799 |
| 7 | `scripts/pc-writer/score-arrow-publication.mjs` | `3c93d74b1bda6e88c18e8ed5a7a544ad3d349f07` | 3,761 |
| 8 | `scripts/pc-writer/validate-asset-r10-alpaca-pit.mjs` | `5a40814b483d29e8b321ff1eee1d6af7b74278e1` | 3,370 |

## Static contract and effect review

### A. Pure or low-side-effect reusable candidates

1. **Time-axis retention and inspection**
   - `chart-time-axis-retention-r1.mjs` validates retention segments against a fixed numeric domain, constant score, source timestamp and enumerated retention kind. It converts existing chart observations to sortable rows and uses binary search to select a real observation. It refuses inspection inside a retained interval and never turns a retained value into a new observation.
   - Pure geometry/projection helper candidate. It does not fetch, persist, calculate a missing score or certify freshness.

2. **Calendar window and series projection**
   - `chart-time-window-r1.mjs` validates strict ISO calendar days or millisecond UTC instants, computes bounded day/month windows, separates foreign-series rows, invalid values, duplicate rows and conflicting timestamps, and projects observed, verified-hold, official-gap and unverified-retained states.
   - Supporting `tests/chart-time-window-retention-r1.test.mjs` exercises actual observation versus retained/null distinctions, invalid retention metadata, unchanged input arrays and renderer default compatibility.
   - Candidate for a pure display/time-series library. The caller must still own source freshness, approved status and provenance; the helper must not silently manufacture observations or grant a VERIFIED state from caller-supplied untrusted flags.

3. **Tooltip series de-duplication**
   - `chart-tooltip-unique.mjs` keeps the first finite value per original series ID after normalizing solid/dash segment suffixes. It preserves distinct IDs even when labels match and filters null/NaN/non-finite values.
   - Supporting `tests/chart-tooltip-unique.test.mjs` covers chart segment de-duplication, first finite value and unchanged input payload.
   - Pure UI utility candidate; no source, storage or network effects.

4. **Verified breadth-history selection**
   - `market-breadth/history-public-r2.mjs` derives a one-year range from the latest completed US session, accepts only daily-key snapshots within the range, rejects duplicate dates, invalid/future publication timestamps, malformed JSON, invalid source records and date/key mismatch, then returns a bounded chronological projection with constituent rows removed.
   - Supporting `tests/market-breadth-history-r2.test.mjs` verifies completed-session date handling, window inclusion, duplicate/partial/malformed exclusion and restricted output shape.
   - Read-only projection candidate, but strongly Product-specific. It depends on the existing source validator and daily key contract; it is not a general database reader or a publisher.

5. **Iran chart history**
   - `iran-progress/chart-history.mjs` maps display dates to KST and carries saved score state across a 14-day chart axis. It does not create extra observations; output labels distinguish carried values.
   - Domain-only display helper. Keep event dates, model dates, and actual collected observations separate; do not market it as a generic chronology or evidence-authoring skill.

### B. Domain and authority constrained

6. **Iran news scoring input sync**
   - `score-news-input-r1.mjs` validates R26 cache age/schema/size, allowlisted source host, original title, canonical URL hash, publication instant and existing metadata receipts. It holds URL revisions and older backlog rather than rewriting prior score history; freshness is PARTIAL when discovery-verification evidence is missing.
   - Dry-run returns a plan without writing. `dryRun:false` opens a local SQLite transaction and writes news metadata/provenance/checkpoint rows; it does not fetch, translate or publish news.
   - Supporting `tests/iran-score-news-input-r1.test.mjs` checks one-time ingestion, idempotent replay, older/revised URL holds, source allowlist, freshness separation, transaction rollback and no invented dates.
   - Product-specific local-ingestion candidate only. No standalone scheduling, network discovery, translation, public publication or expanded rights.

7. **Score-arrow publication**
   - `score-arrow-publication.mjs` reads current public score snapshots, produces a per-partition next state, performs conditional D1 mutation and exact readback. Core aggregation selects only confirmed public outputs and uses stored timestamps/method metadata.
   - Supporting `tests/score-arrow-24h.test.mjs` covers 24-hour visibility, partition isolation, change timestamps, confirmed-output selection, API read failure handling and write rejection at the public API.
   - This code has remote query/write effects. It must remain inside existing PC-writer, lease, authorization, D1 and readback contracts; never expose as an arbitrary shared skill or bypass its caller.

8. **Asset R10 Alpaca PIT validator**
   - `validate-asset-r10-alpaca-pit.mjs` reads local PC-writer data files, checks price-window availability and quarantines, computes overlap/comparison and PIT coverage rows, then writes a local validation report. Its own report states `providerRequests:0` and `originalMutation:false`.
   - Supporting tests `asset-r10-breadth-contract`, `asset-r10-breadth-quarter-maturity-r1`, and `asset-r10-pit-identity-audit-r1` reinforce PIT date/membership guards and the explicit “research only / not promotable” boundary.
   - Domain-specific local validator; report-file write and sensitive universe logic prohibit general-purpose execution exposure. No external provider access or original production data mutation was performed in this survey.

## Reuse classification

| Classification | Candidates / boundary |
|---|---|
| Pure shared utility candidates | Chart time-axis retention; bounded calendar windows/series projection; tooltip de-duplication |
| Read-only domain projection candidate | Verified US breadth-history selection |
| Product display-only utility | Iran progress KST/14-day chart carry-forward |
| Local domain write, not a general skill | Iran news scoring input sync |
| Remote D1 mutation, not a general skill | Score-arrow publication |
| Local report write, not a general skill | Asset R10 Alpaca PIT validation |

These findings are static candidates only. The source paths were not executed, the supporting tests were not run, and no operational adoption or installation is approved. Candidate promotion requires review of every caller, parameter provenance, source trust, authority owner, effect boundary, retry/readback and negative-case evidence.

## Cumulative canonical accounting after Batch256

- Prior canonical unique paths: **1,007** (Controller 292 / Product 715).
- New unique Product MJS paths in Batch256: **8**.
- Exact-path duplicates in this batch: **0**.
- Canonical unique paths: **1,015** (Controller **292** / Product **723**).
- Extension breakdown: MJS **999**, non-MJS **16** (CMD 12 / TS 3 / TSX 1).
- MJS-only denominator: **3,485** (Controller 1,309 + Product 2,176); both pinned trees are complete and `truncated=false`.
- Comparable MJS survey coverage: **999/3,485 = 28.67%**; MJS paths remaining: **2,486**.
- Duplicate-path reconciliation remains 83 repeated paths / 98 extra occurrences; Batch256 adds no duplicate.

## Boundaries

Static source/test review only. Tests were not executed. No PC access, provider/API/network requests, DB/D1 operations, publication, production edits, installation, workflow changes, scheduling or operational execution. The inventory is a source-path review register, not an approved skill catalogue.
