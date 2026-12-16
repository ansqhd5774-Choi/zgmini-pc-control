# Batch539 — Controller MJS 정적 조사

- #6869 / codex/shared-skill-library-20261212
- Fixed Controller commit: 484f239bbe4ebdb8a9a42bf437098486dedf6b57; tree: 4d396279526a9597b614b8ef0211ef4289df976b.
- New paths 8, duplicate 0, two source SHA checks against fixed tree 8/8, direct returned-content equality 8/8. Full source 2, selected functions 6.

| Path | Blob SHA | Static classification |
|---|---|---|
| tools/gmh-task-retire-once.mjs | c67c7f83d34f5186e2276854b8ffba01a9147e4f | Selected functions: exact task retirement, pinned manifest and protected task checks, backup and readback; mutating one-shot. |
| tools/gmh-task-retire-report.mjs | 747b1c02c529e2b836b5a5829201c871c1da27cc | Selected functions: bounded result sanitization, event binding and receipt publication/readback; remote report writes. |
| tools/handoff-watch-runner-context-readonly.mjs | 8325f1b826e2d126382903f848f83db643c2b700 | Selected functions: fixed runner context validation, bounded probe classification and three sampled reads. |
| tools/http32-census-cdn-once.mjs | bd62e7409c38b3adb34ae3d36239dab7d536c6a1 | Full: fixed one-shot HTTP header probe, timeout, no redirect follow or data persistence; external provider call. |
| tools/independent-cas-refresh-preflight-report.mjs | 6d6ee390100560d98685ebf906f95cbade7c727d | Selected functions: result identity, preimage, bundle, ACL and authority checks; one-shot report reconciliation. |
| tools/independent-cas-remote-refresh-contract.mjs | b2c2bb0ce08a74397f6ae95023afcd106811ae82 | Full: pure exact request and approval binding, source/runner pins and digest format checks; no execution authority. |
| tools/independent-controller-b-observation.mjs | 4dc8ea3377540ae240ecdebde8d4b6bd32b656ba | Selected functions: pinned bounded file reads, observation schema and retired workflow reference, no execution authority. |
| tools/independent-writer/pc-source-readonly.mjs | a543c74b0e13a1d65127bd93b03f51e083bc9802 | Selected functions: task action and source inventory, bounded Git metadata path validation, fixed source hash observation. |

- Reuse candidates: bounded observations, pure admission binding, receipt sanitization and source inventory. Task retirement, remote reporting and external provider calls remain separately scoped. Historical approvals confer no live authority; no reuse certification implied.
- Prior import findings retained; actual CI/runtime not verified. Tests executed 0; operational changes 0.
- Product MJS 2176/2176; Controller 1084/1309; total MJS 3260/3485 (93.54%), remaining 225; total unique assets 3276. Duplicate register unchanged: 83 paths / 98 additional occurrences.
- Next: Batch540.
