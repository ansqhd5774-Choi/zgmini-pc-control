# Batch374 — Product MJS 정적 조사

- #6869 / codex/shared-skill-library-20261212
- Fixed Product commit/tree: 584c3aec41edb91ca0b3a51c467fcddc9efa9022; recursive tree not truncated.
- Eight new paths; exact-path duplicate 0; two source reads matched 8/8; fixed tree Blob SHA matched 8/8. Three longer files selectively reviewed using source excerpts and test names.

| Path under tests | Blob SHA | Static classification |
|---|---|---|
| iran-published-news-score-input-r1.test.mjs | 25d5efb9495157462a9464d80dd2ee14c7f0e55e | Published input precedence and fallback, private-input exclusion, checkpoint preservation; baseline and atomic admission test names; selective review. |
| iran-published-news-watch-r1.test.mjs | 157382fb37da39d2e22f584e11abf369eaa75017 | Snapshot-hash idempotency, verified completion gate, actual consumed snapshot identity under concurrent input changes. |
| iran-r3-compound-liveblog-v43.test.mjs | 09d584c7146756dd5510cc073bf5adb68d36267f | Version-scoped classification, ambiguous compound article review gate, single-event counterexample and immutable decisions; selective review. |
| iran-r3-compound-migration-v46.test.mjs | e81e7da8a9668ac4d0ef3d743034bad619e812f6 | Historical receipt and versioned decision fixture; migration idempotency, outage preservation, newer remote guard and readback test names; selective review. |
| iran-r3-military-floor-observation.test.mjs | 8f88aef6499d2e484313875dc65e31b63524e60b | Retain observations at score saturation; distinguish zero score change from no observation and unobserved domains. |
| iran-r3-yemen-saudi-daily-r1.test.mjs | 00f32cbca183e85a9981af5f032a6c26514a0ec3 | Conditional and negated claim exclusion, KST midnight rollover with unchanged carried state, expired queue exclusion. |
| iran-r4-calibration-evidence.test.mjs | da98b84183eb625a9e8a25870357788f0dad2bd3 | Synthetic held-out contradiction checks, distinguish consistency from calibration, as-of constraint and duplicate sample rejection. |
| iran-r4-claim-review.test.mjs | cf53a24b68c43068d75362d618ea77520beb8036 | Source-exact claim deduplication, explicit actor attribution, rights/evidence gates, unknown event dates and non-scoring review candidates. |

## Reuse and authority boundaries
- Candidates: exact consumed-snapshot identity, verified completion markers, versioned immutable receipts, ambiguous-input review gates, saturation-aware observation accounting, calendar rollover, held-out consistency checks and source-bound claims.
- Published admission is domain-specific; display metadata is not necessarily authorized scoring evidence. Unknown publication outcomes require reconciliation before retry. A report is not independently verified occurrence; publication and occurrence dates differ. Synthetic event fixtures, rights receipts and benchmark inputs are not verified real-world evidence. Consistency is not probability calibration; domain-specific bounds and weights are not global defaults.
- Three longer suites selectively reviewed; unread bodies not certified. Test names do not prove migration, atomicity or remote readback behavior. No live news or operational scoring assessment performed.
- Tests executed 0. No PC/provider/D1/CI/subprocess/browser execution, credential access, operational changes or global skill promotion.

## Inventory
- Product 1667; Controller 292; total 1959; MJS 1943/3485 (55.75%); remaining 1542; non-MJS 16.
- Duplicate register unchanged: 83 paths / 98 additional occurrences.
- Next: Batch375, next eight unregistered Product MJS.
