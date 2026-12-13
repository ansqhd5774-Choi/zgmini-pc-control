# #6876 Archive successor policy adapter — exact receipt source audit

## Current implementation state

`archive-successor-action-policy-6876.mjs` is now only a compatibility projection over the previously reviewed `hybrid-archive-policy-6876.mjs`. The earlier invented top-level `NATIVE_SCHEMA` / `LEGACY_SCHEMA` draft contract has been removed from this file; it must not be used as an actual receipt schema.

The adopted policy uses these real projected structures:
- Native completion: `completed.lane='core'`, `coreCheckoutSourceSha`, `coreCycleId`, `coreReleaseExecution.schema='ZGMINI_CORE_RELEASE_EXECUTION_V1'`, nested `coreRelease.{source,requestId,manifestSha256,activationId}`, `nativeOriginVerified`, pid/createdAtMs/runId, plus `coreResultLineage`, same-cycle Writer/Publication and fixed launch receipt.
- Legacy completion: `local-core-release-last-run.json` top-level `legacyInvocation` object nested under `launchReceipt`, schema `ZGMINI_LEGACY_CORE_INVOCATION_V1`, and exact source/run/Cycle, parent-child PID, task-origin, completion-file digest, fixed-entry proof file hashes, config hash and worktree state. The policy also rechecks these against the same Core completion record and Writer PUBLISH owner.

## Exact source audit — stable vs candidate distinction

Owning repository: `ansqhd5774-Choi/zgmini`.

| File/source | Ref | Blob | Status |
|---|---|---|---|
| `scripts/pc-writer/core-release-native.mjs` | current `main` | `09347ac6e56a331a69e795b762b5620e1eb03683` | Stable source; Legacy branch only checks HEAD then spawns local-cycle and returns exit result; no Legacy invocation receipt writer |
| `scripts/pc-writer/core-release-native.mjs` | candidate commit `8afa93f97078ca02da35358858a7298cbf5fd1be` | `6818d035a51933607551da7498b4ce62e47cb3c5` | Research candidate; adds Legacy invocation receipt builder and fixed last-run receipt writer |
| `scripts/pc-writer/core-release-native.test.mjs` | candidate commit `8afa93f97078ca02da35358858a7298cbf5fd1be` | `742d43dbd8c7c1fc834da0d893a498c0d23a6fa3` | Candidate tests; 25 test declarations |

The candidate branch compares to `main` as 25 commits ahead / 8 behind and changes exactly three files (Legacy source, its tests, verifier packet). It is not merged and is **not installed production code**. This candidate emits a receipt only when the original fixed Native entry observes zero child exit, stable before/after Legacy HEAD and tracked worktree, stable fixed config bytes, fresh Core completion file, exact same source/Cycle, WMI parent identity, child process identity, Task Engine origin and fixed producer manifest hashes. Receipt writing is through the candidate's fixed, identity-checked, fsync + rename + readback helper. The fresh Core completion input is: receipt destination is `E:/ZGmini/data/pc-writer/local-core-release-last-run.json`; the fresh Core completion input is `local-cycle-last-run.json`. The receipt is nested as `legacyInvocation` in that fixed last-run record. Unverified child outcome remains unverified and the original child exit result is retained. The candidate writer uses the fixed file `local-core-release-last-run.json` and no Task/config/DB writes are introduced by that helper.

## Verified regression evidence

The existing #6876 Windows combined packet used the exact four source blobs:
- Legacy producer `6818d035...`, test `742d43db...`
- Hybrid policy `97c3d900...`, test `2ab7380d...`

Issue comment [#6876 Windows integrated test evidence](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/6876#issuecomment-7654034485) reports owner Windows Node v24.19.0, 4/4 Blob checks, 4/4 syntax checks, Legacy 25/25, Hybrid 39/39, total 64/64, exit 0, zero operational writes. This is recorded evidence from the earlier operator packet; it is not a new run in this turn and does not mean the candidate was installed.

The current research branch now contains byte-identical copies of the reviewed Hybrid policy/test blobs and a thin adapter. New adapter tests exercise exact native and legacy receipt shapes. The updated packet pins all four exact Git blobs at immutable commit `9015588ff130c069891e593e685d2144b6bdfc0e`; the new 45-test run is pending Windows execution.

## Not yet proven / next gates

1. Candidate Legacy receipt code is not merged into `zgmini/main` and not installed in stable Native Entry.
2. Stable-entry immutable release manifest delta, exact 3-file change closure, backup/rollback and source activation approval remain unimplemented.
3. Actual current operating PC receipt and installed stable source need read-only verification; no fabricated receipt.
4. Legacy 31-commit overlay approvals and full Legacy-only Archive responsibility/restore order remain open.
5. New 45-case packet must be run on Windows with exact source Blob checks.
6. Separate #6876 effect approval and dedicated owner runner still do not exist.

No production code, Task/VBS, config, V3, DB/D1, provider, data or scheduled execution changed. The adapter remains research-only and every positive policy outcome is non-authorizing.


## Current Windows verification packet
Updated packet: `tools/operator-packets/VERIFY_ARCHIVE_SUCCESSOR_ACTION_POLICY_6876.ps1`, blob `17daf660c96818e0775499e45e58a87ff6bd668e`, current research-branch commit `c42f7079ae8cd62adca9eb8e3bd1c3ba63ca378a`.

It pins the four exact input file blobs at immutable commit `9015588ff130c069891e593e685d2144b6bdfc0e`, verifies each with `git hash-object`, syntax-checks all four JS files, then executes both TAP suites separately and asserts exact `# pass 39 / # fail 0` and `# pass 6 / # fail 0` before reporting a total of 45/45. This closes a reporting gap in the previous packet, which relied only on process exit code and did not assert test counts. The remote input blobs and declaration counts were re-read: 39 and 6. Owner Windows execution remains pending.
