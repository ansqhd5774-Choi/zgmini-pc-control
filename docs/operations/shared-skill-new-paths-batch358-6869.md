# Batch358 — Product MJS 정적 조사

- #6869 / codex/shared-skill-library-20261212
- Fixed Product commit/tree: 584c3aec41edb91ca0b3a51c467fcddc9efa9022; recursive tree not truncated.
- Eight new paths; exact-path duplicate 0; two source reads matched 8/8; pinned tree SHA recorded. Selective static review of longer suites.

| Path under tests | Blob SHA | Static classification |
|---|---|---|
| earnings-r511-browser-r1.mjs | 5fe4ec3e16d6e05ac99fa6fe0ed1c4d96859b06d | Mocked responsive Chromium fixture, source versus publication dates, null line gaps, actual zero, stale/partial suppression and latest marker. |
| earnings-recession-ui-r2.test.mjs | 843ecfcae915843827bd77836044f4eb2e9d7274 | Separate diagnostic/E1 histories, versioned component IDs, shared row ordering, isolated favorites and monthly tick deduplication (selective review). |
| earnings-risk-calendar-display-r1.test.mjs | 78aff84aeae166e76de78dc2d71ce557d5ac8cda | Calendar window preserves fiscal/evaluation endpoints and missing slots, marks retained tail unverified, suppresses unsupported deltas (selective review). |
| earnings-risk-four-raw-pc-source-r1.test.mjs | 04325fb99ad248313e55705fc390d041e0d63101 | Temporary SQLite source fixture, read-only mtime assertion, prior-period factors and absent DB refusal without replacement. |
| earnings-risk-four-raw-public-r1.test.mjs | 98b77cb7dfad3f2c797af464ee4873f965986913 | Stored-only guarded route and exact diagnostic/factor-score parity before displaying raw values on desktop/mobile. |
| earnings-risk-four-raw-r1.test.mjs | d2917eee6cf2b6d88683c274f130be1359fe7867 | Raw percentages distinct from scores, previous-value and score tamper rejection, freshness, single-key readback and idempotence with SQLite adapter. |
| earnings-risk-four-raw-route-r1.test.mjs | 84b1b7699b4a8d730954dcc9f72db0d5048f09e3 | Single reader hook before fallback and read-only binding; overlaps public integration route assertions. |
| earnings-risk-only-panel-r1.test.mjs | 5cf4f5eadc0bc52d0a72871ac5134d252e01da5f | Independent four-factor risk display, strict source date parsing, row-local freshness, gap-aware spark geometry and separate publication header. |

## Reuse and authority boundaries
- Candidates: responsive mock assertions, gap-preserving geometry, monthly tick deduplication, explicit unverified calendar tail, missing-file refusal, exact score parity, scoped idempotent readback and separate timestamp labels.
- Browser script is a fixture, not a production observation. Its environment override and disabled browser sandbox are not adopted as generic defaults. No browser launched or screenshot produced. Selective review of UI and calendar suites does not certify unread sections.
- Fiscal endpoints, evaluation anchors, retrieval dates and publication dates have different semantics. Retained display extension is not a verified current observation or valid period comparison; do not fill nulls or promote SOURCE_FAILED to verified hold.
- Temporary SQLite mtime equality alone does not prove byte-level immutability, real PC DB access or production behavior. In-memory D1 adapter is not deployed D1. No write authorization inferred. Raw percentages and percentile scores remain distinct; exact parity fixture is model-specific.
- Route-only and public integration tests share route assertions; distinct paths count once each but overlapping behavior is not an additional independent skill. No global skill promotion from source assertions.
- Tests executed 0. No PC/provider/D1/CI/subprocess/browser execution, credential access or operational changes.

## Inventory
- Product 1539; Controller 292; total 1831; MJS 1815/3485 (52.08%); remaining 1670; non-MJS 16.
- Duplicate register unchanged: 83 paths / 98 additional occurrences.
- Next: Batch359, next eight unregistered Product MJS.
