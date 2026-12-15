# Batch311 — Product MJS 정적 조사

- #6869 / codex/shared-skill-library-20261212
- Fixed Product commit/tree: 584c3aec41edb91ca0b3a51c467fcddc9efa9022; recursive tree not truncated.
- Eight new paths; exact-path duplicate 0; two source reads and pinned tree SHA matched 8/8.

| Path under scripts/pc-writer | Blob SHA | Static classification |
|---|---|---|
| backtest-market-shadow-r1.mjs | 8dcc6f1d1863c09f2b93544f132634786550589b | Reusable date-aligned baseline/candidate metrics, finite Pearson correlation, 30/90-day forward returns and minimum-relative-price statistic; mixed PIT/current-vintage research, writable SQLite and local report. |
| beginner-explainer.mjs | 7c58b5bff9a21a4211d807367b70bb2a08aac0cf | Structured copy-only prompt, input/topic/score limits, exact output schema, numeric-token membership and prohibited-certainty phrase checks, loopback Ollama generation with timeout; not a semantic factual verifier. |
| beginner-projection-copy.mjs | ef72b6d7203465dfba9fb26a0419dd6bfb58da8e | Topic-specific approved factor filtering, deterministic source hash, reuse of prior valid copy, source checkpoint binding, local model digest lookup and generation; hash reuse does not enforce current model/prompt version. |
| beginner-projection-cycle.mjs | 96c031a2f187332e4ff4ea79eda83a7289cca2b6 | Eight local projection enrichment loop, loopback URL restriction, shared digest lookup, fallback removal of stale copy, SQLite UPDATE; no CAS or authoritative readback visible. |
| breadth-paid-calculate.mjs | 87b389c5109eddb948fa5a8f81099b7c03d334fe | In-memory adapter for approved breadth formula, independent current-pair aggregate parity and 98% coverage, prior trend preservation and source digest; no direct network or persistence. |
| breadth-paid-cycle.mjs | 5d536ca4e7f30d581f44f5a74debf89aca55d8b6 | Paid source acquisition and remote D1 preimage read even with publish=false; private hash-addressed output/readback, explicit publish branch checks, CAS body/time and authoritative readback, unknown outcome no retry. |
| breadth-paid-source.mjs | a3fa4ee98017aceaa86698f9d26c52355a7317f6 | Paid MCP entitlement/catalog, date-effective PIT SQL aggregation, alias ambiguity checks, aggregate bounds, immutable bytes and receipt hash verification, current-pair retrieval or stored daily fallback; external queries/local writes. |
| breadth-paid.test.mjs | 09e00c543a10886d5ea3624e2ea949d5eeb65671 | 13 named fixture tests covering formula parity, coverage, immutable history, SQL input, aggregate types, public stripping, staleness, CAS, unknown outcomes, stored hash tampering, reader parity, history backfill and aliases; test asset, not live proof. |

## Reuse and authority boundaries
- Candidates: matched-date evaluation, bounded structured model output, deterministic copy reuse and fallback, pure calculation adapters, source/receipt hash readback, immutable historical overlap, CAS and unknown-outcome no-retry.
- Backtest maximum drawdown field is minimum forward price relative to initial benchmark, not conventional peak-to-trough drawdown; may include incomplete forward window. Forward horizons overlap and baseline as-of carry-forward does not independently establish PIT availability.
- Beginner explainer numeric-token and phrase filters do not establish semantic accuracy, prevent every advice phrase or independently prove model identity. Copy cycle writes local projection rows without visible CAS; loopback URL check alone is not a redirect policy. No Ollama invocation or local DB write performed.
- Paid breadth private calculation is not offline: cycle reads remote D1 and invokes loader; loader queries catalog even when cached bytes exist. Publication branch validates tracked source diff, not full deployment identity or authorization. CAS verifies exact written body/time; overlapping old trend values are checked, but rolling retention can drop earlier points. No provider, credentials, D1 or Git subprocess invoked.
- Related test paths mapped: tests/beginner-explainer-r1.test.mjs, tests/market-shadow-backtest-r1.test.mjs, tests/market-shadow-r1.test.mjs, tests/remaining-market-shadow-r1.test.mjs; separate US breadth paid R2 family tests (contract, core-hook, cycle, D1 API integration, private-save, public, publisher, stored, UI) and helper fixture identified by filename only; not asserted as direct coverage of these modules. Included breadth-paid.test.mjs has 13 named tests; tests executed 0.
- Selective static review, not full dependency/security audit. No PC/SQLite/provider/Ollama/D1/CI execution, production changes or global executable skill promotion.

## Inventory
- Product 1163; Controller 292; total 1455; MJS 1439/3485 (41.29%); remaining 2046; non-MJS 16.
- Duplicate register unchanged: 83 paths / 98 additional occurrences.
- Next: Batch312, next eight unregistered Product MJS.
