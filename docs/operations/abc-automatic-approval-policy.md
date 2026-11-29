# A/B/C automatic approval policy

## Goal
Remove repeated human approval for already-authorized work while keeping operational authority bounded. Approval automation never expands a request's scope.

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

## B class — automatic by default within existing approval and manifest
Automatically process an existing approved B task when all are true:
- Owner-approved manifest already exists and is current;
- exact request ID, effect key, repository, host, target files, source SHA256 and policy revision match;
- operation is within the previously approved file overlay and one-shot scope;
- lock/lease, backup and rollback preconditions pass;
- durable consumption receipt is recorded before dispatch;
- post-install readback and result JSON/TXT are collected.
No new target, file, permission, command, persistence, administrator privilege or repeat execution may be inferred. A new or expanded effect requires new explicit authorization.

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
