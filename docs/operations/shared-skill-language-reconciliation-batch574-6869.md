# #6869 Batch574 — remaining language scope reconciliation

2026-12-16. Research/design only. Fixed Controller commit 484f239bbe4ebdb8a9a42bf437098486dedf6b57 and Product commit 584c3aec41edb91ca0b3a51c467fcddc9efa9022. Recursive trees non-truncated.

| Extension | Controller | Product | Total | Evidence coverage after B574 |
|---|---:|---:|---:|---:|
| MJS | 1309 | 2176 | 3485 | 3485 |
| CMD | 8 | 57 | 65 | 65 |
| PS1 | 6 | 0 | 6 | 6 |
| VBS | 5 | 0 | 5 | 5 |
| JS | 4 | 1 | 5 | 5 |
| CJS | 0 | 2 | 2 | 2 |
| SH | 0 | 4 | 4 | 4 |
| CS | 1 | 0 | 1 | 1 |
| TS | 0 | 111 | 111 | 3 historical |
| TSX | 0 | 221 | 221 | 1 historical |
| SQL | 0 | 9 | 9 | not reconciled |
| Total | 1333 | 2581 | 3914 | 3577 |

The expanded 3914 denominator is a proposed source-evidence scope, not replacement of certified MJS 3485 or shell 76. TS/TSX/SQL role and scope still to be reconciled. UI/CSS/HTML, config/CI YAML, JSON/TXT evidence, archives and other non-code assets are not counted in this proposed denominator; they are not assumed irrelevant or reviewed. No local/untracked asset claims. Four historical TS/TSX records have pinned SHAs in canonical inventory; no new source read for those four. 12 new source bodies fetched, 12/12 fixed SHA match, selected excerpts reviewed, no runtime tests.

| Repository / path | SHA | Preliminary classification |
|---|---|---|
| Controller inflation-manual-b/core-lock-owner-probe.js | 6d98e5a9fe1ab9af3e878775f66b436c2eb64545 | WSH read-only scoped task/lock owner evidence |
| Controller r17-writer-b/probe-diag/r17-b-echo-fixture.js | c384378bf209e0779d0fd8af40ef99d7ab213ba5 | stdout diagnostic fixture, test only |
| Controller r17-writer-b/r17-b-windows-probe.js | 7ea52188be670d4ae112eb59bf339a576fd0909a | WSH Scheduler/WMI evidence, domain scope |
| Controller task-cmd-b/r47-task-probe.js | cded030edc0ed7b39ca81dd22461caa4ea5031f4 | fixed task evidence projection |
| Controller tools/pc-volume-identity-win32-readonly.cs | cfd26037f6b2623678e218d4c2bdf00440563f8d | Win32 volume probe; interop/handle lifecycle requires full review |
| Product scripts/build-verified.sh | 6c69cf3ad6855c25c312b67f02fd1afffb97b63d | bounded build wrapper |
| Product scripts/ci-browser-tools.sh | 523e2c9d0530b08b07fa8b36bc62d81af3ff9e86 | isolated hosted test dependency provisioning; writes links/environment |
| Product scripts/fixed-workflow-issue-bridge.cjs | 226f900ad9c59d5c545deef1b8cb98b019b8645d | fixed admission/report contract; existing permission boundary |
| Product scripts/install-ci.sh | d02e1703800ada1677c8bfcb9451c791a10ac314 | installation environment, lock and integrity checks; not generic execution |
| Product scripts/pc-writer/BIOTECH_R7_TASK_MIRROR.js | 33ac45ed26550df0cff106b4360ba071a330e3d1 | restricted task mirror, WSH COM; mutation-capable |
| Product scripts/sites-env.sh | 728416424d5d2f4c9a746d53621668225645356c | isolated environment setup and command delegation; effects not generic |
| Product tests/fixed-workflow-issue-bridge.test.cjs | 7f48cd912e3e9fe07d594c71718fbb6e4f50748a | request rejection fixtures; not executed |

Reuse candidates: sanitized OS evidence projection, bounded build, isolated dependency provisioning pattern, strict request schema and negative fixtures. Keep WSH JScript distinct from Node.js, preserve fixed workflow admission, no arbitrary shell or new permission. No operational changes.

Next: reconcile TS/TSX/SQL by role, prioritize shared helpers over product UI and data contracts; review prior evidence/design documents against six issue acceptance criteria. Existing MJS/shell totals unchanged. Proposed broader coverage 3577/3914, remaining 337. Overall six workstreams not certified complete.
