# Batch347 — Product MJS 정적 조사

- #6869 / codex/shared-skill-library-20261212
- Fixed Product commit/tree: 584c3aec41edb91ca0b3a51c467fcddc9efa9022; recursive tree not truncated.
- Eight new paths; exact-path duplicate 0; two source reads matched 8/8; pinned tree SHA recorded. Selective static review of large suites.

| Path under tests | Blob SHA | Static classification |
|---|---|---|
| community-chat-r1.test.mjs | 8f9bcc48f221ab9b39991b7787d29ce649dcf7b8 | Draft normalization, invalid/link/length rejection and finite rate-count boundary fixtures. |
| community-chat-turnstile-r1.test.mjs | 5c86755dbb3c3c9910a8b48a0262dc4e60bcd0ee | Static server verification and hostname contract, single-use challenge lifecycle, explicit route and isolated community DB checks. |
| community-chat-turnstile-session-r46.test.mjs | 473144b2a365c69ebd16a07285a39bf31fd3f2c2 | Static intent-triggered challenge, unused same-tab cache bound to site key and expiry, consumed/invalid cleanup and server validation checks. |
| company-stored-registry.test.mjs | 84d79c22fe16e38dc4d6ef2b97ab6264f29e76f4 | Issuer/security identity and receipt digest fixtures, duplicate/ambiguous/future rejection, bounded population and explicit current-readback-only evidence. |
| company-submissions-core-bridge.test.mjs | fa8c16a7b03e2f557171e4bfcd0529824bc496f7 | Scoped pilot/registry dispatch, daily boundary and shared guard, durable replacement and unknown-effect preservation, mocked publication/directory readback and issuer deduplication. |
| composite-day-delta.test.mjs | 09020470c78ee74f5bda62a26af46367c24ced46 | Distinct dated baseline and display-transformed delta, zero/clipping preservation, history vintage mismatch and insufficient period refusal. |
| composite-display-sensitivity-r1.test.mjs | ca7c0b1d49be4b9e802a65d7508a3bf4f4c25f78 | Fixed display-only sensitivity around midpoint, clipping, label preservation and static overall-only application checks. |
| composite-observed-archive-r1.test.mjs | c4fa1187afd296522d17c186095efe408e2728e0 | Verified observed-score archive fixtures, separate current/daily rows, exact remote body and CAS checks, changed-score retention, bounded points/bytes and provenance preservation. |

## Reuse and authority boundaries
- Candidates: input normalization and rate-bound fixtures, scoped verification lifecycle, issuer/security separation, duplicate and receipt rejection, guarded issuer dispatch, dated display deltas and observed-only archive integrity.
- Chat validation and Turnstile suites use local assertions and source regex; neither establishes live server enforcement or complete abuse resistance. Preserve single-use server verification, hostname binding, expiry and isolated DB scope. Do not treat fixture behavior as permission to bypass verification. Fixed rate and cache values are contract-specific.
- Registry tests distinguish current byte readback from historical observation, listing status and publication rights. Synthetic receipt flags are not independent provenance. Company bridge uses temporary source files, injected fetch and in-memory remote writes; verified pilot/approved subsets and daily guard remain scope-specific. No actual SEC request or directory publication; fixture adapter behavior does not establish production concurrency.
- Composite delta requires dated baseline and matching current/history vintage; display amplification is approved presentation logic only, not a change to raw score or model weights. Clipping can obscure raw movement; do not apply this transform globally.
- Composite archive fixtures separate actual observed changes from synthetic flat points, preserve genuine changes despite signature collisions, and test same-timestamp body equality, bounded row/point counts and provenance. Equal timestamps alone are not proof of parity. Temporary SQLite and mock remote effects require isolation; fixture success would not establish live CAS or source authorization.
- Selective static review; tests executed 0. No PC/provider/D1/CI/subprocess execution, credential access, operational changes or global skill promotion.

## Inventory
- Product 1451; Controller 292; total 1743; MJS 1727/3485 (49.56%); remaining 1758; non-MJS 16.
- Duplicate register unchanged: 83 paths / 98 additional occurrences.
- Next: Batch348, next eight unregistered Product MJS.
