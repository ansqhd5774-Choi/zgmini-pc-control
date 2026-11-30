# A/B/C automatic approval policy

## Goal
Remove repeated human approval for already-authorized work while keeping operational authority bounded. Approval automation never expands a request's scope.

## 2026-12-01 Receiver 연결 정정
- A advisory는 독립 `ci-approval/a-auto-approval.mjs`의 source/blob만 고정한다. B/C 수정으로 A 해시를 재승인하지 않는다.
- B Receiver는 이미 설치되는 `tools/maintenance-contract.mjs`의 판정을 재사용한다. runtime 모듈 수를 늘리지 않는다. 검증된 manifest를 다시 별도 Owner boolean으로 증명하지 않는다.
- Public Owner의 직접 요청은 canonical 저장소/Owner ID, REST Issue 작성자 ID·본문·상태·라벨 재조회와 기존 Controller-only selective manifest를 모두 확인한다. 다른 B/C 업무와 봇 경로는 기존 별도 승인 계약을 유지한다.
- Claim은 exclusive 생성·fsync·실제 바이트 재조회 후에만 실행 판정에 사용한다. Claim 이후 불명/실패는 보존하며 자동 재실행하지 않는다. 별도로 검증된 기존 preinstall continuation만 예외다.
- 백업 계획의 정적 확인은 실제 백업 완료와 다르다. 기존 updater의 백업 파일 hash 검증이 실제 Runtime 교체 전에 수행되어야 한다.

## Two independent axes
- PR change risk (L0/L1/L2) governs code review and merge safeguards.
- Operational class (A/B/C) governs what a deployed runner may do.
A low-risk PR does not authorize a PC operation. An operational approval does not waive required CI.

## A class — automatic by default within existing allowlist
Automatically issue/validate the execution manifest and submit once when all are true:
- operation is already present in the installed A allowlist;
- fixed read-only query/health/status scope; no caller-controlled URL, account, query, date range or target;
- authenticated registered host and expected workflow/source identity;
- integrity and policy revision match;
- receipt is durably written before dispatch.
No writes to PC state, provider, database, D1 or SQLite. Unknown result is read-only reconciled; never replay the effect.

## B class — automatic inside a bounded, predeclared manifest
The maintenance Receiver now consumes the B classifier in its live `controller-update` admission path. The automatic subset is deliberately limited to an existing, source-pinned Controller-only selective manifest. It does not require a second generic `existingOwnerApprovedManifest` approval flag after the exact request/manifest and authenticated origin have already been validated.

Before the effect claim, all of these must match:
- exact request ID and raw manifest SHA256;
- B grade and `PC_CONTROL_CONTROLLER_UPDATE` scope;
- fixed `pc-controller-maintenance` purpose, `controllerOnlyInstall=true`, selective-source schema, and only the declared `controller/*.mjs` / `config/operations.json` paths;
- exact installed SHA, target SHA, file-hash manifest fingerprint and PASS check record;
- authenticated Owner-originated request in Private mode, or an authenticated installed-Publisher request whose target, installed SHA and manifest SHA match its one-effect policy;
- no prior request ledger, no existing effect consumption, and a readback-confirmed free install lock;
- a versioned-snapshot rollback plan pinned to the installed SHA.

After the exact effect key is claimed with an exclusive durable receipt, the classifier returns `AUTO_APPROVE` only when the receipt's key, request ID, Issue number and actor all read back consistently. A different request ID cannot replay the same effect.

The automatic gate covers only that declared selective subset. Other B purposes retain their existing validation/explicit-authorization path and are not silently expanded into the allowlist. The updater independently verifies actual source bytes and creates/readbacks the backup before its first Runtime write. A backup failure remains `RECOVERY_REQUIRED`; a failed or ambiguous execution is never retried or replayed automatically. Post-install readback and result JSON/TXT remain required for completion.

## C class — only enumerated automatic subset
C is not globally manual, but it is not generally auto-approved. The following may be placed on a versioned C-AUTO allowlist only after the Owner has approved the exact runbook and effect boundary in advance:

1. Fixed, non-admin, read-only preflight and integrity checks.
2. Fixed, non-admin, one-shot recovery runbooks that restore a known prior state without changing system-wide security policy, user privileges, trust roots, credentials, firewall, services, startup persistence or protected ACL policy.
3. Evidence/lease archival and readback steps that are deterministic, bounded, and do not delete or overwrite the only original evidence.

For every C-AUTO entry require:
- immutable runbook ID and SHA256;
- exact host/session identity and fixed target set;
- explicit maximum effect count of one;
- precondition/CAS checks for every affected object;
- verified backup or recoverable prior state;
- non-admin execution unless a separate explicit Owner authorization states otherwise;
- durable pre-dispatch receipt and post-execution readback;
- timeout and bounded resource limits;
- fail-closed behavior on drift, conflict, partial result, unknown outcome or missing evidence;
- no automatic retry, replay, broadened target or fallback execution path.

A failed or ambiguous one-shot C operation is quarantined for evidence collection. It is not auto-approved again.

## Never auto-approve C
- new administrator, Owner, service-account or trusted-identity privileges;
- system-wide execution policy changes, security-control disablement, trust-root/signing changes;
- credential/secret rotation or exposure;
- arbitrary PowerShell, shell, remote desktop or general-purpose command execution;
- unknown targets, dynamic file lists, broad ACL changes, destructive deletion, irreversible migration;
- new runbook/effect not already approved in the C-AUTO allowlist;
- any request whose provenance, manifest, host identity, source hash or CAS cannot be proven.

## Approval engine behavior
- A/B: auto-approval is the default only for exact existing authorized scope; out-of-scope requests are rejected, not queued for silent approval.
- C-AUTO: auto-approval only for exact allowlist entry and pre-authorized runbook/effect contract.
- C-MANUAL: all other C requests require explicit Owner authorization.
- Classification uncertainty never upgrades a task to auto-approved.
- PR review risk L0/L1/L2 remains separate from A/B/C execution authorization.

## Rollout
1. Add policy and unit tests in advisory mode.
2. Inventory current A/B/C allowlists and map each entry to exact runbook/hash/effect.
3. Enable A/B auto-processing only where existing manifest/allowlist evidence is complete.
4. Enable C-AUTO entries one at a time after evidence and pre-authorization checks.
5. Report exclusions and blocked entries; do not silently broaden policy.

## Required audit fields
class, allowlist revision, runbook ID/hash, request/effect ID, host/session identity, target set, manifest hash, policy revision, precondition/CAS result, receipt ID, execution count, result hash/readback, final decision and reason.

## Main inventory audit — 2026-11-29

- Main `config/operations.json` contains 68 registered grade-A operations.
- The current configuration explicitly has `mutationsEnabled: false` and `maxAutomaticRetries: 0`. The 68 A operations are not evidence that write-capable automation is enabled; they are the fixed operation registry and must retain their individual read-only contracts.
- Main contains 143 JSON records under `approvals/writer-updates`; this is an inventory count, not a count of currently executable approvals. Each record must be checked for status, runCount, source SHA, target, and whether it has already been consumed before automation.
- Main contains 3 records under `approvals/approved-runtime-b`; these require the same exact-scope and one-shot checks before any automatic processing.
- Main contains 46 records under `approvals/maintenance-handoffs`. The set includes historical/approved candidates and at least one explicitly not-approved draft. Folder membership alone must never confer approval.

## C-AUTO candidate evidence audit

### Historical candidate: #4263 continuation
`tools/controller-public-b-recover-4263.mjs` is explicitly a narrow C-grade continuation of the already-approved and already-SWITCHED #4263 operation. It is bound to request `pc-update-3f1c0413-37dd-4b44-900e-75c709d492ff`, issue #4263, target `555f95708984580cd7d5a0fd05a80b718e867710`, manifest SHA256 `e36ab64432b5c4e8891140fdec5d226de77f1821fe73f0d11a836a0fc14a8939`, and existing approval PR #4260 / recovery source PR #4265. Issue #4263 is closed as completed. This is a historical proof pattern only; it must not be replayed or added as an active allowlist item.

### Held candidate: maintenance handoff #905c
`proposals/maintenance-handoffs/905c0b1806a3988f39400dc82536fd753b9ff764.json` explicitly says `approved: false`, `USER_DEFERRED`, and prohibits merge/installation/activation until separate operating evidence and new explicit Owner authorization. It is not eligible for C-AUTO.

### Current C-AUTO activation decision
No current C-grade operation is promoted into the active automatic allowlist by this change. The repository contains bounded historical C continuation patterns, but the identified #4263 item is completed and #905c is expressly held. Do not treat the absence of a current eligible C item as a reason to create an independent-reviewer gate. The next C-AUTO candidate must be an exact, live, not-consumed runbook with a pre-existing Owner authorization and contemporaneous CAS/backup/receipt proof.

## Approval workflow correction
Sensitive PR classification routes to the existing Owner decision, not to a newly created independent reviewer requirement. No global reviewer requirement is introduced. Existing repository rules remain authoritative.

## Runtime operation-dispatch audit — 2026-11-29

A static audit of Main `3bef39966e43994152950dd821c24871cd83a1bc` compared the 68 keys in `config/operations.json` with explicit `request.operation === '<id>'` dispatch branches in `controller/operations.mjs` and `controller/engine.mjs`.

- All 68 registered IDs had an explicit dispatch branch.
- No registered ID was missing or appeared in multiple explicit dispatch conditions.
- This is a source-level dispatch-coverage result only. It does not prove each handler's full behavioral safety, live host installation, or successful execution.
- A new source test now pins registry/dispatch parity and checks bounded grade-A resource metadata, Public A-only admission invariants, registry-based request validation, and duplicate-request non-replay.
- The test is deliberately read-only and does not connect the PR #4749 classifier to operational admission. The existing Controller remains the authority; no new execution authority is granted.
- Registry count changes require intentional review of the audit baseline and dispatch coverage.


## A-handler effect audit — persistent R6 evidence modes

Main handler inspection found a material exception inside the A-registered `employment-r6-candidate-stage-readonly` operation. The ordinary candidate inspection is read-only, but its optional `pit0605Raw` and `pit0408Private` request modes call `retainPit0605PrivateEvidence` / `retainPit0408PrivateEvidence`, which create files under the operating PC's `dataRoot/pc-writer/pit-evidence` using exclusive file creation and readback.

That is a persistent PC filesystem effect. It is not covered by the A contract's read-only boundary, even though the operation ID ends in `readonly` and its SQLite/provider/D1 write counters remain zero.

Correction in this PR:
- Reject either persistence flag with `A_READONLY_EFFECT_NOT_ALLOWED` before importing/dispatching the Worker.
- Keep the ordinary R6 read-only candidate path and `pit04Offset` read-only inspection available.
- Do not delete, overwrite, or modify existing evidence files.
- The two persistence modes require a separately named and explicitly Owner-approved one-shot B runbook before they can be offered again.

The static test checks the exact write implementation, both triggering flags, and that the admission denial precedes Worker dispatch. This is a source-level correction; Main merge does not install it on a live PC.

Other nontrivial A handlers also require separate effect treatment: `source-audit` performs fixed-repository GitHub GETs with a request-selected branch; `theme-common-tests` and `theme-platform-shadow-readonly` execute immutable host-approved source in bounded workspaces; `core-conflict-proof` and `isolation-proof` write only job-workspace fixtures; and the readback family performs bounded external GET/read operations. Grade A must not be interpreted as "no local workspace writes" or "no external read calls" without the operation-specific contract.

Current runtime admission remains A-grade registry based and the PR #4749 classifier remains advisory-only; no broad classifier activation or new execution authority is introduced here.

## A-grade handler effect classification — 2026-11-29 follow-up

A source audit of the remaining nontrivial handlers separates their actual effects instead of treating every A handler as a zero-effect operation:

| Handler family | Observed effect | Boundary |
| --- | --- | --- |
| `core-status`, `employment-r6-collection-evidence-readonly` | Write a bounded phase marker | Per-request Worker workspace only |
| `core-conflict-proof`, `isolation-proof` | Create and verify fixture files | Per-request isolated workspace only |
| `theme-common-tests` | Execute host-approved tests | SHA/manifest/branch-gated source copied into workspace; isolated TEMP/HOME; no PC data-root or Cloudflare token passed |
| `theme-platform-shadow-readonly` | Execute B-approved immutable source; read existing D1/public API data | Fixed repository, branch and entrypoint; transient in-memory checkpoint; outcome requires zero D1/scheduler writes and reports D1/public API read counts |
| `w05-wpsfd42-service-readonly` | Execute B-approved stored-data reader | Exact two-file manifest; generated output and TEMP confined to workspace; no Cloudflare token passed |
| `source-audit` | Two GitHub API GET requests | Repository pinned by request validation to installed policy; no candidate code execution or local writes |
| `employment-r6-candidate-stage-readonly` | Optional private evidence persistence | `pit0605Raw` and `pit0408Private` are denied before Worker dispatch; ordinary read-only inspection remains available |

Important distinctions:
- HTTP POST is the Cloudflare D1 transport method; the shadow's approved query path uses the fixed `READ` query and `write:false`. It is counted as D1 read activity, not a D1 write.
- The shadow CLI explicitly injects `createTransientThemeCheckpointStore()`; it does not use the default durable checkpoint store. The result contract requires `TRANSIENT_MEMORY_ONLY`, `d1Writes:0`, and `schedulerWrites:0`.
- `providerCalls:0` does not mean no external reads. D1 and public API reads are exposed separately as `d1Reads` and `publicApiReads`.
- Workspace writes, external GET/POST transport used for SELECT, and PC operational persistence are three different effect classes. Only the last class is prohibited by the A read-only boundary.

A focused source regression test now pins these contracts. These remain source-level checks, not a live host execution or PC installation receipt.

## C-AUTO admission versus post-execution readback — 2026-11-29 correction

The C-AUTO contract has two temporally separate evidence phases:

- **Preflight/admission:** active allowlist entry, pre-existing Owner authorization for the exact immutable runbook and hash, non-admin identity, fixed target, one-shot bound, CAS, backup/recoverable state, durable pre-dispatch receipt, and no prohibited security-policy change. These facts must be true before dispatch.
- **Post-execution verification:** readback is collected only after the effect has run. It reports VERIFIED, FAILED, or NOT_OBSERVED; it is not a preflight input and cannot be required to decide whether the operation may start.

A failed or missing post-execution readback quarantines the consumed one-shot operation for evidence/recovery. It does not authorize retry, replay, or a second execution. The admission classifier remains a bounded eligibility decision only; it is not connected to runtime dispatch by this change. No active C-AUTO entry is created or enabled.

## Live admission consumer audit — 2026-12-01

The classifier is not itself an execution engine. Existing A/B/C admission consumers retain their own source, host, manifest, lease and effect checks. The policy is an eligibility decision inside those existing boundaries.

### A — registered read-only admission

- Public transport/advisory: `.github/workflows/pc-job.yml`, Job `public-approved-a`, step `Record installed A approval advisory (non-authoritative)`.
- Existing execution authority: `controller/entry.mjs` `main` validates the Owner-authenticated Issue contract and registered A operation; it explicitly rejects non-A/publicly unsupported effects before `executeJob`.
- Runtime controls: `controller/engine.mjs` `executeJob` validates the installed policy, request identity, request/seat/resource leases and fixed operation metadata before Worker spawn.
- The A advisory output is non-authoritative (`advisoryOnly=true`, `executionAuthorized=false`) and must not bypass the existing Controller path.
- Acceptance remains incomplete until a naturally occurring Owner-authenticated `issues` event produces the installed-host advisory receipt. Synthetic events and replay are prohibited.

### B — existing Owner-approved one-shot admission

Two separate layers must not be conflated:

1. **Request publication:** `tools/maintenance-request.mjs` `submitExistingControllerApprovalFromCi` checks the existing approved manifest bytes, installed/public policy pins, exact target and request envelope, merged approval provenance, exact source CI evidence and a durable effect receipt before the only Issue POST. A repeated event reuses a verified original receipt or returns `STATE_UNKNOWN`; it does not post again.
2. **Operating receiver:** `tools/maintenance-agent.mjs` `processIssue` validates the exact approved manifest/request, verifies public V2 one-effect policy where applicable, claims the effect atomically with `claimControllerEffect`, and packages the original approved bytes before updater execution. A second request ID for the same installed-to-target effect is suppressed. Public B remains held unless the installed V2 exact-effect grant and its matching CI receipt are verified.

The generic `existingOwnerApprovedManifest` Boolean is not a required second approval for the live bounded Controller B Receiver path. That path derives authorization from the already validated Owner-approved B manifest or the authenticated installed-Publisher one-effect grant, then independently verifies `boundedPolicyMatch`, exact request/effect/target, source hashes, authenticated policy origin, installed-SHA and free-lock preflight, rollback-plan binding, durable one-shot effect claim, and receipt readback. An unapproved draft, new target, expanded permission, or second effect cannot be promoted. Lock/lease, backup, one-shot and receipt checks remain separate runtime conditions and cannot be asserted by a CI observer that has not observed them.

### C — no active candidate

Main currently has no live C-grade operation in the 68-operation registry. Historical completed #4263 and the explicitly deferred #905c candidate do not qualify. Keep the active C-AUTO allowlist empty until a new exact, pre-authorized, not-consumed runbook is evidenced.

### Classifier regression contract

The live bounded Controller B Receiver independently denies each required fact: bounded policy match, exact request, exact effect, exact target, source-hash match, authenticated policy match, installed-SHA/lock preflight, rollback-plan binding, one-shot claim and durable receipt readback. A missing or false fact returns `DENY` with `executionCount=0`. The generic advisory classifier's `existingOwnerApprovedManifest` field remains applicable only to its separate generic B observation shape; it is not an additional mandatory Boolean in the live bounded Controller B path. A positive decision does not mint an approval or bypass the Receiver.
