# #6869 Batch64 cumulative reconciliation and dispatch corrections
Re-read 13 original immutable ledgers B32–42, B44–45. Repository-qualified MJS table row dedup:
| Batch | Rows | Duplicate | Unique cumulative |
|---|---:|---:|---:|
|32|181|0|181|
|33|12|0|193|
|34|12|0|205|
|35|12|0|217|
|36|12|0|229|
|37|8|0|237|
|38|7|0|244|
|39|9|0|253|
|40|9|0|262|
|41|9|0|271|
|42|9|0|280|
|44|7|0|287|
|45|7|1|293|
Duplicate zgmini/tests/diagnostic-layer-batch-a-components.test.mjs (B44/B45), already corrected in B46. Controller 199, product 94. B43 and B46–51 issue records report no new path credit. This verifies ledger enumeration, not full semantic audit or current tree membership. Denominator 3485 remains historical: available GitHub tree tool is create_tree (mutation), not read; no tree mutation attempted.
## Dispatch corrections superseding B55–56 extraction
Immutable controller pin 484f239bbe4ebdb8a9a42bf437098486dedf6b57, operations.mjs blob 56d08ee9fe8d7fd5192f93931ab429443246996d. 78 exact if branch matches. Bounded slice to next match, not arbitrary 1200/1300 characters; lexical extraction is not AST.
- process-inventory-readonly calls inspectProcessInventoryReadonly(context.processInventoryOptions??{}) and nativeCoreForDataRoot(dataRoot); not inspectServiceTaskInventoryReadonly.
- runner-smoke returns inline PASS object with seat and OS memory; no delegated handler.
- cline-development-proposal blocked is a local result builder, not the execution handler. Approval binding, dynamic contract/SDK/source acquisition, approved input binding, runDevelopmentHost, result validation and conditional storeDevelopmentProposal are distinct stages. No execution authorization added.
- employment-r6-candidate-stage-readonly rechecks memory admission then calls inspectEmploymentR6Candidate(request,{host,workspace}); BLOCKED when not admitted. PIT0408 private evidence requires PIT04 offset zero (B56 shorthand corrected).
- B56 table header omitted handler column; interpret six columns as ID, grade, resource/timeout, request, handler, effect. Prior arbitrary slice-derived mappings remain non-authoritative pending full correction.
No new path credit, no tests or operations executed, no production changes. Next: resume pinned new path discovery with repository-qualified dedup, compare Git integrity contracts, and verify denominator using existing authorized read-only inventory route when available.
