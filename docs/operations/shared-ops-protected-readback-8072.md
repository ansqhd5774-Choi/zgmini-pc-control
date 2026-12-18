# #8072 Protected readback verification contract

Status: DESIGN_ONLY. No deployment or operation authorization.

## Fixture scope
The official-ledger integration test invokes the real official reader, receipt reader, maintenance reader, repository reader, ledger selector, collector and Controller verifier. GitHub transport and protected authority responses are fixtures. It does not prove the installed Watchdog factory or positive WriterA/WriterB/Core authentication.

## Operating route
Only the existing installed Watchdog owner may call runner-watchdog.mjs createProtectedWatchdogInstallationCollector. Do not import the development checkout into the operating process, start a second owner, change ACLs, copy credentials, or bypass the entry guard. Use the existing approved owner-local read-only observation operation if it explicitly exposes this collector; its operation identifier and installed capability must be verified before execution. If no such operation exists, report BLOCKED_NO_APPROVED_READBACK_ROUTE; do not invent an operation or install a probe.

Before execution verify the installed Watchdog generation, approved shared auth manifest and CAS closure, owner identity, existing repository allowlist and read-only scope. Capture generation and relevant protection evidence before and after. Reject drift, active installation/recovery conflicts or unverifiable evidence. Use existing authority callbacks for WriterB/Core; absent authority yields UNKNOWN, never fabricated PASS. Controller and WriterA use their owner-local protected authorities.

Only return component status, authenticated evidence digest, observed time and permitted installed SHA, with explicit UNKNOWN for missing proof. No raw receipts, credentials, ACL descriptors or personal job data in the public snapshot. GitHub transport GET only. No installation, recovery, restart, lease acquisition, publication or operating writes. Existing approved observation logging, if required, must be separately identified and not represented as zero writes.

Acceptance: positive and negative fixture tests pass; actual owner-local route independently identified; protected generation unchanged; actual ACL and ledger origin authenticated; each component independently verified or UNKNOWN; no unauthorized writes. Fixture success is not operating acceptance.
