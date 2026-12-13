# #6876 independent effect-approval shape — research draft

## Why this is separate
The existing Sidecar B admission path accepts only issue title `cnn-sidecar-onefile-b-install`, label `pc-writer-b-install`, request schema `ZGMINI_CNN_SIDECAR_ONEFILE_B_REQUEST_V1`, and a manifest passed to the existing `validateManifest`. The existing receiver then calls the existing `applyOneFile` and fixed Windows adapter. Its V3 schema is a pin-only successor contract and is not an archive behavior approval.

Therefore the archive successor draft MUST NOT be submitted through the existing Sidecar B issue path, and the existing V1/V2/V3 schemas, admission, receiver, workflow and adapter are not modified by this research.

## New draft-only contract
- Request schema: `ZGMINI_ARCHIVE_SUCCESSOR_EFFECT_REQUEST_DRAFT_6876_V1`
- Manifest schema: `ZGMINI_ARCHIVE_SUCCESSOR_EFFECT_DRAFT_6876_V1`
- Exact effect: `REPLACE_ARCHIVE_RUN_SOURCE_ONLY`
- Exact target: `E:\\ZGmini\\data\\pc-writer\\archive-sidecar-r7\\archive-run.mjs`
- Exact repository: `ansqhd5774-Choi/zgmini-pc-control`
- Before and rollback SHA256 must both equal the observed V3 target pin.
- Candidate commit must equal the immutable control head; candidate bytes must match the manifest after SHA256.
- Installed HEAD and approved config source must match; task-definition and wrapper hashes must be pinned.
- Single-use count, bounded expiry (maximum 24 hours), and provider/DB/D1/Task mutation flags all false.
- Request binds exact manifest path and byte digest and matches manifest request ID.

## What this draft does NOT establish
The module only projects the schema and byte binding. Its only positive statuses are `DRAFT_SHAPE_VALID`, `DRAFT_REQUEST_SHAPE_VALID`, and `DRAFT_BYTES_MATCH`; each response explicitly sets `effectAuthorized:false`. The manifest requires `DRAFT_FOR_INDEPENDENT_REVIEW`, not APPROVED. It has no key, signature verifier, independent approver identity, repository event authentication, replay store, Windows receipt verifier, lock, file-system adapter, or installation authority. A source-controlled boolean/status or a GitHub issue label is not an independent effect approval.


## Verified repository precedent discovered after this draft
PR #4289 contains a real W06-only exact effect approval: manifest-only merge, exact manifest SHA, and post-merge owner-consent comment #7227805440. Separate PR #4293 supplies the independently pinned Windows owner runner and exact source closure; issue #4270 records successful use and later natural verification. This proves the repository already has a pattern that separates effect approval from execution-source approval. It does **not** authorize #6876: #4289 is fixed to V2 SHA eb3c... → V3 SHA 8944... and its request is spent. Do not reuse or broaden its manifest, comment, requestId, PR pins, or runner constants.

For #6876, keep candidate-source PR and effect-approval PR separate. A dedicated later runner must pin both immutable merge SHAs, check owner consent after approval merge, verify exact manifest bytes and current Windows source/Task/Wrapper/CAS/lease/idle/backup/readback/rollback. The approval PR cannot contain its own merge SHA; that pin belongs in the later runner source. Detailed blueprint: `archive-successor-approval-architecture-6876.md`.

## Required before any implementation
1. A separate workflow/event route with a different exact issue title/label and request schema. It must pin its own workflow checkout/control commit and authenticate actor/repository/event origin; do not widen the existing Sidecar B workflow.
2. Independently authenticated effect approval whose approver is not the implementation actor. Bind approval to immutable candidate commit, exact target, before/after/rollback hashes, execution/Task/Wrapper lineage, expiry and one-shot request identity. The trust root and anti-replay persistence must be specified and reviewed before code can authorize anything.
3. A dedicated receiver entrypoint that validates that approval and invokes only a reviewed fixed adapter. It must re-observe exact installed state under the existing shared installation lock and preserve backup/readback/rollback semantics. No generic path or command arguments.
4. Same-invocation Native/Legacy execution evidence and consumer ownership. Legacy without its own authoritative receipt remains UNKNOWN; do not infer Legacy from missing Native evidence.
5. Independent review, full negative/positive tests, Windows isolated transaction and rollback tests, and explicit separate installation authorization.

## Test status
The accompanying 33 tests exercise only shape, exact-field, manifest byte-digest, expiry, target/hash/scope and non-authorizing outcomes. They do not test authentication, approval, event origin, replay, Native/Legacy receipt, adapter transactions or production behavior.
