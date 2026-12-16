# Batch549 — Controller MJS 정적 조사

- #6869 / codex/shared-skill-library-20261212
- Fixed Controller commit: 484f239bbe4ebdb8a9a42bf437098486dedf6b57; tree: 4d396279526a9597b614b8ef0211ef4289df976b.
- New paths 8, duplicate 0, two source SHA checks against fixed tree 8/8, direct returned-content equality 8/8. Full source 3, selected functions 5.

| Path | Blob SHA | Static classification |
|---|---|---|
| tools/supervisor-orphan-six-runner-binary-readonly.mjs | ce32ebfb9e8c1cbe5510aeb0105435386e91db1b | Full source: fixed WMI and binary version/hash observations, bounded subprocess and sanitized summary; not shutdown proof. |
| tools/supervisor-orphan-six-windows-ctrlbreak-port.mjs | 5453bfed79ffdfd55caea320fcd2d4c700ea0647 | Selected functions: fixed Windows signal port, private intent/fence and one-use checks, ambiguous OS receipt classified recovery-required; effectful. |
| tools/supervisor-orphan-six-wmi-console-crosscheck.mjs | fcf1af1e6de32489c56415e7241c8c3993c372bb | Full source: freshness, six private identity pairs and console membership comparison; opaque private evidence, candidate only. |
| tools/supervisor-orphan-status-temp-writer.mjs | 6661261bc991985f3e9abd3ce0a9a403a0405dbf | Selected functions: isolated temp writer, heartbeat validation, lock/CAS, staged fsync and rename, post-replace reconciliation; fixture writes. |
| tools/w03-gmh-seven-collection-time-a.mjs | 5ba9811f699e29656156c7eea9c56c32656918fb | Selected functions: request authorization, control source compatibility and candidate pin, approved reader and temp result output. |
| tools/w03-gmh-seven-collection-time-preflight.mjs | 148a4a910c4fc29c97be23bbe413c850bff793c6 | Full source: event authorization before source checkout, fixed candidate SHA output to workflow output file, normalized failure codes. |
| tools/w03-gmh-seven-collection-time-report.mjs | 97150f6632f6b044a653a9fe586dd1da2d7c1cd8 | Selected functions: sanitized receipt validation, GitHub result publication/readback and issue comment; remote writes separate from read-only computation. |
| tools/w03-gmh-seven-d1-seed-a.mjs | 44582f4dc8d5e82f08fe52eaf1dba7c88e6f0988 | Selected functions: request authorization, seven-theme seed shape/hash comparison and existing D1 reads, temp result output. |

- Reuse candidates: bounded diagnostics, freshness and identity predicates, seed shape comparison and sanitized results. Signal submission, fixture mutations, workflow output and remote publication are separate effects; no new authority implied.
- Prior import findings retained; actual CI/runtime not verified. Tests executed 0; operational changes 0.
- Product MJS 2176/2176; Controller 1164/1309; total MJS 3340/3485 (95.84%), remaining 145; total unique assets 3356. Duplicate register unchanged: 83 paths / 98 additional occurrences.
- Next: Batch550.
