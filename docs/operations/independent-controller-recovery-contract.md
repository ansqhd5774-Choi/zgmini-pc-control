# Independent Controller recovery contract (#4773)

Status: proposed, source-only. No execution authority is granted by this document.

## Existing routes
- `pc-job.yml` public A: installed Controller allowlist, not an independent bootstrap.
- `pc-process-inventory-readonly.yml`: operating CAS probe private-only; public isolated host probe cannot attest operating host.
- `tools/runner-watchdog.mjs`: independent handoff polling, conditional on installed scope and local guards.
- `tools/handoff-maintenance.mjs`: exact approved handoff with local CAS, backup, receiver origin and rollback checks.
- Standby slots: recovery only; no concurrent work or forced promotion.
- W06 sidecar: fixed task only, not a generic recovery executor.

## Proposed P0 contract
A separately installed independent reader accepts only a fixed operating-host policy CAS observation. Authenticate owner/repository, bind request ID and expected manifest revision, reject unknown fields and operations. No caller-supplied paths, commands, executable source or environment. Verify local reader identity and installed source before observation. Return only bounded booleans and enumerated status codes, observation time and request correlation. Never publish raw ACL, host identifiers, process command lines, credentials or local ledger contents. No operational writes. Missing or stale evidence is UNKNOWN, never PASS.

Keep request transport separate from authority. A read-only result cannot authorize B/C effects. Existing approved #4764 handoff must independently recheck current local CAS, leases, recovery markers and byte-verified backup before mutation. No replay of consumed requests. Do not enable untrusted public checkout on operating runners.

## Implementation sequence
1. Pure request/result schema and negative fixtures on hosted CI.
2. Fixed local observation adapter, tests with synthetic filesystem and clock.
3. Review independent installed reader transport and deployment bootstrap; no activation until exact trust and host boundary proven.
4. Actual operating-host A evidence, then existing approved policy handoff and postcheck.

## Acceptance
Reject wrong owner/repository, unknown operation, extra fields, stale or future evidence, mismatched request, incomplete CAS, and any attempted write authority. Demonstrate independent read-only observation with Main unavailable without inducing an outage on production. Track #4654, #4734, #4764 and #4135 separately. Source tests do not prove live installation.
