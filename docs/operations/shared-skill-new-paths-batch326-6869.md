# Batch326 — Product MJS 정적 조사

- #6869 / codex/shared-skill-library-20261212
- Fixed Product commit/tree: 584c3aec41edb91ca0b3a51c467fcddc9efa9022; recursive tree not truncated.
- Eight new paths; exact-path duplicate 0; two source reads and pinned tree SHA matched 8/8.

| Path under scripts/pc-writer | Blob SHA | Static classification |
|---|---|---|
| market-calendar-nov30-publish.mjs | bacabf0e56e9e3e025ba8b3cd61bba16913b02a1 | Complete saved 30-day calendar, immutable paired half-month staging, batch identity, bounded display and timestamp-monotonic per-key D1 readback. |
| market-calendar-r34-earnings-sync.mjs | 3c28a3dca7ee2572be716f10654f01fdb23c350e | Task-derived worktree identity, pinned PC source, bounded lock wait, local display freshness/count validation and guarded remote synchronization. |
| market-calendar-r44-d1-readback.mjs | 8fa7541e03278c5e4e7dc97ae63affef917051b9 | Pure supplied-row evidence: exact body, SHA256 and timestamp match; missing/newer/mismatch classification. |
| market-calendar-r44-marketcap-readonly.mjs | 69ff0a4c2ec036a88c0c364b60e531cb3ca8e3ed | Read-only SQLite display audit, bounded HTML row/count checks, candidate table and configured key-name diagnostics; CLI writes report. |
| market-calendar-sec-taxonomy-output.mjs | 7298b3fea16d7b35862794c73c6e134d35bcb79a | Saved SEC files only, file count/size and symlink checks, output schema validation and previous coverage preservation. |
| market-calendar-taxonomy-output.mjs | 158b1a9e6cc17bfb1ed19d6629db3004e7d9c300 | Pinned CSV plus saved grade derivation; source cardinality, newer/no-op preservation and local output readback. |
| market.mjs | 0eefd31ce5a12ed6c9242f320558593068d9757e | Stored-input market diagnostic orchestration, candidate import boundary, independent evidence callbacks, provider-denying injected fetch and 12-domain output contract. |
| marketparquet-paid-connection.mjs | 8bde0cef6c0eba2e682eda6a211f1b830ec89f3a | Paid entitlement and manifest probe, credential separation, HTTPS host restrictions, bounded download stream, Parquet magic/date/row validation and digest evidence. |

## Reuse and authority boundaries
- Candidates: paired immutable artifact identity, bounded lock wait, exact body/timestamp evidence, coverage-preserving taxonomy, isolated stored-input orchestration, credential-separated bounded binary acquisition.
- November publisher verifies each half separately; a partial remote effect is possible, not a demonstrated atomic pair. R34 pinned worktree and config are task-specific, not generic authorization. SQLite read-only mode may still involve WAL sidecars. Git/task subprocess and local/remote writes are effects if invoked.
- R44 pure evidence helper trusts supplied D1 row selection; it does not independently bind the remote key or execute a query. Marketcap audit only finds candidate table/key names, not entitlement or marketcap coverage. CLI writes a local result and reads provider configuration; not zero filesystem effects.
- SEC taxonomy limits each file and total file count, not aggregate memory to a small bound. Existing coverage is preserved on partial reads when previous output validates; a first output may still omit rejected inputs. CSV taxonomy hash proves expected bytes, not external authenticity or licensing. Both store writers rely on caller authority.
- Market orchestration includes dynamic source transformation/import and delegated domain calculations. Injected network denial is not proof every imported dependency has no effects; callbacks and DB adapter need independent certification.
- Paid connection probe uses live account credentials and provider requests if invoked. Signed download URL is not included in reports or supplied an API auth header; allowed host suffix is not independent proof of source ownership. Binary cap is enforced during stream read; catalogue/manifest JSON and decoded parser expansion are not equivalently bounded here. No paid account or quota verified by static review.
- Selective static review, tests executed 0. No PC/provider/D1/CI/subprocess execution, credential access, operational changes or global executable skill promotion.

## Inventory
- Product 1283; Controller 292; total 1575; MJS 1559/3485 (44.73%); remaining 1926; non-MJS 16.
- Duplicate register unchanged: 83 paths / 98 additional occurrences.
- Next: Batch327, next eight unregistered Product MJS.
