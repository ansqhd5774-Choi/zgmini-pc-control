# #7057 monitor ledger operating contract (draft)
 
Status: DESIGN_ONLY. No new credentials, scheduled task, Controller installation or private repository writes are authorized by this document.
 
## Ownership and evidence
- The scheduled observer remains GET-only. It must not mark its own notification as delivered.
- A separate authenticated record owner must persist a confirmed notification receipt before a key becomes suppressible. A verified proposal delivery receipt is not a notification receipt.
- Existing #8048 manual verification is historical evidence, not proof of a scheduled notification. Do not seed it as ALREADY_RECORDED without a corresponding receipt.
- A bounded authoritative request inventory must identify its producer, repository, scope/window, snapshot revision, issue IDs and request IDs. Search results alone cannot certify completeness. Issue numbers must be mapped to request IDs by reading and validating the original request body; do not compare the two namespaces directly.
 
## Persistence
- Proposed private path: monitor/7057/inventory.json. Currently absent. No empty production bootstrap.
- Record owner reads current revision and blob SHA, validates existing records, then uses compare-and-swap for a single append. Conflict or unknown outcome requires readback, not blind retry.
- Each entry binds requestId/sourceSha/proposalSha256 to a confirmed notification receipt and observed run/issue identity. Same request/source with a different proposal hash is a conflict.
- Publish a pinned snapshot revision and independently trusted digest to the observer only after readback. A digest calculated from the same untrusted response is not independent authentication.
- Existing V1 keys-only parser is a structural validator, not evidence of authenticated producer, receipt or freshness. Production connection remains blocked until those are established.
 
## Acceptance
1. Reuse #8048 original report and proposal bytes; no PC rerun.
2. Verify issue-to-request mapping, receipt and original bytes.
3. With test-only snapshots, verify first observation, confirmed record, second observation and process restart. Never claim actual notification delivery from a fixture.
4. Reject missing/stale inventory, mismatched scope, duplicate/conflicting records and CAS conflicts.
5. Keep actual scheduled observer disabled until its operating scope and authorized producer are established.
