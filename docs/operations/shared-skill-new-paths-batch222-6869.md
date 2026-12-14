# #6869 Shared skill survey — Batch222

## Scope and fixed evidence

- Control repository: `ansqhd5774-Choi/zgmini-pc-control`.
- Control branch: `codex/shared-skill-library-20261212`.
- Previous branch HEAD / Batch221 commit: `98a86d7e9a65b8a520858dc89397d9f9e574b066`.
- Previous Batch221 ledger blob: `b6fe6e489b24471d1b53d24f1be60e90d7a624d9`.
- Product source repository: `ansqhd5774-Choi/zgmini`.
- Fixed Product source commit: `584c3aec41edb91ca0b3a51c467fcddc9efa9022`.
- Previous cumulative count: 1,007 / 3,485 (28.90%), Controller 292 / Product 715.
- Eight Product test-contract files were inspected in full. Each was fetched twice from the pinned Product commit; repeated Blob SHA values matched 8/8.
- Static source/test-contract analysis only. No tests/scripts were executed; no provider/API/database calls, PC access, production source changes, publication, installation, workflow or schedule/configuration changes.
- Denominator remains the inherited 3,485 historical survey units, not a live repository file count.

## Index and duplicate reconciliation

- Re-fetched Batch221 ledger blob `b6fe6e489b24471d1b53d24f1be60e90d7a624d9`; control branch HEAD before Batch222: `98a86d7e9a65b8a520858dc89397d9f9e574b066`.
- Re-fetched B75 Product baseline and B76–B164 consolidated index. Product baseline count: 124 paths. Consolidated index blob `88bf0d514330f701bf518785629468a825225b48`; checkpoint blob `2f3302d0303237eea28570b38c8d8693787b2f4a`.
- Retrieved all 224 #6869 issue comments. Selected exact-path comparisons against returned comment bodies: 0.
- Product source tree at pinned commit: 3,057 entries, recursive listing `truncated=false`.
- All eight selected paths exist in the pinned Product tree and are absent from B75 Product baseline, B76–B164 consolidated index, and all 224 returned issue-comment bodies. Exact-path duplicates: 0.
- Two-fetch source SHA verification: 8/8 matching; partial/failed selected reads: 0.

## Full-source review register

| # | Product path | Blob SHA | Bytes | Static behavior / reusable contract | Boundary / reuse note |
|---|---|---|---:|---|---|
| 1 | `tests/inflation-a401-baseline23-readonly.test.mjs` | `9efd9c674597c21ff4e6259ff089f7c9bde4eb30` | 12,405 | Evaluates a fixed 23-input private baseline composed of 19 original indicators plus exactly four pre-existing candidates. Distinguishes PASS/PARTIAL/STOP for missing raw-backed inputs, duplicate/foreign catalog rows, zero values, dates and stored timestamps; requires pre-existing SQLite WAL/SHM sidecars and blocks path escape/symlinks. | A valid zero is not missing, but catalog membership or an indicator label is not source evidence. No private PC data means no PASS; this path performs no provider, SQLite or D1 writes. |
| 2 | `tests/inflation-a407-integrity-readonly.test.mjs` | `10a93c87e2dae461d1f337f054dcfeec64a5c56d` | 12,591 | Revalidates canonical fixed-path reads, original writer PIT snapshot hashes and every chunk SHA; accepts writer-compatible snapshots and detects altered chunk or snapshot digests. The source fixtures assert read-only audit behavior and no operational writes. | Validate both the snapshot envelope and each underlying chunk. Reject traversal, escaping symlink and unverifiable files; a matching top-level record cannot mask modified source bytes. |
| 3 | `tests/inflation-candidate-core-operational-wiring.test.mjs` | `f22e4a86af6db38c8a5488d40492738e4928b3b2` | 3,004 | Checks Core-cycle order: existing 19 recurring inputs and seven candidate inputs run under the existing Core lock before progressive Writer publication. Candidate failures are explicitly nonblocking, preserve prior inputs, and the optional candidate bridge remains disabled unless an explicit approval environment gate is set. | Reuse the owner lock and approval gate; do not couple candidate collection to unrelated collection exit, enable candidate provider calls by default, or make candidate failure block unrelated Core work. |
| 4 | `tests/inflation-causal-public-r1.test.mjs` | `d64775e9821ffde7ac267858f943c0a925ebfd95` | 5,123 | Validates a 19-indicator public causal catalog and its status/coverage rules. PENDING rows carry no fabricated values or score; READY requires all 19 actual values. Rejects unknown series, wrong units, raw leaks, duplicate identities and unsupported future/unknown lineage. Public GET/HEAD reads an independent D1 key; writer uses an approved sidecar key and readback/idempotency. | Public status must reflect actual coverage and source provenance. A pending source is not zero, and a partial catalog cannot be labelled fully READY. Public reads do not call providers. |
| 5 | `tests/inflation-manual-official-regression.test.mjs` | `b950cedd0bbf2ed3c49d7f02781230d1817a94a0` | 249 | This CI entrypoint imports the existing focused PC-writer manual/official regression suite so standard Node CI discovers those checks without copying fixtures. | A test-discovery shim must point to a single authoritative fixture suite; it should not duplicate or fork the assertions and must match the actual CI glob. |
| 6 | `tests/inflation-research-release-calendar.test.mjs` | `4697a3acdd8ac9d717bc977ca2edd4d2d1e97c77` | 9,152 | Maps 16 research IDs to exact official BLS/BEA/EIA/NYFed event identities; selects the earliest matching future event; refuses invented dates when no match exists. Preserves a previously verified future event during source failure with an explicit last-known label, while distinguishing warning freshness from hard invalidation. | Calendar readiness, event identity and freshness are separate. A source failure must not erase a valid previously verified event, but a stale/mismatched/unverified event cannot be called current. |
| 7 | `tests/inflation30-inputs-v2.test.mjs` | `cb4fc331ffa552f0274e5946e0e7467995d4f1c8` | 12,319 | Normalizes mixed daily/weekly/monthly/quarterly input vintages and selects snapshots as-of a fixed timestamp. Requires exact annual weekly lags, immediately preceding comparisons and complete latest-month rules; prevents future releases, backdated revisions, skipped months and cross-version trend contamination. | Observation date, availability date and retrieval timestamp must not be collapsed. Missing comparison rows remain missing rather than being filled with a fabricated or older-than-permitted value. |
| 8 | `tests/ionq-filing-references.test.mjs` | `1bc1599e15a2dc6d979dfa4b90a4d5db6a35041e` | 2,453 | Builds unique date-sorted SEC filing references with fixed issuer-index URLs; rejects invalid issuer, unsupported forms, future or malformed dates, unsafe accession paths and conflicting accession metadata. Supplemental references are included only when the exact financial anchor matches. | Filing references must be issuer-bound and anchor-bound. Conflicting records are excluded rather than silently reconciled; supplemental filings cannot drift into a different reporting period. |

## Cross-file conclusions and reuse boundaries

1. **Private inflation baselines need raw-backed, fixed catalog accounting.** Keep original and candidate universes distinct, require every expected input, accept genuine zero values, and fail closed on missing/duplicate/foreign evidence or unsafe storage paths.
2. **PIT audit integrity is end-to-end byte integrity.** Verify canonical path containment, snapshot envelope and each stored chunk against the writer's hashes; do not infer full integrity from a database row alone.
3. **Core candidate collection is opt-in and nonblocking.** It reuses the existing Core lock, executes before Writer publication, preserves prior inputs on failure and remains disabled without explicit approval.
4. **Public causal data requires honest coverage.** PENDING is not a fabricated observation; READY is permitted only with all expected actual inputs and safe provenance. Public readers remain independent stored reads.
5. **Regression test discovery should reuse one canonical suite.** A thin test entrypoint can expose focused manual/official checks to standard CI without maintaining duplicate fixtures.
6. **Official release dates require exact event/source matching.** Retain last-known verified future events when a source temporarily fails, but label them as prior evidence and never invent the next date.
7. **Mixed-frequency inflation models need strict vintage and lag discipline.** Keep observation and availability clocks separate, use exact comparison periods, and prohibit look-ahead/backdating or silent fallback across versions.
8. **SEC filing references must be identity- and anchor-scoped.** Fixed issuer paths, supported form/date rules and exact financial-period anchors prevent unrelated or conflicting filings from entering a public history.

These are reusable contracts observed in test sources. No tests were executed, no live PC data or database was read, and no provider calls, operational writes or public publication were performed in this batch.

## Accounting and resume

- Previous cumulative count: **1,007 / 3,485 = 28.90%**, Controller 292 / Product 715.
- New full-source reviews: **8 Product paths**; repeated Blob SHA matches 8/8. Partial reads 0; unresolved selected paths 0.
- Exact-path matches against #6869's 224 returned comments: **0**.
- B75 Product baseline and B76–B164 consolidated index exact-path matches: **0**.
- New cumulative completed count: **1,015 / 3,485 = 29.13%**.
- New totals: Controller **292** / Product **723**; remaining **2,470**.
- Denominator remains the inherited historical survey population, not a live repository file count.
- Batch222 is static evidence only. No tests/scripts, DB/provider/API, PC, production source, publication, installation, workflow or schedule/configuration changes.
- Next: **Batch223**. Preserve B75–222 source/ledger pins and exclude every previously indexed or mentioned path.
