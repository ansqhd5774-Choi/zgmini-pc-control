# Batch546 — Controller MJS 정적 조사

- #6869 / codex/shared-skill-library-20261212
- Fixed Controller commit: 484f239bbe4ebdb8a9a42bf437098486dedf6b57; tree: 4d396279526a9597b614b8ef0211ef4289df976b.
- New paths 8, duplicate 0, two source SHA checks against fixed tree 8/8, direct returned-content equality 8/8. Selected functions 8; not full source review.

| Path | Blob SHA | Static classification |
|---|---|---|
| tools/r47-existing-task-once.mjs | a04b46cdc8e979658c78a593bc2d8936f575a42e | Selected functions: fixed existing task admission, exact reviewed checkout and manifest, source and task chain pins; one-shot execution effect. |
| tools/r47-existing-task-report.mjs | 79c27da070b99f4040ee8d2fe6685f21c88b7065 | Selected functions: event-bound result sanitization, receipt publication and readback; remote report writes. |
| tools/r6-candidate-isolated-recovery.mjs | 64a38805084c3638a80b6b1cfdc3ddfb886c1093 | Selected functions: bounded candidate search, SQLite verification via isolated copies and archive restoration; copy/restore writes are effects. |
| tools/runner-job-history-readonly.mjs | 4da996ab87df423a0513d84a2bd7ca19de6d5de2 | Selected functions: exact job reference and time-window validation, duplicate rejection, bounded history inspection. |
| tools/runner-watchdog.mjs | b91a2a92551d3185d326842ce689ca1a3ffb581b | Selected functions: pinned bundle checks, runner identity and liveness predicates, standby decisions, dead lease archive and exclusive recovery journal; mutating operations separate. |
| tools/s6-4078-backlog-only-plan.mjs | 8e907793903ece0faa7e409784e7e47e9c7f4bd8 | Selected functions: fixed predecessor proof, backlog eligibility and pinned readback classification; mutation authorization false. |
| tools/s6-4078-backlog-only-transaction.mjs | 1689f356b53eef709cdd99c31cbda4c8d6220f4e | Selected functions: claim and fresh approval/evidence checks, approved replay issue dispatch and readback; remote mutation. |
| tools/s6-4078-windows-local-readonly.mjs | 453cd8ea2f7c8cb2ad01e447043d2f6e37c41c43 | Selected functions: bounded regular-file and directory checks, double-read byte identity, non-authorizing local evidence. |

- Reuse candidates: bounded history/reference validation, liveness and evidence predicates, double-read verification and sanitized receipt projection. Task execution, SQLite copy/restore, watchdog recovery, replay and remote reporting remain separately scoped effects. Historical approvals confer no live authority; no reuse certification implied.
- Prior import findings retained; actual CI/runtime not verified. Tests executed 0; operational changes 0.
- Product MJS 2176/2176; Controller 1140/1309; total MJS 3316/3485 (95.15%), remaining 169; total unique assets 3332. Duplicate register unchanged: 83 paths / 98 additional occurrences.
- Next: Batch547.
