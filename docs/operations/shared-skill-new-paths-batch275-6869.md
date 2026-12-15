# Batch275 — Product MJS 자산 8개 정적 조사

- Fixed Product source: `ansqhd5774-Choi/zgmini@584c3aec41edb91ca0b3a51c467fcddc9efa9022`; recursive tree SHA `ddf902ad35713fd876843f0aacd2e61fb542e91d`; 3,057 entries, `truncated=false`.
- Starting canonical inventory: B75–B274, Blob SHA `7447ac4b085f74cbc04370f6fd126eaf179778f5`; exact `repository + path` exclusion applied before selection.
- Selected 8 Product `.mjs` paths absent from all 1,159 prior canonical records. Exact-path duplicates: **0**.
- Each source fetched twice from the same pinned Product commit. Blob SHA repeatability **8/8**; each source SHA equals its pinned recursive-tree entry SHA **8/8**.
- Seven supporting test files inspected statically; **no tests executed**. Direct tests cover reference-flow R2/R3 classification and guards, R1 public snapshot validation, R4 provisional backcast/tuning, and AIS/transit continuity.

## Selected assets

1. `lib/iran-progress/reference-flow-r2.mjs` — R2 headline-based diplomatic/military/maritime/nuclear event classifier and retrospective domain-flow calculator. Uses a source-host allowlist and rejects conditional, negated, disputed, out-of-scope or multi-stage headlines. Accepted claims remain SINGLE_SOURCE_REPORT and eventVerified=false.
   - Source Blob SHA: `a0ebd2db0a2e2d974a596e0949cc7394dddb98e5`
   - Test: `tests/iran-reference-flow-r2.test.mjs` (Blob SHA `08ece51a76ee2ad9c3640dc20e6f23a70c6ec37a`; inspected only).
2. `lib/iran-progress/reference-flow-r3.mjs` — R3 expanded event taxonomy and multi-source host list, event-level/compound-liveblog safeguards, and publication-date-based retrospective point changes. It still records article claims, not independently verified events or a probability of peace.
   - Source Blob SHA: `c87bffa7ddb31a280d6766e35abe0a6948b782fc`
   - Test: `tests/iran-reference-flow-r3.test.mjs` (Blob SHA `5bad81b1d2c4ec6e0fde0e91bc7a4b2d10815471`; inspected only).
3. `lib/iran-progress/reference-public-r2.mjs` — Strict public R2 snapshot contract: version/status, baseline 50, weights/domain score parity, 14-day ordered history, source/event allowlist, and eventVerified=false. Probability and official peace determination are always false.
   - Source Blob SHA: `c655a492b6628b7a6df145d22e595e673d8a4813`
   - Test evidence: R2 validator exercised from `tests/iran-reference-flow-r3.test.mjs` adjacent public-contract suite; no dedicated R2-public test was located in the pinned sample.
4. `lib/iran-progress/reference-public-r3.mjs` — R3 public contract with observed/unobserved/saturated domain accounting, exact domain-weight parity and KST as-of validation. Every item remains a single-source unverified report; it cannot imply official peace or probability.
   - Source Blob SHA: `4d30c641b0408ecf325635d5893523ac54f352e1`
   - Test: `tests/iran-reference-flow-r3.test.mjs` (Blob SHA above; inspected only).
5. `lib/iran-progress/reference-public.mjs` — R1 legacy public snapshot validator. Checks baseline/weighted domain parity, timestamp and event shape/source boundaries; the public UI is a reference index only.
   - Source Blob SHA: `89ec6e6cde0c95d2b09ed02cf1c89c05104b5189`
   - Test: `tests/iran-reference-public.test.mjs` (Blob SHA `9a0c82dc49e303481c93a1960d8e8e6de9f37148`; inspected only).
6. `lib/iran-progress/retrospective-backcast-r4.mjs` — Research-only 14-day R4 anchor preview using R3 publication-date deltas and a separately supplied provisional analyst point. It also supports genuine as-of daily replay only where independently verified daily inputs exist; missing days remain null. All output is non-production and unpublishable.
   - Source Blob SHA: `09cb71daa4803aa4c0c4b19bf91cc056a21d3421`
   - Test: `tests/iran-r4-retrospective-backcast.test.mjs` (Blob SHA `b678e2b1e0a7722d822d5db2953f97d76582ecd4`; inspected only).
7. `lib/iran-progress/seven-day-tuning-r4.mjs` — Validates bounded five-domain weights/sensitivity and computes shadow-only candidate scores and comparisons. Enforces productionReady=false/calibrated=false and explicitly labels comparisons as not empirically validated.
   - Source Blob SHA: `36f707c42b519cc533769c805a32a8631366e428`
   - Test: `tests/iran-r4-seven-day-trial.test.mjs` (Blob SHA `9984e79ff77938e02c6410324882d1cfa35e4c91`; inspected only).
8. `lib/iran-progress/transit-ais.mjs` — Seven-day Hormuz transit-continuity score candidate using licensed hormuz.now live AIS rows and current UKMTO/MARAD restrictions. Requires terms approval, complete quality-verified daily data and dual official restriction evidence. Its output explicitly limits interpretation to AIS-visible commercial crossings, not normal shipping-volume recovery.
   - Source Blob SHA: `2deb2dfbaad837be2e54fa483be1b1e8d14ac019`
   - Test: `tests/iran-progress-ais.test.mjs` (Blob SHA `47ac4bbb0d3f4524ddfe2e199d58613cfd8c39be`; inspected only).

## Reuse and constraints

- Narrow candidates: exact source-host allowlists; strict date/weight/public-schema validation; null-preserving as-of history replay; bounded parameter validation for research-only tuning; evidence freshness/terms gates.
- R1/R2/R3 reference-flow values are domain-point indices, not probability or official peace determination. Single-source publication claims must not be promoted to verified events or independently sourced state.
- R4 backcast/tuning remains research-only, uncalibrated and unpublishable. Replaying R3 deltas is not measured R4 history; only independently verified per-day R4 inputs can populate genuine history.
- AIS transit continuity requires the licensed upstream contract and current official restrictions. Seven nonzero daily observations mean continuity of observations, not normal traffic volume or route safety. No AIS/provider data was retrieved in this batch.
- No common skill is approved or deployed by this static review. No news collection, AIS/provider call, scoring, publication, DB/D1 write, PC access or operational authority change occurred.

## Reproducibility

| Check | Result |
|---|---:|
| New MJS paths | 8 |
| Exact path duplicates vs prior inventory | 0 |
| Source SHA double-fetch | 8/8 |
| Pinned Product tree SHA | 8/8 |
| Supporting test files inspected | 7 |
| Tests executed | 0 |

## Cumulative canonical coverage after Batch275

- Unique reviewed paths: **1,167** (Controller **292**, Product **875**).
- MJS reviewed: **1,151**; non-MJS: **16**.
- Duplicate register remains **83 paths / 98 additional occurrences**.
- MJS denominator: **3,485** (Controller 1,309 + Product 2,176).
- Comparable MJS coverage: **1,151 / 3,485 = 33.03%**; remaining **2,334 MJS**.
- Reviewed source paths are not the count of approved reusable skills or deployed skills.

Static-only. No tests, news/AIS/provider/network calls, PC access, DB/D1/API operations, local writes, production edits, publication, workflow, schedule or configuration changes.
