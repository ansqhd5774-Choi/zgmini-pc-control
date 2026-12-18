# #7057 monitor ledger operating contract (draft)
 
Status: DESIGN_ONLY. No new credentials, scheduled task, Controller installation or private repository writes are authorized by this document.
 
## Ownership and evidence
- The scheduled observer remains GET-only. It must not mark its own notification as delivered.
- A separate authenticated record owner must persist a confirmed notification receipt before a key becomes suppressible. A verified proposal delivery receipt is not a notification receipt.
- Existing #8048 manual verification is historical evidence, not proof of a scheduled notification. Do not seed it as ALREADY_RECORDED without a corresponding receipt.
- A bounded authoritative request inventory must identify its producer, repository, scope/window, snapshot revision, issue IDs and request IDs. Search results alone cannot certify completeness. Issue numbers must be mapped to request IDs by reading and validating the original request body; do not compare the two namespaces directly.
 
## Persistence
- Proposed private path: monitor/7057/inventory.json. Latest pinned lookup returned 404; absence versus access denial is unresolved. No empty production bootstrap.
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

## Publication and first-record contract (2026-12-19)
Design specification only; production route remains unverified. Existing Owner policy applies without additional approval gates. Do not repurpose a registered operation outside its supported effect.

1. Observer verifies original issue, request, run and result identity using existing shared skills. Observer is read-only.
2. Existing authenticated record owner registers one attempt using the existing create-only CAS contract and confirms pinned bytes. Bind the expected publisher automation ID before registration. A publisher run must start strictly after registration and successful readback; do not register and publish within the same run. If an existing automation cannot enforce this ordering, do not enable it.
3. Publisher reads the pinned attempt, emits its exact marker on the first result line, and does not write the ledger. Unknown publication outcome is reconciled from original run and mail evidence; never automatically resend.
4. Independent record owner retrieves original provider observations through authorized connectors, verifies receiver authentication, exact marker, chronology, original GitHub job identity and durable evidence. Caller booleans and matching JSON alone are not authentication. Host connector access is not a Node credential. Retain immutable evidence and a trusted reference for revalidation; do not expose raw mail or credentials.
5. For first creation, prove repository identity/private status, current main revision and path absence using an authenticated pinned lookup that distinguishes absence from denial. A contents 404 alone is insufficient. Construct V2 ledger with exactly one independently authenticated real DELIVERED record, not an empty array or historical trial. Create only at monitor/7057/inventory.json using expected-head CAS and absence check; do not use unconditional contents creation. Existing path means use normal append contract, never overwrite. Verify pinned readback bytes, blob and digest. Publish independently trusted snapshot reference only after readback.
6. For subsequent appends, revalidate all receipts and reject conflicting request/source or reused receipt IDs. UNKNOWN or conflict requires read-only reconciliation, not replay. Missing ledger is INCOMPLETE, not NO_UPDATE.

### Implementation and operational acceptance
Reuse the registered shared monitor skills and existing wrappers. The current inventory CAS adapter supports append only; first-record creation is not implemented. A trusted record-owner execution route with provider provenance and expected-head CAS must be demonstrated before any production write. Existing connector contents creation lacks expected-head CAS and is not a substitute. No new credential, operation, permission, scheduled activation or private write is granted by this specification. #8053 inventory completeness remains independent.
Tests must cover absent versus denied, existing path, first valid record, unverified receipt, empty bootstrap rejection, concurrent head change, unknown outcome, exact readback, and publisher start after confirmed registration. Existing historical mail trial must never be imported as a production receipt.
