# Batch350 — Product MJS 정적 조사

- #6869 / codex/shared-skill-library-20261212
- Fixed Product commit/tree: 584c3aec41edb91ca0b3a51c467fcddc9efa9022; recursive tree not truncated.
- Eight new paths; exact-path duplicate 0; two source reads matched 8/8; pinned tree SHA recorded. Selective static review of longer suites.

| Path under tests | Blob SHA | Static classification |
|---|---|---|
| credit-r2.test.mjs | 11e7b091580aec4d67b4a372abc77b7c6316ae7e | Four-factor weight conservation, strict numeric/calendar admission, warmup boundary, missing-factor refusal and isolated handler regression. |
| credit-risk-full-parity-r2.test.mjs | 5a2a08c7a40478fc78a97bf096b78aa2415d3847 | Static detail parity and ordering, raw versus score history separation, expected versus official calendar, scoped display refresh. |
| d05-final-sector-local-readback-r1.test.mjs | e73f5873338180a885e1339e0cb1be13671e5db4 | Exact current/day output equality and clock proof, eleven final scores, bounded SELECT-only range, UTC/KST mapping and observed-only history. |
| d05-independent-input-selector-witness-r1.test.mjs | 8d49237e1c1d808165d92118f186660afd6fbe8d | Selected-reference identity, descriptor fingerprint and paid-derived input SHA correlation with final output, explicit incomplete PIT/effective-use proof. |
| d05-independent-local-receipt-r1.test.mjs | 92358b57489821913b867dc1b231f91cf106737e | Whitelisted partial receipt after stored archive, deterministic event identity, idempotence/conflict, legacy immutability and private-field rejection. |
| dashboard-chart-chunks-r9.test.mjs | 17291a78552f5bd41778834c1e2ad7b2d6db9dcf | Static import graph traversal from entrypoints, excludes chart library/renderers from initial graph and preserves lazy boundary. |
| dashboard-chart-startup-r8.test.mjs | 8be7f42757c8d0e5e1b3b36eae885748673d31d2 | Injected dialog/frame/mutation observer harness, defer until paint, cancel on reopen and unmount, disconnect observer. |
| dashboard-composite-tooltip-layering-r1.test.mjs | 2c645877bb3bd5230b138f0628b3035affeba2f7 | Static shared opaque tooltip and scoped stacking parity checks for desktop/mobile without overriding shared styles. |

## Reuse and authority boundaries
- Candidates: strict input types and warmup admission, stored-output clock/identity correlation, partial lineage receipts, deterministic append decisions, lazy graph inspection and cancellable deferred startup.
- Credit fixtures use synthetic weekday/weekly observations, not authenticated market calendars. Four-factor weights and warmup are method-specific. Real zero is valid while coercible objects, blank values and impossible dates are not. Detail parity regex is not rendered UI or runtime proof. Expected calendar dates differ from confirmed releases; aggregate score histories differ from raw values.
- D05 sector readback fixtures require exact current/day body and calculation clock, bounded SELECT-only scope and UTC/KST reconciliation. Rolling 252-day history is not evidence of 252 actual calculation events. Do not fill unobserved days. Mock SQL is not a real DB or complete snapshot proof.
- D05 independent selection evidence only proves selected candidate/derived domain correlation in the fixture. Metadata/universe fingerprint is not raw SEC digest; paid PIT SHA is not independent raw-source PIT proof. No complete lineage, effective-use, public D1 or rights attestation. Local receipt whitelist preserves partial status and rejects private fields. Append decisions are pure fixture checks, not actual atomic ledger persistence; legacy events must not be rewritten.
- Static chart dependency graph uses regex and limited resolution; it cannot establish actual bundle contents or resolve every syntax/alias. Deferred startup mock frames do not measure actual browser paint/performance. Tooltip static CSS assertions do not prove stacking context in a real browser.
- Selective static review; tests executed 0. No PC/provider/D1/CI/subprocess execution, credential access, operational changes or global skill promotion.

## Inventory
- Product 1475; Controller 292; total 1767; MJS 1751/3485 (50.24%); remaining 1734; non-MJS 16.
- Duplicate register unchanged: 83 paths / 98 additional occurrences.
- Next: Batch351, next eight unregistered Product MJS.
