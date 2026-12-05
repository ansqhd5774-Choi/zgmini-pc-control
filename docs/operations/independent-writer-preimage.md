# Independent Watchdog Writer A observation

**2026-12-05 Native Core 범위:** [#5900 운영 정본](immutable-core-release.md)의 기존 승인 범위 A 요청과 Native B 효과를 함께 적용한다. A의 logical M/A 범위·원본 ledger는 보존하며 Native의 실제 BEFORE는 현재 보호 manifest와 fresh 준비에서 검증한다. 최초 BOOTSTRAP은 A의 원본 source/Config/파일도 대조한다. 아래 과거 고정 A 계약은 해당 세대의 이력이며 Legacy HEAD/config.source 조회만으로 Native 실행 pin을 인증하지 않는다. 공개 SUMMARY_ONLY는 보호 상세 원장을 대체하지 않는다.

`pc-independent-cas-readonly` retains the exact four-field
`ZGMINI_INDEPENDENT_CAS_REQUEST_V1` envelope. The new fixed operation is
`writer-install-preimage-readonly`. Requests cannot supply paths, commands,
Writer B approvals, source refs, config changes, or Task actions.

The scope is the already approved four-file
`approvals/writer-preimage/us-breadth-r2-backfill-20261127.json`, SHA256
`2091a2efb32ccbf4f9304fc12935bb65196adaa6ac649060c8afa8417fd44d5d`.
The observer reuses existing read-only Controller modules as a byte-identical
snapshot of source `9f38d09f` under `tools/independent-writer/`. This avoids
replacing the existing operating Controller or trusting its different generation.
The four snapshot files keep their original relative imports. Tests compare their
bytes against reviewed Controller source and verify the complete transitive bundle.

The 16-module bundle consists of the prior 11, the fixed Writer adapter, and its
four existing read-only dependencies. Every module is hash-verified before import.
Operator mode `UPGRADE_11_TO_16_WRITER_A` / `--prepare-writer-upgrade` binds all
11 prior hashes, verifies backups, rejects added-file collisions and supports
pre-rotation rollback. Retired 10-to-11 approvals cannot authorize this generation.

The observer checks maintenance CAS/Receiver/leases before and after Writer
observation; it reads the fixed Core Task XML, fixed checkout/Git identity,
source Config/checkpoint and the approved four-file preimage through the existing
bounded reader. It never imports or executes candidate Writer code, opens SQLite,
calls providers, or changes Tasks/config. The evidence remains
`FIXED_CHECKOUT_NOT_LIVE_CORE_PROCESS`; a static chain or matching HEAD is not
proof of an active Core process using that source.

Immutable terminal receipts add only a strictly validated Writer projection:
four logical file IDs, states/hashes, source SHA identities/flags, Task/config
hashes and `installationAuthorized=false`. No absolute path, raw Task XML,
config body, token or source body is published. UNKNOWN, ABSENT and PRESENT
remain distinct. PASS means the observation completed, not that B installation
or Writer execution is authorized.

The existing authenticated Watchdog posts the validated receipt to the original
Issue with a request marker. Existing Owner-authored markers prevent duplicate
upload; durable terminal receipts prevent job replay when reporting is retried.
Other operations and historical seven-field receipts remain compatible.


## Refreshing an already installed sixteen-module bundle

The first Writer A integration used `UPGRADE_11_TO_16_WRITER_A`. Once #4844
installed and verified the sixteen-module generation, later source-only changes
must not reuse that 11-module preimage contract. Use the separate
`UPGRADE_16_TO_19_CAS_WITH_WRITER_A` mode and run
`node tools/independent-cas-install.mjs --prepare-writer-refresh`.

The refresh preflight pins all sixteen currently installed module hashes plus
the Watchdog source, whole INSTALL manifest and receipt ACL digest. The approval
must bind all sixteen file hashes. The apply path backs up all sixteen files,
replaces those same sixteen paths, and performs one Guardian rotation. It does
not add/remove modules. A new Writer A observation is separate and is required
to confirm the new parser is active. Never rerun a consumed upgrade or observer
request.

The read-only preparation reuses the exact INSTALL and Watchdog byte snapshots
already read and validated by the initial readiness check to produce their
SHA-256 pins; it does not reopen those same two files in the same preparation
pass. The sixteen bundle modules retain per-file before/after identity checks,
and the separate apply transaction deliberately rereads and rechecks the
approved preimage immediately before any write. This removes redundant
preparation I/O without weakening the write-time compare-and-swap boundary.


## Independent preimage for a sixteen-module Watchdog refresh

Use the already installed independent Watchdog issue contract with the fixed operation
`writer-bundle-refresh-preimage-readonly`. The request envelope remains exactly
`schema`, `operation`, `requestId`, and `expectedManifestSha256`; it accepts no
caller-selected path, command, file list, source root or execution flag.

The terminal read-only receipt returns:
- exact current bundle manifest SHA-256;
- raw `watchdog/INSTALL.json` SHA-256;
- `watchdog/runner-watchdog.mjs` SHA-256;
- current approved source commit SHA;
- current four-path receipt ACL SHA-256;
- all sixteen fixed bundle module paths and their observed SHA-256 values.

Each file is read with parent/leaf reparse checks, regular-file and single-link checks,
size bounds, file identity/mtime/ctime stability before and after the read, and a
second complete byte read. The ACL pin is observed before and after. The existing
maintenance CAS observer must PASS both before and after the bundle preimage read.
The receipt never grants installation authority and does not perform Guardian,
ACL, Task, Writer, Provider, DB or D1 changes.

## Minimizing operating Runner use

The `pc-independent-cas-refresh-preflight.yml` workflow is split by effect:
- The self-hosted Windows job is limited to checking out the pinned source and
  reading the installed 16-module/INSTALL/Watchdog/ACL preimage. It has
  `contents: read` only and a five-minute hard timeout.
- The job exports only the bounded preflight JSON (maximum 64 KiB) as a
  base64 job output. The transfer contains the validated read-only preimage,
  not credentials or an install approval.
- Source hash expansion, GitHub CLI lookup, deduplication and Issue comment
  delivery run on an ephemeral `ubuntu-24.04` hosted job with
  `issues: write` permission and a three-minute timeout.
- The hosted reporter checks out the exact same event SHA and verifies the
  reported source SHA before posting. The self-hosted job cannot write Issues.

This keeps the installed-state read on the machine where that state exists,
while moving all GitHub/network reporting work off the operating PC. There is
no schedule or retry loop; the workflow remains owner-issue-triggered and the
preflight concurrency group remains single-flight. The final apply-time CAS
and separate installation approval are unchanged.

## Identifying blocked transition markers

A preflight blocked by `INSTALL_TRANSITION_OR_RECOVERY_ACTIVE` now records the
exact active marker IDs from a fixed allowlist, without exposing absolute paths
or reading marker contents:
- `PAUSE`, `GUARDIAN_STOP`: Watchdog/runtime stop or pause state.
- `DRAIN`: Controller maintenance drain state.
- `CONTROLLER_INSTALL_LEASE`: an installation/handoff lease is present.
- `RECOVERY_REQUIRED`, `MAINTENANCE_RECOVERY_REQUIRED`: unresolved recovery state.
- `HANDOFF_RECEIVER_PROBE_GUARD`: receiver handoff/probe recovery guard.

These markers are diagnostic evidence, not removable blockers. The refresh
preflight only reports their presence; it does not clear, rename, archive,
recover, or bypass them. The appropriate owning recovery process must reconcile
a marker before a later, separately requested read-only preflight is run.

When `CONTROLLER_INSTALL_LEASE` is active, the sanitized diagnostic also
reports:
- `state`: `HELD`, `OWNER_UNVERIFIED`, or `UNVERIFIED`;
- `ownerProcess`: `ALIVE`, `DEAD`, or `UNKNOWN`;
- `recoveryMarker`: `PRESENT`, `ABSENT`, or `UNKNOWN`.

No PID, nonce, owner file contents, ledger contents, or absolute path is
published. A DEAD owner with a PRESENT marker is still a recovery case; it
must be handled through the original request ledger and the approved
maintenance-recovery inspection/approval path. A DEAD owner without a marker
is not automatically reclaimed either. Only the existing evidence-based
recovery process may decide whether archival is eligible.



## Terminal outcomes and delivery recovery

Every admitted request produces at most one terminal marker:
- `PASS`: the exact sixteen-module preimage was read and validated.
- `FAILED`: the operating preflight step ran and returned a validated bounded
  failure code. This is not a PASS and grants no installation authority.
- `UNKNOWN`: checkout, execution, cancellation, or result transfer prevented
  confirmation. UNKNOWN never means the local state is safe or unchanged.

The hosted delivery Job runs after a failed or cancelled preflight Job when the
workflow admission Job itself was admitted. It uses the recorded checkout and
preflight step outcomes plus a bounded status payload; it does not rerun the
operating PC check. If the trusted reporter checkout itself fails, a small
inline hosted fallback independently validates the Owner Issue envelope and
writes only an UNKNOWN receipt.

Each request ID has one terminal comment marker shared by PASS/FAILED/UNKNOWN.
An ambiguous comment-post response is reconciled by reading the Issue once.
The same request is never blindly posted again. There is no automatic retry or
PC replay. After diagnosing the cause, a new Owner Issue with a new request ID
is required for a fresh one-shot observation. If the Issue API remains
unavailable, Actions logs remain the execution record and the delivery state
is explicitly unconfirmed; no duplicate write is attempted.



The read-only receipt is evidence only and is not an installation approval.
The refresh apply path requires a separate Owner-approved
`ZGMINI_INDEPENDENT_CAS_INSTALL_V1` artifact with
`approved: true`, the exact `UPGRADE_16_TO_19_CAS_WITH_WRITER_A` mode, matching
request/source/Runner identities, all sixteen preimage file hashes, and the
complete transitive source hash set. The apply validator checks that artifact
and the remote request binding independently; a terminal read-only receipt
(`ZGMINI_INDEPENDENT_CAS_RECEIPT_V1`) cannot be substituted for it.

This operation must only be requested after the source change is installed in the
Watchdog bundle. Main merge alone does not update the already running 16-module
bundle. The operator-authorized 16-to-19 refresh remains a separate one-shot
installation step; the observer does not attempt to bootstrap or self-install itself.
