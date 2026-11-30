# #4938 Installed Controller reconciliation — read-only evidence

Fixed original maintenance request:

- Issue: #4938
- Request ID: `pc-update-5424f3a8-03c6-49a3-9bf2-6257c0e84ed6`
- Pre-update Controller SHA: `15c109dcc2e64a9d2d443f50efc7fe4ce06ff807`
- Target Controller SHA: `0323d47515b6be1687f3b93084461bd095554320`
- Original postcheck Issue: #4942
- Read-only probe: `w04-4938-maintenance-status-readonly`

## Execution boundary

The probe uses the existing `pc-process-inventory-readonly.yml` admission path and pins this exact probe to the single operating Runner label `zgmini-seat-06`. The workflow and tool both require the owner-authenticated operating role and exact Issue/request identity.

The probe reads, but never modifies:

- Original maintenance ledger, controller-install owner and recovery marker, backlog.
- Versioned snapshot host manifest, every file declared by that snapshot, previous-host and PROTECTED_BEFORE.
- Current Controller host manifest and file hashes, current protected Writer/task snapshot.
- Maintenance installation manifest and runtime verification.
- Supervisor identity/heartbeat/children, the six operating Runner registrations and workflow state.

Only bounded statuses, booleans, counts and SHA-256 digests are exported. Owner PID, nonce, raw configuration, file contents, task XML and credentials are not exported.

## Recovery decision rules

A read-only observation is not a recovery authorization. In particular:

- Do not delete the DEAD lease or RECOVERY_REQUIRED marker.
- Do not replay Issue #4938 or rerun the original postcheck.
- Do not restore the pre-update Controller solely because the historical postcheck is UNKNOWN.
- Do not infer six Runner health from a roster API permission error.
- Do not treat #4942's SUMMARY_ONLY comment as proof of the full historical protected-state postcheck.

A future installed-state reconciliation requires exact owner/marker/ledger lineage, dead original owner, original backlog reconciliation, byte-verified snapshot and current Controller, unchanged or separately approved protected state, active Workflow, healthy Supervisor and six verified operating Runners, plus the exact historical postcheck evidence. The original #4938 ledger and historical postcheck result remain UNKNOWN even if a later recovery receipt proves the installed runtime is reconciled.

The fixed installed-recovery tool now has an exact #4938 case and a separate proof checker for the verified #4997 operating receipt. This only makes the existing `reconcile-installed` path capable of validating the exact #4938 evidence; it does not grant recovery authority. The #4938 `.installed.json` approval manifest has not been created or approved. Any recovery write still requires a separately committed exact-scope approval with the live seven-file CAS and the fixed proof, then the native independent Windows operator check. GitHub Actions/Runner cannot substitute for that operator.

## Expected receipt

`ZGMINI_W04_4938_MAINTENANCE_READONLY_V1`

`recoveryEligible=false`, `operationalWrites=0`, `providerCalls=0`, `d1Writes=0`.
