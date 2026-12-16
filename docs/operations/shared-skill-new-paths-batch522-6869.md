# Batch522 — Controller MJS 정적 조사

- #6869 / codex/shared-skill-library-20261212
- Fixed Controller commit: 484f239bbe4ebdb8a9a42bf437098486dedf6b57; tree: 4d396279526a9597b614b8ef0211ef4289df976b.
- New paths 8, duplicate 0, two source SHA checks against fixed tree 8/8, direct returned-content equality 8/8; eight selected assertions reviews, no full-file semantic review.

| Path | Blob SHA | Static classification |
|---|---|---|
| tests/supervisor-orphan-private-wmi.test.mjs | 8c80b2dc280285f917ef2283786177e5c11c08bc | Selected assertions: private WMI process birth and path pinning, sanitized summaries, in-memory evidence only, bounded same-host query and identity drift rejection. |
| tests/supervisor-orphan-readonly.test.mjs | 5f174b664881e06a0ff501bcd85b0b5d1d29cc24 | Selected assertions: six-listener diagnostic preflight, dead-owner/source/roster gates, nonce rebind distinction and no process or lease authority. |
| tests/supervisor-orphan-runner-self-nonce-readonly.test.mjs | 147227ca8a8c991819e251a69d5e080b90f56ac8 | Selected assertions: byte-exact self nonce comparison and fixed preimage double-read, job context not original Listener inheritance, redaction and link/drift rejection. |
| tests/supervisor-orphan-seat-readonly.test.mjs | 3bf5948ad94c14cca64dfaac5ca6d227cc1c516f | Selected assertions: fixed seat counts and worker mapping, foreign/duplicate identities rejected, bounded Windows query and no idle or recovery authorization. |
| tests/supervisor-orphan-six-b-admission.test.mjs | 9af36cd596c3025216e394243b726093266e8469 | Selected assertions: exact independent B request and immutable approval/PR, same-host preflight candidate, freshness/fence/drain/CAS checks, no actuation. |
| tests/supervisor-orphan-six-b-maintainer-inlet-source.test.mjs | 9edb6ab32d1525953c92a97dc9ddbe311d016ef9 | Selected assertions: exact flat inlet schema, canonical merged source and independent owner decision, seven-file installed CAS, prior claim blocks resubmission, no effect. |
| tests/supervisor-orphan-six-b-receiver-source.test.mjs | 526d06d7c5688cbc5e94120035859ee65d2ae5b3 | Selected assertions: canonical owner approval and revocation precedence, exact merged source/manifest and installed CAS, per-seat fresh decision review, no execution or retry. |
| tests/supervisor-orphan-six-birth-bound-readonly.test.mjs | 02fc5abaaafe234933af1dc65b253d502bda5ade | Selected assertions: two stable private WMI birth observations bound to historical heartbeat and exact preimage, no inference of original launch or nonce lineage. |

- Test-only reuse candidates: redacted WMI observations, bounded identity and preimage validation, approval/revocation source checks and non-executable admission contracts. Historical fixtures confer no live authority.
- Prior import findings retained; actual CI/runtime not verified. Tests executed 0; operational changes 0.
- Product MJS 2176/2176; Controller 948/1309; total MJS 3124/3485 (89.64%), remaining 361; total unique assets 3140. Duplicate register unchanged: 83 paths / 98 additional occurrences.
- Next: Batch523.
