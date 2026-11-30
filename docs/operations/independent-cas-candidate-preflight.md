# Independent CAS Candidate Preflight Admission (P0-C)

## Scope

This pure contract correlates one immutable Main Candidate with one fresh read-only operator preflight and an explicit digest-bound Owner approval. It performs no PC I/O, does not invoke the Installer, and grants no execution or installation authority.

## Admission requirements

1. Candidate must be WITHIN_STANDING_POLICY_SCOPE and bind the exact repository ID, Main SHA, Standing Policy digest, deterministic Candidate ID, and both required same-SHA CI run identities.
2. Preflight receipt must be a successful UPGRADE_16_TO_16_WRITER_A read-only preimage for that exact Main SHA, from one of the six registered operator Runner names.
3. Receipt must contain exactly the existing 16 Runtime preimage hashes and exact installSourceFiles inventory hashes. INSTALL, Watchdog, source, bundle-manifest, and receipt-path ACL digests are mandatory. New modules and ACL writes are forbidden.
4. The GitHub comment created_at is authoritative for freshness. A receipt older than 15 minutes or dated in the future cannot be reused.
5. One explicit Owner comment on Issue #4751 must exactly equal: APPROVE_STANDING_POLICY followed by the current policy digest. The caller must fetch the comment from the GitHub API and pass its original id, user.login, user.id, body, and created_at fields unchanged. The live adapter must also check for a later Owner revocation comment.

## Decisions

- Missing preflight: PREFLIGHT_REQUIRED.
- Stale receipt: PREFLIGHT_RECEIPT_STALE.
- Candidate or preflight mismatch: REVIEW_REQUIRED or PREFLIGHT_RECEIPT_INVALID.
- Missing digest-bound Owner approval: STANDING_POLICY_APPROVAL_REQUIRED.
- All checks valid: POLICY_ADMITTED.

POLICY_ADMITTED means the update may proceed to the separate local Installer handoff stage. It still sets executionAuthorized=false and installationAuthorized=false. The existing Windows operator-session check, Maintenance Lease, backup/readback, exact CAS, Guardian rotation, recovery journal, and READY2 post-check remain mandatory.

 
## Automatic Main Candidate trigger (protected bootstrap path)

The Main Candidate Publisher completion triggers a hosted read-only gate. It verifies the exact
Publisher Main SHA, Runtime-only scope, and the latest Owner approval/revocation comment on Issue
#4751. The existing six operating Runner seats are eligible; no isolated Runner is selected.
Only an eligible candidate schedules the existing Windows operator Runner.

The Runner invokes the existing Installer's separate
`--prepare-writer-refresh-candidate` command, which reuses the same read-only ready/preimage,
bundle hash and receipt-path ACL checks. It does not invoke `--apply`, acquire a maintenance
install lease, write bundle files, rotate Guardian, or modify the installed Controller.

A hosted Publisher records one Candidate-correlated preflight receipt. Duplicate Candidate
events are suppressed by the Candidate marker. If the operator job does not produce a verified
PASS payload, the hosted job posts UNKNOWN and never treats it as install permission.

This connector changes protected Installer and Standing Policy source; it remains review-required
until the protected source change is explicitly reviewed and merged. It does not create the
Owner's one-time Standing Policy approval comment.
