# Batch273 — Product MJS 자산 8개 정적 조사

- Fixed Product source: `ansqhd5774-Choi/zgmini@584c3aec41edb91ca0b3a51c467fcddc9efa9022`; recursive tree SHA `ddf902ad35713fd876843f0aacd2e61fb542e91d`; 3,057 entries, `truncated=false`.
- Starting canonical inventory: B75–B272, Blob SHA `45b6ae5cbaef6f5cd743d70d589dcf3e0204595f`; exact `repository + path` exclusion applied before selection.
- Selected 8 Product `.mjs` paths absent from all 1,143 prior canonical records. Exact-path duplicates: **0**.
- Each source fetched twice from the same pinned Product commit. Blob SHA repeatability **8/8**; each source SHA equals its pinned recursive-tree entry SHA **8/8**.
- Eight supporting test files inspected statically; **no tests executed**. Direct tests cover browser translation, R4 calibration candidate review, R4 claim triage, R5 anchored shadow, R5 runtime publication contract, independent reality constraints, official facts validation and immutable intraday publication history.

## Selected assets

1. `lib/iran-progress/browser-news-translation-r1.mjs` — Browser-only free English-to-Korean translation of displayed news metadata. Enforces UTF-8 chunk size, maximum four chunks, per-browser daily character budget, 30-day cache and credential omission; on failure caller retains original text. Uses the free MyMemory endpoint only when explicitly invoked by UI flow.
   - Source Blob SHA: `65b981a1f5409e0b59a9906034d669feb2c5f5b5`
   - Test: `tests/outbreak-browser-translation-r1.test.mjs` (Blob SHA `7d5f8ebad524bdee96c36830d6fb5e47e0a43044`; inspected only).
2. `lib/iran-progress/calibration-evidence-r4.mjs` — Evaluates up to 200 distinct research episodes by comparing an unapproved R4 shadow score with independent evidence-derived upper constraints. Distinguishes contradiction from merely compatible-but-uncalibrated; exact numerical score calibration is explicitly NOT EVALUATED and productionReady=false.
   - Source Blob SHA: `b681e602c48003c6d674fbed83e419f091c5e823`
   - Test: `tests/iran-r4-calibration-evidence.test.mjs` (Blob SHA `da98b84183eb625a9e8a25870357788f0dad2bd3`; inspected only).
3. `lib/iran-progress/claim-review-r4.mjs` — Converts source-quoted candidate statements into local review-only claims. Requires HTTPS source, rights receipt, exact quote occurrence, event taxonomy and valid date; hashes source/quote and assigns provisional actor axis. Every item remains event/occurrence/actor unverified and scoringEligible=false.
   - Source Blob SHA: `6f4281b1d985e3a726ec101c8025bbb5a17ff9ea`
   - Test: `tests/iran-r4-claim-review.test.mjs` (Blob SHA `cf53a24b68c43068d75362d618ea77520beb8036`; inspected only).
4. `lib/iran-progress/daily-anchored-shadow-r5.mjs` — Replays dated event deltas against a user-accepted provisional 2026-10-21 score anchor. Separates publication date from event date, deduplicates event identity, limits positive improvements without independent verification and emits an uncalibrated research shadow. No provider or DB writes.
   - Source Blob SHA: `5340aa60f66a14f317a5431e32198949a6a42dac`
   - Test: `tests/iran-r5-daily-anchored-shadow.test.mjs` (Blob SHA `b563360169122029edaed414acbde1f7e7dc51a8`; inspected only).
5. `lib/iran-progress/daily-public-r5.mjs` — Validates/builds the separately stored R5 PROVISIONAL 14-day payload. Requires fixed anchor/lineage, freshness, history continuity and matching immutable update history; always marks probability=false, calibrated=false, verifiedWarState=false and completeEventCoverage=false.
   - Source Blob SHA: `80f93b9695b728fd2e52469c33e25bf0c40ace6d`
   - Test: `tests/iran-r5-publication-runtime-r1.test.mjs` (Blob SHA `3013eb5ae18cedea716cde6f12e98b375b5c8915`; inspected only).
6. `lib/iran-progress/daily-reality-check-r5.mjs` — Uses source-text-reviewed official/independent dated current-state assertions only as possible upper score constraints. A violating score can be contradicted; a compatible score remains uncalibrated. Includes sensitivity comparison but never auto-selects coefficients or declares production readiness.
   - Source Blob SHA: `349e37f4a2473a9424cde3554f3f9d055a279e12`
   - Test: `tests/iran-r5-independent-reality-constraints.test.mjs` (Blob SHA `a122be21f79e0cbdb58c2212f562580cb315cf53`; inspected only).
7. `lib/iran-progress/facts.mjs` — Strict public contract for a small set of dated official diplomatic observations. The accepted sample is a historical Qatar mediation report, not proof of current combat/ceasefire; contract fixes `currentStateVerified=false`, source, axis, date and exact summary.
   - Source Blob SHA: `4f3551b136136461b30d8e396218d0fa9544e73e`
   - Test: `tests/iran-progress-facts-r15.test.mjs` (Blob SHA `3d0b24adeada104f890f293fc8df2c31e14040f8`; inspected only).
8. `lib/iran-progress/intraday-history-r1.mjs` — Immutable append-only record contract for verified R5 publication snapshots. Requires D1 readback proof, matching lineage, monotonic publication time and exact latest snapshot parity; duplicate retry is idempotent and conflicting same-time content is rejected.
   - Source Blob SHA: `12a70179ab90d3be4fceb705ffaacf1c613f39ed`
   - Test: `tests/iran-intraday-history-r1.test.mjs` (Blob SHA `69a9152b646be5da908951773467498848ef353a`; inspected only).

## Reuse and constraints

- Narrow candidate patterns: UTF-8 bounded text chunking and credential-omitted fetch; evidence quote/hash identity; strict dated evidence allowlists; immutable append-only publication receipt validation; contradiction-vs-compatible diagnostic distinction.
- Iran R4/R5 scores remain unapproved research/shadow models. Compatibility with a reality constraint does not calibrate exact scores; user-accepted anchor and current-publication fields are not independently verified war-state probabilities.
- Claim review output is a candidate only. No claim is verified, scoring eligible or publishable from AI extraction alone. Actor linkage must not be converted to direct attribution.
- Historical official facts must not be presented as current operational state. The fixed Qatar mediation fact is dated 2026-10-06 and `currentStateVerified=false`.
- Browser translation is an optional third-party browser request and is not a server collection/paid API integration; maintain free-tier byte/daily quotas, cache boundary and credential omission.
- No common skill is approved or deployed by this static review. No translation request, news collection, scoring, publication, PC access, DB/D1 write, provider call or operational authority change occurred.

## Reproducibility

| Check | Result |
|---|---:|
| New MJS paths | 8 |
| Exact path duplicates vs prior inventory | 0 |
| Source SHA double-fetch | 8/8 |
| Pinned Product tree SHA | 8/8 |
| Supporting test files inspected | 8 |
| Tests executed | 0 |

## Cumulative canonical coverage after Batch273

- Unique reviewed paths: **1,151** (Controller **292**, Product **859**).
- MJS reviewed: **1,135**; non-MJS: **16**.
- Duplicate register remains **83 paths / 98 additional occurrences**.
- MJS denominator: **3,485** (Controller 1,309 + Product 2,176).
- Comparable MJS coverage: **1,135 / 3,485 = 32.57%**; remaining **2,350 MJS**.
- Reviewed source paths are not the count of approved reusable skills or deployed skills.

Static-only. No tests, translation request, news collection, provider/network calls, scoring, PC access, DB/D1/API operations, local writes, production edits, publication, workflow, schedule or configuration changes.
