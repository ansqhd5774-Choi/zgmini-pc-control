# Batch316 — Product MJS 정적 조사

- #6869 / codex/shared-skill-library-20261212
- Fixed Product commit/tree: 584c3aec41edb91ca0b3a51c467fcddc9efa9022; recursive tree not truncated.
- Eight new paths; exact-path duplicate 0; two source reads and pinned tree SHA matched 8/8.

| Path under scripts/pc-writer | Blob SHA | Static classification |
|---|---|---|
| core-release-approval.mjs | c15e5c7e673aec27b7e8c238b1cedb46148f227a | Pure approval selection, validates run identity fields and trusted verifier response, preserves live policy and source pin distinction; candidate only, not actual process authentication. |
| core-release-approval.test.mjs | 47be1db1bdd4d27c5126c3eeef3ebca4ef0883d2 | Synthetic approval verifier tests covering live disable/revocation, source changes, identity mismatches and invalid mode; not Windows authority proof. |
| core-release-launcher.mjs | 7d7509edcc6b86bd4deaf83306af3b78c1d3d651 | Windows pinned launcher candidate, fixed lane/command/path checks, injected trusted claim/verification/receipt adapter, child spawn and unknown outcome reconciliation without automatic retry. |
| core-release-launcher.test.mjs | a93f4a4af93ec863bdccd7bdbef0342ed43ad95d | Fixture-based launcher and WMI origin tests, path/reparse and identity rejection, claim uncertainty, child outcome and checkout-relative cwd checks; not installed-runtime proof. |
| core-release-native.test.mjs | 9df3db2439fd2c684f0595c99de3e84641d68caf | Three tests for stable DB/account binding identity, legacy configuration compatibility and exact cycle/source completion lineage while retaining business gaps; temporary file effects if executed. |
| credit-r2-refresh.mjs | 063c7a5f24d5ef1db472ca108a48cb1f81697b79 | Pure display refresh predicate for READY credit envelope, required comparison/history keys and current trend point, preserves explicit unavailable states. |
| debt-history-refresh.mjs | cff184ce0869e76a5eacd3d02886aa15dcf5786b | Pure methodology/history-policy mismatch predicate for existing READY debt display; no refresh effect by itself. |
| dollar-prospective-forward-r1.mjs | d3bec8745ca8d2a4c8c8a22a311dba4816e7ae66 | Stored-only prospective feature capture, unique signal-date ledger, 30/90-day outcome evaluation and maturity counts; writable SQLite and local ledger/report writes. |

## Reuse and authority boundaries
- Candidates: pinned execution identity shape, live revocation checks, bounded launch lanes, durable claim uncertainty reconciliation, receipt vs business completion separation, display migration predicates, prospective signal capture.
- Approval/launcher are explicitly integration candidates. Trusted adapter must independently prove protected claim, process identity, immutable closure and live policy. A mock verifier or child exit is not authorization or effect proof. Launcher can spawn actual child when invoked; no invocation performed. Do not promote to general executable skill or change Task registration.
- Credit/debt predicates only detect display refresh need; no collection authority. Dollar prospective uses writable localDatabase and writes reports/ledger despite zero provider calls; signal dedupe is not a concurrent-writer CAS. Evaluation may use revised benchmark prices, and minimum relative price is not conventional peak-to-trough drawdown. No runtime or statistical validation performed.
- Three included test source assets plus related paths tests/credit-r2.test.mjs, tests/debt-stored-history.test.mjs, tests/dollar-prospective-forward-r1.test.mjs mapped. Tests executed 0. Long launcher test and prospective source selectively reviewed; not full dependency/security audit.
- No PC/SQLite/provider/D1/CI/WSH/child process execution, production changes or global executable skill promotion.

## Inventory
- Product 1203; Controller 292; total 1495; MJS 1479/3485 (42.44%); remaining 2006; non-MJS 16.
- Duplicate register unchanged: 83 paths / 98 additional occurrences.
- Next: Batch317, next eight unregistered Product MJS.
