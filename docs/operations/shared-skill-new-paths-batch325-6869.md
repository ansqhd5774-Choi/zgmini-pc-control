# Batch325 — Product MJS 정적 조사

- #6869 / codex/shared-skill-library-20261212
- Fixed Product commit/tree: 584c3aec41edb91ca0b3a51c467fcddc9efa9022; recursive tree not truncated.
- Eight new paths; exact-path duplicate 0; two source reads and pinned tree SHA matched 8/8.

| Path under scripts/pc-writer | Blob SHA | Static classification |
|---|---|---|
| market-calendar-dec31-publish.mjs | 40e2bff0fb3f1b8a88ad621ef92fa4d8e3a5cb4b | Fixed saved December calendar, duplicate/event date gates, derived display staging, approved source resolution, independent lock and timestamp-monotonic D1 readback. |
| market-calendar-dec31-symbol-batch-a.mjs | a2ce20772f0415c461e2b8a027b16f8e28bef1fc | Fixed 40-symbol private acquisition, existing-file validation, exclusive lock, quota stop and explicitly scoped two-symbol resume. |
| market-calendar-deltascreener-input.mjs | b5fe4be7e70656ae63eb37de5bab865b2222e7fd | Pinned CSV hash, exact row coverage, private input store, existing invalid preservation and hash readback. |
| market-calendar-deltascreener-output.mjs | 3aeaeea8473fe0424a6cc16704628fc4e54a2e92 | Saved 30-day calendar and pinned CSV join, private archive fallback, derived output only, newer/no-op guards and local readback. |
| market-calendar-er1-auto-output.mjs | 681920aa2ff322fa664f3ab4cf051a0c43f1f895 | Complete monthly saved cohort, PIT admission, month-limited archive fallback, forecast score and redacted alias diagnostics, local output verification. |
| market-calendar-nov30-er1-full-private.mjs | 6ce2c115854d483d5bcc6b91a4f31a5c197ea2a8 | Fixed wrapper for resumable full private cohort, 17-request cap and publish=false, exclusive result file. |
| market-calendar-nov30-er1-probe-publish.mjs | decc920ba50bedd641436f297c068a6cf4bb6841 | Pilot/batch/full cohort contracts, validated cached actuals, scoped provider budgets, private staging, complete manifest and optional guarded D1 publication. |
| market-calendar-nov30-er1-score-publish.mjs | 09de5597017fff8a8c36e20cd7078653b61aca4d | Completed cohort manifest and digest validation, bounded derived payload, independent lock, post-lock source and local reread, delegated D1 verification. |

## Reuse and authority boundaries
- Candidates: pinned private input validation, fixed cohort admission, scoped resume, complete-manifest digest binding, derived-only projection, redacted diagnostics, post-lock reread and independent output verification.
- December collector is task-specific. The two-symbol resume flag is not authorization; external quota and approval still required. Response text size checked after buffering; not a streaming memory bound. Existing credential lookup and provider calls are effects if invoked.
- Delta input checks bytes after arrayBuffer; not a streaming cap. Hash pin verifies expected bytes, not independent provenance or license. No durable attempt claim in this module. Private-store access and actual publication filtering are delegated; do not infer guarantees solely from comments. Delta output writes local store, not inherently remote D1; fixed November fallback must remain scoped.
- Monthly ER1 requires full saved cohort and explicit PIT adapter; do not promote historical archive into arbitrary months. Alias diagnostics are sanitized in this module but upstream contracts remain unverified.
- November full private wrapper fixes publish=false and 17 calls per invocation, not a global quota guarantee. Probe publisher can access credentials/provider and write D1 in explicitly admitted modes; preserve separate authorization and existing locks. Full publisher binds manifest/body/cohort and rereads after its own lock, but a separate collection lane can still advance. Source HEAD and selected dirty checks do not certify all dependencies. Timestamp-monotonic writes are not exact preimage CAS.
- Selective static review of long modules, tests executed 0. No PC/provider/D1/CI/subprocess execution, credential access, operational changes or global executable skill promotion.

## Inventory
- Product 1275; Controller 292; total 1567; MJS 1551/3485 (44.51%); remaining 1934; non-MJS 16.
- Duplicate register unchanged: 83 paths / 98 additional occurrences.
- Next: Batch326, next eight unregistered Product MJS.
