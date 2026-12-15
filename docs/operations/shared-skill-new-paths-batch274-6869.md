# Batch274 — Product MJS 자산 8개 정적 조사

- Fixed Product source: `ansqhd5774-Choi/zgmini@584c3aec41edb91ca0b3a51c467fcddc9efa9022`; recursive tree SHA `ddf902ad35713fd876843f0aacd2e61fb542e91d`; 3,057 entries, `truncated=false`.
- Starting canonical inventory: B75–B273, Blob SHA `8c64a52adc767ed1d0b76b4b755a0080d5f59191`; exact `repository + path` exclusion applied before selection.
- Selected 8 Product `.mjs` paths absent from all 1,151 prior canonical records. Exact-path duplicates: **0**.
- Each source fetched twice from the same pinned Product commit. Blob SHA repeatability **8/8**; each source SHA equals its pinned recursive-tree entry SHA **8/8**.
- Seven supporting test files inspected statically; **no tests executed**. Direct tests cover news analysis public contract, news display, metadata-card integration, off-topic exclusion, source-rights gate and R4 observed anchors. No direct isolated tests were found for maritime R4 shadow or news UI pagination helper; related R4 reality crosscheck/news display tests are supporting context only.

## Selected assets

1. `lib/iran-progress/maritime-official-r4.mjs` — Pure R4 shadow estimate for Hormuz/Red Sea using 28-day deduplicated incident evidence and verified official restriction states. It explicitly excludes AIS/traffic/PortWatch inputs and is unapproved; no collection calls.
   - Source Blob SHA: `b2600c9955304e5ac5fb977ead4af9d84999efa0`
   - Direct test: not located in reviewed pinned test tree.
2. `lib/iran-progress/news-analysis-public-r1.mjs` — Validates separately stored AI-assisted provisional summaries/interpretations. Binds article ID to SHA-256 source URL, restricts article hosts, Korean text lengths, evidence URLs and timestamps; does not alter score or authoritative R41 metadata.
   - Source Blob SHA: `cfec57fa42ffe19890d19e5e9312a6d50b5a57fd`
   - Test: `tests/iran-news-analysis-public-r1.test.mjs` (Blob SHA `cd1821cb702abff49f59d113beb77497c15dc710`; inspected only).
3. `lib/iran-progress/news-display-r1.mjs` — Rights-gated 14-day KST news snapshot and reader. Enforces source-specific rights validation, URL/timestamp checks, duplicate exclusion and bounded retention; its GOV.UK path is separate from the other publisher rights contract.
   - Source Blob SHA: `5a3be7b6c386c19917401c134283c6ad427aa036`
   - Test: `tests/iran-news-display-r1.test.mjs` (Blob SHA `1fa2036a2a6794d9c48a3ab36256bc2ec4fb0a91`; inspected only).
4. `lib/iran-progress/news-metadata-r41.mjs` — R41 article metadata identity and visibility validator for allowlisted source IDs/domains, canonical tracking-free URLs, body/keyword verification and 14/30-day KST windows. Filters known off-topic categories, deduplicates by articleId and sorts by publication time.
   - Source Blob SHA: `0beab8769d51101b6dd57578b8c771a922445492`
   - Supporting test: `tests/outbreak-news-metadata-r41-analysis-contract-r1.test.mjs` (Blob SHA `0340561cf642e68c4be1b9c33064f254f6041146`) plus off-topic test below; inspected only.
5. `lib/iran-progress/news-offtopic-exclusions-r1.mjs` — Conservative title/section conjunction rules for demonstrated unrelated entertainment, historical Syria trial and past political-business stories. Avoids blocking a region/actor name alone and allows direct live-conflict headlines through.
   - Source Blob SHA: `80a8ea511005c97626bb9cf5c0803ab2fe0f202c`
   - Test: `tests/iran-news-offtopic-exclusions-r1.test.mjs` (Blob SHA `c7314b3372ceb02666829c9972d3d615c9de876c`; inspected only).
6. `lib/iran-progress/news-source-rights-r2.mjs` — Per-publisher rights contract for Tasnim, IAEA, UN and BBC. Requires source-specific URL scope, explicit review timestamps, editorial/source verification and attribution; BBC requires independent facts and forbids reusing source text.
   - Source Blob SHA: `0a0bdcafb481890a4b235adf04c4a01c676932f5`
   - Test: `tests/iran-news-source-rights-r2.test.mjs` (Blob SHA `7839fcf899c4d0e8937de118d97c7084d1294b5f`; inspected only).
7. `lib/iran-progress/news-ui-r1.mjs` — Presentation-only page-size and visible-item limits plus placeholder-summary detection. Does not choose news items, establish rights or score.
   - Source Blob SHA: `64e6d7163608cedd728e4c89b5fb932c35e1c015`
   - Direct helper test: not found in reviewed pinned test tree; inspected statically.
8. `lib/iran-progress/observed-anchors-r4.mjs` — Validates dated, source-text-reviewed current-war constraints (official/independent) and uses them only to disprove scores above a candidate upper bound. Compatible scores remain uncalibrated; explicitly no full-input coverage or exact-score inference.
   - Source Blob SHA: `f5e2b50c55dd9701ea464261ff1118bf339af6c2`
   - Test: `tests/iran-r4-observed-anchors.test.mjs` (Blob SHA `78c0e3f872e56b97093a5a22a1cccaf037243992`; inspected only).

## Reuse and constraints

- Narrow candidates: strict host/URL allowlists; time-windowed metadata validation; source-rights receipt checking; content hash identity; conservative off-topic conjunctions; UI pagination limits.
- Rights validation must stay publisher-specific. A publisher license alone is insufficient; item-level rights review and editorial checks are required. Public article summaries must not become R3/R5 scoring inputs automatically.
- R4 maritime and observed-anchor outputs remain shadow/constraint-only. No AIS/traffic proxy, verified state, exact score or current combat assessment can be inferred from an unapproved formula or a compatible upper-bound check.
- No common skill is approved or deployed by this static review. No news collection, AI analysis, translation, maritime/AIS access, DB/D1 write, publication or operational authority change occurred.

## Reproducibility

| Check | Result |
|---|---:|
| New MJS paths | 8 |
| Exact path duplicates vs prior inventory | 0 |
| Source SHA double-fetch | 8/8 |
| Pinned Product tree SHA | 8/8 |
| Supporting test files inspected | 7 |
| Tests executed | 0 |

## Cumulative canonical coverage after Batch274

- Unique reviewed paths: **1,159** (Controller **292**, Product **867**).
- MJS reviewed: **1,143**; non-MJS: **16**.
- Duplicate register remains **83 paths / 98 additional occurrences**.
- MJS denominator: **3,485** (Controller 1,309 + Product 2,176).
- Comparable MJS coverage: **1,143 / 3,485 = 32.80%**; remaining **2,342 MJS**.
- Reviewed source paths are not the count of approved reusable skills or deployed skills.

Static-only. No tests, news/AI/translation/provider/network/AIS calls, PC access, DB/D1/API operations, local writes, production edits, publication, workflow, schedule or configuration changes.
