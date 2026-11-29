
## C-AUTO admission versus post-execution readback — 2026-11-29 correction

The C-AUTO contract has two temporally separate evidence phases:

- **Preflight/admission:** active allowlist entry, pre-existing Owner authorization for the exact immutable runbook and hash, non-admin identity, fixed target, one-shot bound, CAS, backup/recoverable state, durable pre-dispatch receipt, and no prohibited security-policy change. These facts must be true before dispatch.
- **Post-execution verification:** readback is collected only after the effect has run. It reports VERIFIED, FAILED, or NOT_OBSERVED; it is not a preflight input and cannot be required to decide whether the operation may start.

A failed or missing post-execution readback quarantines the consumed one-shot operation for evidence/recovery. It does not authorize retry, replay, or a second execution. The admission classifier remains a bounded eligibility decision only; it is not connected to runtime dispatch by this change. No active C-AUTO entry is created or enabled.
