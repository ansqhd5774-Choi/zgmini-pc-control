# Batch450 — Controller MJS 정적 조사

- #6869 / codex/shared-skill-library-20261212
- Fixed Controller commit: 484f239bbe4ebdb8a9a42bf437098486dedf6b57; tree: 4d396279526a9597b614b8ef0211ef4289df976b; binding verified, tree not truncated.
- New paths 8, duplicate 0; two Contents reads matched text and Blob SHA 8/8; fixed tree SHA 8/8. Five full source reviews and three selected declaration reviews.

| Path | Blob SHA | Static classification |
|---|---|---|
| ci-approval/integration-tree-evidence.mjs | 0f70a28731e70ff22c6df5a5a1448772683f2dd9 | Full: binds run/job/attempt and required steps to unique log checkout marker, integration parents/tree and workflow pin. Caller read provenance and expected workflow identity remain independent; observation is not authority. |
| ci-approval/native-dispatch.mjs | 000307948a79a4b585090fde99d1335e96a951ee | Selected dispatch and receipt-store entry declarations. Effectful execution path; receipt durability, policy enforcement and replay behavior not certified by declarations. |
| ci-approval/native-visibility.mjs | d56ccc195f7abf91bae05465999a2b1eee8263ef | Full: private/public visibility predicate and public Writer B environment opt-in. SHA syntax and environment flag do not authenticate installed policy or establish execution authority. |
| ci-approval/owner-delegation.mjs | ce4a33378464ed2b3f6e47fc5616b6bc4065181a | Full: pinned owner comment digest, repository/user identity, unedited timestamp, exact validity interval and bounded path/effect scope. Shadow-only; independent pin and observed authority-change exclusion required. |
| ci-approval/pinned-manifest-scope.mjs | 4cc06cdda43d41121dce3ac2ac415c4a9d8f4cd0 | Selected pinned manifest and selective-tree inspection entry points. Manifest scope and tree completeness implementation not fully reviewed. |
| ci-approval/pr-review-risk.mjs | ff0477f0105543cc8294128e95e3a961ab9929f8 | Selected PR risk classification, comparison evidence, repository scope and operations-effect comparison interfaces. Path-based risk assessment not semantic proof. |
| ci-approval/public-owner-submission-scope.mjs | 535c4cfa616f3e5c9a8e6ef18eb536c4d12fb1a7 | Full: exact installed policy schema, bounded manifest bytes with recomputed Git blob SHA, owner-merged PR binding, unique manifest selection and WeakMap-linked policy. Publication scope only, not Windows execution; trusted read adapter and current policy verification required. |
| ci-approval/public-publication-observe.mjs | be901aaf8d1b162089ecdfd6614bdb44b15f0adf | Full: exact repository/push/ref/SHA/runner context, authenticated GET with timeout and redirect rejection, bounded result projection. Delegated observer not reviewed here; no publish/execute permission. |

## Reuse and authority boundaries
- Candidates: integration tree identity, log marker checks, visibility predicates, immutable delegation, publication scope binding and bounded observation. Keep CI evidence, owner publication approval and native execution authority separate. Environment opt-in and SHA syntax are not provenance. Native dispatch and receipt-store behavior require full implementation review before reuse. No tests, simulation, native dispatch, publication, PC or operational changes performed.
- Product MJS 2176/2176; Controller 372/1309; total MJS 2548/3485 (73.11%), remaining 937; total unique assets 2564. Duplicate register unchanged: 83 paths / 98 additional occurrences.
- Next: Batch451.
