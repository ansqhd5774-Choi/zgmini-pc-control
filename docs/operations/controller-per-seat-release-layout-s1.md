# Controller per-seat immutable release layout — S1 design

Status: **design only — no runtime activation**

Parent issue: [#7466](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/7466)  
Parent architecture: [controller-per-seat-maintenance-architecture.md](controller-per-seat-maintenance-architecture.md)

## 1. Decision

The six-seat drain may be relaxed only after a Runner is bound to an immutable Controller release for the entire lifetime of its process tree. A mutable shared `controller/`, `config/`, and `host.json` tree cannot support seat-local replacement while another seat is executing.

S1 defines the release and pointer contract. It does not change the updater, Supervisor, Windows installation, Runner registrations, workflows, or current drain policy. The existing six-seat fail-closed path remains the only installable mode.

## 2. Current source constraints

The current implementation has these concrete constraints:

- `controller/entry.mjs` resolves `root` as the parent of its own `controller/` directory and reads `config/operations.json` and `host.json` from that shared root.
- `controller/supervisor.mjs` owns one `leases/supervisor` lock and nonce, starts seats 1–6 under the same `ZGMINI_CONTROL_ROOT`, and its shutdown path recursively terminates every child tree.
- `controller/engine.mjs` has per-request and per-seat leases, but those leases serialize work inside the shared source root; they do not pin a Controller release or isolate a process tree.
- `tools/install.mjs` installs one Controller tree/config and one host manifest with one source SHA and a shared data root.
- `tools/update.mjs` drains all six seats and atomically renames the shared Controller/config/host paths only after the full-cohort stop guard.
- `tools/runner-watchdog.mjs` has a separate process home but validates the same shared Controller source tree.
- Existing workflows include absolute paths to the shared Controller entry/runtime. They must be exhaustively migrated to a stable release-aware bootstrap before per-seat deployment is possible.

These are release/process dependencies, not just an API quorum. A seat pointer alone is insufficient until every execution entry point honors it.

## 3. Target filesystem layout

All paths are derived beneath a fixed, non-user-selectable control root. No path, command, Runner name, release SHA, or seat list is accepted from a maintenance Issue body.

```text
pc-control/
  bootstrap/                       # small, separately pinned host entrypoints
    supervisor-bootstrap.mjs
    seat-launcher.mjs
    release-pointer-reader.mjs
  releases/
    <40-char-source-sha>/
      release-manifest.json
      controller/
      config/
  seats/
    01/
      active-release.json
      owner.json
      supervisor-status.json
      leases/
    02/
      ...
    06/
      ...
  shared/
    data-root-reference.json       # reference only; business data remains external
```

Rules:

- A release directory is immutable after its manifest is verified. A second write to an existing release SHA is a hard failure.
- A release directory name is derived from the 40-character source SHA. It is never accepted as a free-form path.
- Every seat has its own pointer, owner identity, status and lease namespace.
- Existing business data under `E:/ZGmini/data` is not copied, moved, renamed, or versioned as part of a Controller release.
- The old shared layout remains readable during migration; no migration is activated merely by merging this design.

## 4. Versioned data contracts

### 4.1 Immutable release manifest

Conceptual schema: `ZGMINI_CONTROLLER_RELEASE_V1`.

Required fields:

| Field | Contract |
|---|---|
| `schema` | Exact literal `ZGMINI_CONTROLLER_RELEASE_V1` |
| `sourceSha` | Exact 40-character source commit SHA |
| `releaseId` | Equal to `sourceSha`; no caller-supplied aliases |
| `files` | Complete sorted relative-path → SHA-256 map for every installed Controller/config file |
| `operationsSha256` | SHA-256 of the exact policy file bytes |
| `dataRootRef` | Fixed existing shared data-root identity; not a selectable path |
| `compatibility` | Explicit protocol compatibility declaration for Controller, reports, leases, Tasks and Writer/Core boundaries |

The manifest is verified before any seat pointer changes. It may not contain arbitrary commands, URLs, hooks, or host paths.

### 4.2 Per-seat active release pointer

Conceptual schema: `ZGMINI_PC_SEAT_RELEASE_POINTER_V1`.

Required fields:

| Field | Contract |
|---|---|
| `seatId` | Integer 1–6, mapped to the fixed Runner name |
| `runnerName` | Exact `zgmini-pc-0N` derived from `seatId` |
| `generation` | Monotonically increasing positive integer |
| `releaseId` | Exact source SHA whose immutable directory is being selected |
| `releaseManifestSha256` | Exact digest of the verified release manifest |
| `previousReleaseId` | Last known-good release for this seat |
| `pointerNonce` | Fresh UUID used for compare-and-swap |
| `updatedAtUtc` | UTC timestamp |

The release directory is recomputed from the fixed root plus validated `releaseId`; a pointer cannot redirect execution outside the root. Pointer writes use a same-volume temporary file, flush/close, atomic rename, and exact post-write readback. A stale generation, nonce, previous SHA, or manifest digest blocks the switch.

### 4.3 Per-seat owner record

Conceptual schema: `ZGMINI_PC_SEAT_OWNER_V1`.

It binds `seatId`, Runner name, PID, parent PID, process start identity, OS boot identity, owner nonce, source SHA, release manifest digest, and pointer generation. PID alone is not ownership evidence. Duplicate owners, PID reuse, missing parent evidence, boot mismatch, and nonce mismatch all fail closed.

## 5. Runtime pinning rules

1. The stable bootstrap reads and validates the seat pointer exactly once at process start.
2. It verifies the release manifest and every file digest before starting a Runner process.
3. It passes a derived absolute `ZGMINI_RELEASE_ROOT`, `ZGMINI_RELEASE_SHA`, `ZGMINI_SEAT_ID`, pointer generation and owner nonce to the child environment.
4. A process never re-reads a mutable global pointer to resolve modules during a running job.
5. All workflow entrypoints that execute Controller code must use the stable release-aware launcher. Absolute references to the old mutable `E:/ZGmini/automation/pc-control/controller` tree are a migration blocker.
6. An active job stays on its original immutable release until process exit. A new job may use a new release only after its seat has restarted and its local release attestation is verified.
7. Old releases are retained while any process, report, rollback record, or recovery journal references them. Garbage collection is a separate reviewed operation; install/rollback must never delete the previous release.

## 6. Seat-local switch protocol

A future seat-local update must execute this sequence for one statically approved seat/cohort:

1. Authenticate the exact B request and manifest; verify the target release bytes.
2. Read the seat owner, pointer, Runner API state, seat lease and active-job evidence.
3. Stage the complete immutable release under a new SHA directory; verify every byte and import closure without changing any active pointer.
4. Ask only that seat's supervisor to stop accepting new work. Do not stop the shared parent or any non-target process tree.
5. Wait for that seat's active job, request lease and child process tree to reach verified idle. Other seats may continue only if N/N-1 shared-state compatibility is proven.
6. Revalidate owner nonce, PID/start identity, pointer generation, release SHA, lease state and target seat Idle.
7. Atomically CAS only the target seat's active-release pointer.
8. Restart only the target seat from the new immutable release.
9. Verify exact Runner identity, new release attestation, fresh listener, protected-state digest and a fixed read-only postcheck.
10. On any uncertain outcome, keep the target seat isolated and restore its previous pointer only through the independently attested recovery owner. Never kill or rewrite other seats.

A busy target seat is not force-stopped. The updater may select another seat only when the signed/static maintenance policy explicitly permits it; an Issue cannot choose the seat.

## 7. N/N-1 compatibility boundary

Mixed releases are permitted only when a machine-checked compatibility suite proves both directions for every shared contract that can be touched by a concurrently running job:

- Controller request and result JSON/TXT schemas;
- operation policy and admission fields;
- request, seat, heavy, Supervisor and maintenance leases;
- Core/Writer/Task/SQLite/D1/API read/write ownership and file formats;
- watchdog/standby owner and recovery protocol;
- report upload, backlog reconciliation and rollback journals.

A shared-state or wire-contract change that is not backward/forward compatible defines a larger drain cohort. In that case, every seat using that state remains in the same drain set. No compatibility declaration may override a failed test.

## 8. Supervisor and recovery topology

- The global Supervisor must be replaced by independently owned per-seat supervisors (or an equivalently proven process boundary). Each owns one seat's Runner process tree and one seat lease.
- A coordinator may request seat drain, but it must not own a kill-tree edge to non-target seats.
- The stable bootstrap and recovery owner must not be a child of any seat Supervisor being replaced.
- The recovery owner must be able to verify and restore one seat pointer after updater crash, host restart, owner death or partial pointer commit without relying on the target Runner being alive.
- The Watchdog must attest each seat's release/pointer/owner tuple, not one mutable global Controller tree.
- The old six-seat updater remains available as the explicit legacy/full-cohort path until migration and rollback have passed all operating-host gates.

## 9. Acceptance tests before any runtime switch

| Test | Required result |
|---|---|
| Active non-target seat + idle target seat | Target switches; non-target job/process/pointer unchanged |
| Active target seat | Target switch blocked; no stop or pointer mutation |
| Two seats switch concurrently | CAS/lease admits at most the approved serialized operation |
| Missing/duplicate/invalid seat owner | No switch |
| Symlink/reparse/path escape in release or pointer | No switch |
| Release file hash drift | No switch; old release stays active |
| Crash before pointer commit | Old pointer remains active |
| Crash after pointer commit before restart | Independent recovery restores old pointer or proves new release complete |
| Mixed N/N-1 Controller versions | All shared contract tests pass in both directions |
| Incompatible shared-state change | Global affected cohort drain required |
| Non-target Active runner during target rollback | Non-target remains alive and unchanged |
| Workflow entrypoint still uses mutable shared path | Migration is blocked |
| Watchdog or recovery owner unavailable | No switch |
| Protected Core/Writer/Task/DB/D1/SQLite state | Exact pre/post digest unchanged |

Required evidence includes process-tree captures, owner/nonce CAS rows, per-seat source attestations, pointer before/after bytes, test output and failure-injection receipts. A source-level test alone cannot authorize operating-host rollout.

## 10. Migration gates and rollback

- S1: approve this schema/layout and create validators/fixtures only.
- S2: implement release manifest and pointer parsers with path/reparse and digest tests.
- S3: install stable bootstrap plus independent recovery owner in shadow mode; no Runner routing change.
- S4: migrate one non-production seat using an isolated test Runner and injected failures.
- S5: migrate every workflow path and prove N/N-1 contract compatibility.
- S6: run a single-seat canary while a non-target seat is actively executing an unrelated test job.
- S7: verify single-seat rollback under forced process/host interruption.
- S8: prepare a separate operating B manifest pinned to the actual installed preimage; require independent review and explicit operator authorization before enabling the new mode.

At every stage, the six-seat updater remains the default. A feature flag may be introduced only after the stable bootstrap, recovery owner, migration registry and rollback path are installed and verified; absence, ambiguity or hash drift means legacy full-cohort drain.

## 11. Explicit non-goals

- Do not change `requiredRunners` or `dedicatedPcRunnerRows()` in the current updater.
- Do not accept 5/6 quorum or ignore an Active/Offline/unknown seat.
- Do not terminate, suspend, reconfigure, unregister, or restart a busy non-target Runner.
- Do not change workflow activation/disablement rules or current B approval/manifest requirements.
- Do not change Core, Writer, provider, Task Scheduler, database, D1, SQLite, business data, or schedules.
- Do not claim that a design PR or CI pass makes selective maintenance available on the operating PC.


## S2 — Pure immutable release and seat pointer validator

Implemented as source-only contract code in `tools/controller-seat-release-contract.mjs` with focused tests in `tests/controller-seat-release-contract.test.mjs`.

The parser accepts canonical bounded JSON bytes only. It validates the immutable release schema, complete sorted file SHA map, fixed shared data-root identity, exact operations-file digest, versioned read/write compatibility for the shared Controller/Result/Lease/Core/Writer/Task/SQLite/D1/API contracts, fixed seat-to-Runner mapping, release manifest digest, pointer generation and UUID nonce. `planSeatReleasePointerCas()` checks the expected current generation/nonce, previous release, next generation, target release manifest and bidirectional N/N-1 compatibility. It returns `VALIDATED_NOT_COMMITTED`; it does not write pointers, acquire locks, stop processes, switch a release, or authorize an operating update.

The tests are wired into the existing `Maintenance Runner Seat Contract Tests` workflow. This is not yet called by the installed updater or Runner bootstrap. The legacy six-seat drain remains unchanged until the later bootstrap, per-seat Supervisor and independent recovery phases are implemented and verified.
