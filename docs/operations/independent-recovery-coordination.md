# Bounded independent recovery coordination (#4773)

The operational scope is the four fixed independent A operations. Future arbitrary
operations, the broader workflow migration (#4654), and Writer B business recovery
remain distinct scopes. This contract creates no remote shell or business grant.

- Admission classifies only the authenticated Owner/repository, exact four-field
  request and fixed allowlisted operations as A. Everything else is DENIED.
- Each existing request retains one durable observation claim. Completed receipts
  are reused for reporting only; RUNNING/unknown outcomes require reconciliation of
  the original UUID. No automatic job retry, new UUID or normal-Runner fallback.
- The bounded fallback is the existing exact local Owner transaction under its
  separate manifest/CAS/backup/Guardian contract. The plan never runs it.
- Current maintenance manifest drift produces exact expected/observed hashes and
  an unapproved, non-applicable transition proposal. Historical PASS remains valid
  even if the current generation has changed; current drift is reported separately.
- All four operations share the existing terminal receipt lifecycle and the same
  recovery-plan schema. Stable resource-generation incident keys deduplicate drift
  across operations/UUIDs. Interrupted claims remain distinct by their original UUID.
- The Watchdog persists create-only incident metadata under its already trusted
  receipt root, rejecting aliases, hardlinks and malformed existing records. A
  reporting failure never grants another execution. No external incident is sent.

Negative fixtures exercise lost outcomes, interrupted claims, changed generations,
cross-operation deduplication and tampered records. Actual operating A receipts prove
admission, reporting/reconciliation and the production integration. Production
failures are not deliberately created to demonstrate negative cases.

Writer B still requires its independently installed exact policy/proof, fresh
request/effect, live CAS/Claim/ACL/backup and the protected Owner transition. A
classification or source CI never substitutes for these conditions.
