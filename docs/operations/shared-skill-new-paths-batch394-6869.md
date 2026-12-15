# Batch394 — Product MJS 정적 조사

- #6869 / codex/shared-skill-library-20261212
- Fixed Product commit/tree: 584c3aec41edb91ca0b3a51c467fcddc9efa9022; recursive tree not truncated.
- Eight new paths; exact-path duplicate 0; two source reads matched 8/8; fixed tree Blob SHA matched 8/8. Two longer suites selectively reviewed (MarketParquet removal and Nasdaq fear-greed candidate).

| Path under tests | Blob SHA | Static classification |
|---|---|---|
| market-shadow-backtest-r1.test.mjs | 8d6912900eeb00d32e57d8b7486674513855bb8c | Analysis-only backtest, forward-return and drawdown fixtures, full candidate evaluation separated from matched overlap comparison; no publishing source assertions. |
| market-shadow-r1.test.mjs | 42c76aaeaa22a92d0f85d9d98abe0b02b5372070 | Shadow-only scoring and frozen weight/threshold fixtures, bounded scores and explicit production-formula isolation. |
| market-trend-window-parity-r5.test.mjs | a5a9274eb8be6230fe84c89cbabd2b86bb089021 | Seeded differential regression against frozen reference, shuffled and invalid history cases, nonmutation assertion; legacy parsing semantics not universal validation. |
| market-trend-window-r1.test.mjs | 0306abfc50cc918c1c727210415e1f5afc479418 | Exact period boundary carry-forward for display and no duplicate boundary observation. |
| marketparquet-removal.test.mjs | afde035cc7c2e016f564519983222850ca5c7317 | Retired-provider denial before fetch or ledger effects, no legacy approval bypass, independent calendar reuse and public snapshot masking test names. |
| miniflare-harness.mjs | b6ba8de030ecb29f9b36ca9e36e8316f95188ce1 | Miniflare option-version compatibility adapter with exported response constructor. |
| nasdaq-fear-greed-candidate-r1.test.mjs | e6895a21e39019a081fc1367965b911022377050 | ETF model fixture, shared archive planning, isolated market revisions, licensed derived-output admission and bounded missing-date handling test names. |
| noncritical-startup.test.mjs | 955584385ff3de66441ea16a8fb961fa0e29d27b | Cancelable post-load idle scheduling with timer fallback and strict-effect remount protection using fake browser target. |

## Reuse and authority boundaries
- Candidates: matched-sample backtest comparison, shadow analysis isolation, seeded reference-parity tests, display-only boundary anchors, retired-source denial, version adapters, licensed-output validation and cancelable deferred startup.
- Synthetic backtest fixtures do not establish investment performance. Display boundary carry-forward is not a new source observation. Historical scoring weights, archive budgets, provider contracts and legacy date parsing remain dedicated references, not global defaults. Retired-source denial is not permission to access a replacement paid source. No browser execution or publication.
- Two longer suites selectively reviewed; unread bodies not certified. Tests executed 0. No PC/provider/D1/CI/subprocess/browser execution, credential access, operational changes or global skill promotion.

## Inventory
- Product 1827; Controller 292; total 2119; MJS 2103/3485 (60.34%); remaining 1382; non-MJS 16.
- Duplicate register unchanged: 83 paths / 98 additional occurrences.
- Next: Batch395, next eight unregistered Product MJS.
