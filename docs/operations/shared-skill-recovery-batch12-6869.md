# #6869 approval and recovery survey batch 12
Control pin 484f239bbe4ebdb8a9a42bf437098486dedf6b57. Eight module bodies retrieved; static export and selected signal review.
| Path | Blob |
|---|---|
| tools/maintenance-lock.mjs | dd5a7cee1b828d3eb7c2f0860856b7dac519a779 |
| tools/completed-recovery-claim.mjs | aaf62166490543e7d1793b576aef147bd479c0e4 |
| tools/maintenance-recovery-plan.mjs | a088167d6579f36331dbd523d47a53d7e907d6e9 |
| tools/independent-recovery-lane.mjs | ab764015c71560aaba61b8b87e32b8b4bb819725 |
| writer-b/release-activation-journal.mjs | 0462c88eec18787d9f23c0469d527a4493757b88 |
| ci-approval/approval-source-integrity.mjs | 8295f864ea34025d6dd646086bcbbaec04137689 |
| ci-approval/ci-execution-identity.mjs | cc78a7b34a539d9598cf554c4981f6126f4c4fdc |
| controller/cline-development-approval.mjs | 5d109e44af044c2a331d9ab5292e90ca34c46981 |
Lock uses mkdir reservation and recovery marker; do not treat dead PID alone as permission to clear. Completed claim archive has separate reservation. Recovery plan has stable evidence and unapproved proposal interface. Independent lane contains bounded exec timeout, outcome unknown, original receipt preservation, discovery parity and recovery-specific CAS. Journal imports fixed byte reader, config CAS and contract. CI identity reexports maintenance contract rather than duplicate implementation. Cline approval stays separate under #6568. Candidates only; no generalized recovery or approval bypass. Timeout coverage limited to observed exec wrapper; full timeout contract pending. Tests and historical receipts pending. Provisional targeted count 84/3495, dedup pending; overall 0/6. No production changes. Next verify exact lock/claim semantics and historical evidence, classify read-only vs privileged operations.