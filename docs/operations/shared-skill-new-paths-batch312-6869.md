# Batch312 — Product MJS 정적 조사

- #6869 / codex/shared-skill-library-20261212
- Fixed Product commit/tree: 584c3aec41edb91ca0b3a51c467fcddc9efa9022; recursive tree not truncated.
- Eight new paths; exact-path duplicate 0; two source reads and pinned tree SHA matched 8/8.

| Path under scripts/pc-writer | Blob SHA | Static classification |
|---|---|---|
| breadth-r10-v9-public-record.mjs | f54120dea0b2ac1e9b6acdda82fbc8bad61ceda8 | Pure public-record projection from matching latest and independently rerun shadow results; score/date/factor parity and explicit carry-forward; source marked not official PIT attested. |
| breadth-r10-v9-publication.mjs | 6d8752ec9ab09068261038ef963e8674c69807d8 | Preview orchestration and monotonic publication decision helper; publishRecord is retired and throws MarketParquet removal. Publish path still acquires lock and checks config/runtime before retired call; always saves report. |
| breadth-r10-v9-shadow-r1.mjs | 38585f9515e93d13be91f8b1c97102d9ee86216f | Research CLI adapter with as-of/base arguments and optional local/report writes; no direct provider or D1 calls. |
| breadth-r10-v9-shadow/audit.mjs | 387787a20a77779f967d4e7849e542370cdd90e3 | Pure source contract, price validation, duplicate and history-conflict rejection, date-scoped 98% coverage, observed EMA and endpoint breadth. Legacy free-sample source only. |
| breadth-r10-v9-shadow/engine.mjs | b9bb59be02335868692d256bc54982bebaeb32bd | Bounded stored-only session evaluation, readOnly/query_only SQLite, source-change detection, audit/eligibility parity, historical write guard and optional separate shadow artifacts. |
| breadth-r10-v9-shadow/formula.mjs | 0b36224a8446071ae1c906986ce1400567b68aa3 | Pure fixed five-factor shadow formula, 20 prior qualified observations, missing-value rejection, stale last-verified display, EMA reset at missing score; no automatic production approval. |
| breadth-r7-prospective-r1.mjs | dc139e9ed36973e7ffb1cc11583c709d9b79e84d | Prospective signal capture and later benchmark evaluation, conditional PIT refresh, ledger schema/duplicate/regression guards, local report and ledger writes; writable localDatabase and potential provider requests. |
| breadth-v11-compat-publisher.mjs | fb9d8bd5a9760a519b87d827419b6a46a20d6731 | Compatibility re-export of V11 publisher main for pinned sidecar staging. Not a standalone publisher or evidence of installed scheduled-task identity. |

## Reuse and authority boundaries
- Candidates: independent recomputation parity, public projection minimization, monotonic checkpoint comparison, duplicate/history-conflict rejection, fixed-denominator qualification, explicit stale status, bounded read-only replay and prospective signal ledger.
- V9 publication function is explicitly retired despite older header comments. Preview still writes a report, and --publish may create lock/check credentials before reaching retired call. Do not reactivate or infer publication authority from legacy decision helper. V11 compatibility entry is a re-export, not proof of target behavior or deployed identity.
- V9 audit accepts legacy MarketParquet free-sample provenance fields; schema/metadata validation is not independent rights or PIT attestation. Engine uses readOnly SQLite but optional file outputs; CLI --report is caller-supplied path. Formula retains fixed weights and rejects missing current input; stale score is not a new observation. R7 prospective can refresh PIT inputs, use writable local DB and append local signals; it is not a passive read-only audit. No invocation performed.
- Related test paths mapped: tests/breadth-r10-v9-shadow-r1.test.mjs, tests/breadth-r10-v9-wiring.test.mjs, tests/breadth-r7-prospective-r1.test.mjs, tests/breadth-v11-one-year-shadow.test.mjs, tests/breadth-v11-publication-r12.test.mjs, tests/breadth-v11-r15-pinned-original-shadow.test.mjs, tests/breadth-v9-home-components.test.mjs, tests/breadth-v9-one-year-history.test.mjs. Filename mapping only; tests executed 0.
- Selective static review, not full dependency/security audit. No PC/SQLite/provider/D1/CI execution, production changes or global executable skill promotion.

## Inventory
- Product 1171; Controller 292; total 1463; MJS 1447/3485 (41.52%); remaining 2038; non-MJS 16.
- Duplicate register unchanged: 83 paths / 98 additional occurrences.
- Next: Batch313, next eight unregistered Product MJS.
