# Public Admission Negative-Test Coverage Audit

Audit date: 2026-12-01 KST  
Main baseline: `1434d2c21e1d485c1566986abc6657fdd4d40101`  
Inventory: 80 workflows / 99 Jobs; 35 mixed Private/Public Jobs; 16 Private-only Jobs.

## Purpose

This document records existing source-level negative tests that prevent forged Public Owner identity, external/fork event admission, incorrect source workflow/run provenance, duplicate receipt creation, stale attempts, unbounded scope, or unintended operational effects from reaching self-hosted paths.

These are unit/source tests. They do **not** represent live operating-PC executions or a dispatch of any operational workflow.

## Coverage register

| Job family / path | Existing tests | Negative cases evidenced | Assessment |
|---|---|---|---|
| Agent Handoff Issue intake and routing | `tests/agent-handoff.test.mjs` | Untrusted actor, non-Owner Issue author, PR Issue, invalid schema/path/branch/SHA/IDs, wrong labels, duplicate bot receipts, closed Issue, stale/competing route, lost POST acknowledgement, missing durable readback | Strong shared-contract coverage |
| Agent Handoff PC failure intake | `tests/agent-handoff-pc-failure-producer.test.mjs` | Wrong repository ID, owner ID, source head repository ID/owner ID, forged receipt author, duplicate bot receipts, result/source/provenance drift, missing JSON/TXT proof, ambiguous POST, incomplete search and pagination | Strong producer-level coverage |
| Agent Handoff Writer B failure intake | `tests/agent-handoff-writer-b-failure-producer.test.mjs` | Wrong actor/workflow/repeated attempt before GitHub I/O; forged/malformed/duplicate rejection receipts; missing result/manifest; altered origin; ambiguous POST; failed readback; no blind retry | Strong producer-level coverage |
| Agent Handoff queue board | `tests/agent-handoff-queue-board.test.mjs` | Wrong issue URL/identity, untrusted note IDs, unsuccessful or skipped source run, wrong actor/workflow/repository, run attempt 0 or 2, non-Main branch, invalid SHA; exact Owner-only scheduled board admission | Strong board admission and dependency coverage |
| Agent Handoff deep diagnostics | `tests/agent-handoff-deep-diagnostics.test.mjs` | Invalid bot selector evidence, wrong Owner Issue provenance, untrusted event, missing selector receipt, incomplete evidence, duplicate report, failed readback and ambiguous write acknowledgement | Strong bounded diagnostic coverage |
| Agent Handoff proactive diagnostics | `tests/agent-handoff-proactive-diagnostics.test.mjs` | Wrong repository/branch/schedule/actor, missing Owner Issue provenance, changed run SHA/status, duplicate marker, ledger/source drift, ambiguous shard/comment creation | Strong bounded observer coverage |
| Public CI failure incident intake | `tests/ci-failure-issue.test.mjs` | Success/cancelled/skipped/fork/unknown workflow/missing privacy do not create incidents; wrong workflow/actor/control branch, stale attempt, incomplete job inventory or missing exact result blocks writes | Strong GitHub-hosted observer coverage |
| Native Writer B receiver/effect | `tests/ci-native-writer-b-execute.test.mjs` | Generic CI or manual identity rejected; isolated Runner rejected; attempt must equal 1; independent runtime opt-in/grant, exact manifest/request bytes, control SHA, adapter SHA and installed Controller identity required; denial cannot run candidate/installer | Strong effect-specific denial coverage |
| Public PC process inventory | `tests/pc-process-inventory-readonly.test.mjs` | Public Owner exact IDs/Main required; arbitrary path/arguments/role, foreign host, invalid schema, unapproved task/service/process labels, malformed/partial evidence and forged lease/receipt data rejected | Strong read-only scope coverage |
| Public host inventory | `tests/pc-host-inventory-readonly.test.mjs` | Exact Owner IDs/Main required; unauthenticated, extra command/path, wrong role, duplicate input and host/Runner identity drift rejected | Strong read-only host scope coverage |
| Public C996 volume identity | `tests/pc-volume-identity-readonly.test.mjs` | Exact Owner/repository/sender/author/Main required; fixed Windows hostname/Runner/Node, volume GUID/file IDs and predeclared directories; arbitrary drive/path and mutating API unavailable | Strong fixed-path read-only coverage |
| Public Inflation 19 saved inventory | `tests/inflation-19-inventory-b-once.test.mjs` | Forged repository/owner/sender/author, non-Main request, wrong actor, malformed/extra arguments, invalid source hash, unverifiable bytes, unsafe symlink output refused | Strong request/scope coverage |
| Public Inflation 19 preview | `tests/inflation19-public-preview-b-once.test.mjs` | Fixed repository/owner/sender/author/Main required; altered identity or scope rejected | Source path is present in search results; direct file read was unavailable in this audit session |
| Public Inflation 19 runtime | `tests/inflation19-runtime-readonly.test.mjs` | Fixed bounded report schema; symlink/redirected checkpoint, malformed/oversized evidence, arbitrary roots and unapproved stage cannot become READY; no publication success inferred | Strong output/scope coverage; event identity also checked in workflow-specific validator |
| ER1 December batch A | `tests/er1-dec31-entry.test.mjs` | Exact Public Owner/repository/sender/author/Main and first-attempt request; wrong date, actor, label, source, or unapproved scope rejected | Strong fixed A/B request contract coverage |
| ER1 November capture | `tests/er1-nov30-entry.test.mjs` | Exact Owner/repository/sender/author/Main; unapproved scope, actor or extra arguments rejected | Strong fixed one-shot request coverage |
| ER1 November saved forecast shadow | `tests/er1-nov30-forecast-shadow.test.mjs` | Exact Owner/repository/sender/author/Main; exact source commit; fixed 30-day aggregate; no raw rows/provider calls | Strong read-only shadow coverage |
| Workflow/Public migration job matrix | `tests/public-migration-job-inventory.test.mjs` | 80/99 exact inventory, Private predicate classes, self-hosted no-Private exceptions, exact one row per Job, no duplicate/missing/extra Job, matching Runner class; 35 Mixed and 16 Private-only semantic rows | Strong source-level drift guard |

## Important remaining gaps

1. **Per-Job negative parity is not yet proven for every one of the 35 mixed Jobs.** Shared validators cover several workflow families, but we have not established a unique direct test for every individual Job's exact event expression and every bypass trigger.
2. **Public Fork to self-hosted denial is covered by selected shared tests**, including CI failure observer tests, but a consolidated exhaustive check of every workflow trigger and every checkout/action path is still required.
3. **A few workflow-specific test paths are not directly readable through the current connector**, including the Public Inflation preview test module and some fixed ER1 entry files. Their references were found, but direct source readback for every test was incomplete; treat these as partially evidenced.
4. **No live event was dispatched to test self-hosted admission.** Only source-level tests and existing historical run receipts are counted.
5. Branch-protection Required Checks, required approval count, bypass actors and protected environment reviewers remain **UNKNOWN** until Owner/admin API/UI readback is available.

## Acceptance decision

- A tested Public route is accepted only when workflow admission and internal validator enforce the same fixed repository/Owner/source/event identity.
- A self-hosted path additionally needs fixed effect scope, exact source/manifest, one-shot/claim, CAS/backup/receipt/readback as required for that operation.
- An external/fork event must be rejected **before a self-hosted job is scheduled**.
- General source/Intake CI must not require a live operating-PC ACL, Controller or Writer receipt.
- A test suite's existence is not proof that an entire workflow is safe; exact workflow-to-test mapping remains a P2 follow-up.

No Workflow, permission, Runner, Actions variable/secret, ACL/DACL, Controller, Watchdog, Writer, Provider, PC or operational state was changed for this audit.
