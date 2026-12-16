# Batch457 — Controller MJS 정적 조사

- #6869 / codex/shared-skill-library-20261212
- Fixed Controller commit: 484f239bbe4ebdb8a9a42bf437098486dedf6b57; tree: 4d396279526a9597b614b8ef0211ef4289df976b; binding verified, tree not truncated.
- New paths 8, duplicate 0; two Contents reads matched text and Blob SHA 8/8; fixed tree SHA 8/8. Two full source reviews and six selected declaration/test-name reviews.

| Path | Blob SHA | Static classification |
|---|---|---|
| er1-nov30-saved-actual-audit.mjs | 1b956039e7ba7ed1e544c5c40a93a16c1cc694f3 | Selected saved-history aggregation, original vintage and archive inspection, issue/source verification and reporting declarations. Historical audit; completeness and effect enforcement not fully reviewed. |
| er1-nov30-saved-actual-audit.test.mjs | f792b29c2b42fe744b9837a2bd0da24aa5fa3270 | Selected fixtures: missing/corrupt history, null versus zero, exact owner/ref, historical as-of binding, ordered digest and incomplete observations. Tests not executed. |
| er1-nov30-saved15-readonly-entry.mjs | 132df052c8241f787a94f4bb8b9115c788aec1a4 | Selected request and approval validators, root verification, execution and upload interfaces. Read-only designation not independent proof of effects. |
| er1-nov30-saved15-recovery-readonly-entry.mjs | 8e72a1f6695674b5d5fc7c4143b5539c5865c214 | Selected recovery admission, approval/root verification and reporting interfaces. Separate historical asset; equivalence and recovery behavior not established. |
| infl19-d1-publish-candidate/inflation19-delta-b-contract.mjs | d42c69b228db924421c0c2ca3b5a55ac6ea52fae | Full: fixed-key approval, material versus metadata delta, pinned public baseline, snapshot clone, dry-run and single reservation/write/readback. Injected validators and provenance checks rely on throwing; writer CAS and actual effects delegated. Date comparisons rely on validated input; null/undefined equivalence and JSON key-order sensitivity need explicit contract. Reservation failure outside try can leave unknown marker outcome. |
| infl19-d1-publish-candidate/inflation19-delta-b-contract.test.mjs | e872137236263176a2cf7d933afff3f4e5095154 | Full: material delta, stale baseline, unexpected changes, dry-run no write, single CAS/readback and ambiguous write no retry fixtures. Fake validation and dependency counters are not production evidence. |
| infl19-d1-publish-candidate/inflation19-delta-b-receiver.mjs | 2b4799c307b99755867c2552ce54a2af8dcb8850 | Selected issue verification, public reader, bounded report naming, execution and upload interfaces. Effectful receiver; actual admission and CAS behavior not certified. |
| inflation-19-inventory-b-once.mjs | 2006cedbaeab8d6567ccfa12353d856d4996d7c0 | Selected file/directory/JSON guards, series inventory, macro/PIT inspectors, default SQLite readOnly:true and timeout 1000, approval and reporting interfaces. Default DB flags do not certify injected adapter behavior or full read-only scope. |

## Reuse and authority boundaries
- Candidates: historical input completeness, null/zero separation, material/metadata delta classification, pinned baseline and single-attempt CAS/readback. Validate injected adapter contracts, date types, equality semantics and reservation uncertainty before reuse. No historical approval transfers to a new request. No tests, simulation, PC execution, D1 access or operational changes performed.
- Product MJS 2176/2176; Controller 428/1309; total MJS 2604/3485 (74.72%), remaining 881; total unique assets 2620. Duplicate register unchanged: 83 paths / 98 additional occurrences.
- Next: Batch458.
