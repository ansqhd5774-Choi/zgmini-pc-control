# Batch478 — Controller MJS 정적 조사

- #6869 / codex/shared-skill-library-20261212
- Fixed Controller commit: 484f239bbe4ebdb8a9a42bf437098486dedf6b57; tree: 4d396279526a9597b614b8ef0211ef4289df976b; binding verified, tree not truncated.
- New paths 8, duplicate 0; two Contents reads matched text and Blob SHA 8/8; fixed tree SHA 8/8. Six full source reviews, two selected declaration reviews.

| Path | Blob SHA | Static classification |
|---|---|---|
| task-create-b/finalize-report.mjs | cf790b1d6553dd2e59e519d6692bac8e39ea705e | Full: request-bound sanitized finalization receipt, independent readback, paired upload and issue comment. Scheduled runtime effects explicitly unverified. Comment POST has no visible dedup/readback here; pair helper and current lock evidence remain dependencies. |
| task-create-b/finalize-windows.mjs | 2d1be248696064ebce341ca313e0f12e3e462507 | Full: exact historical claim markers, create-only fsync/readback, original-owner CAS, delegated finish and protected-state readback. Separate file checks/read and delegated release require concurrency review; a new foreign lock after release can make readback fail. |
| task-create-b/preflight.mjs | f3270b7309baace0caf4022ae7423037d326a7d7 | Full: trusted committed approval reader, SHA40 pin projection, GitHub output metadata. Injected reader trust and actual checkout provenance are external; no operational execution. |
| task-create-b/recovery-contract.mjs | abc6139d7009bac6ab92c68b413974817d7fb1d6 | Full: exact historical origin, owner issue and manifest path/digest, distinct recovery ID, delegated verification of original approval. Synthetic original-event reconstruction must remain limited to this recovery scope; no new generic authority. |
| task-create-b/recovery-entry.mjs | 318f4e53182f247aa1b78adb813cb0ba11fa6707 | Full: fixed Windows recovery entry, approved operating port and create-only receipt; unknown status on exception. Actual Task effects and receipt durability delegated; scheduled runtime unverified. |
| task-create-b/recovery-report.mjs | 15c45fdabdd90e240b8d83d5b63b9c26467d16b1 | Selected declarations: sanitized request-bound result, completion marker, independent readback and paired report. Exact result/delivery binding and ambiguity handling not fully reviewed. |
| task-create-b/recovery-transaction.mjs | ac5236b9e5b9b363be9339a5bf0b25d1a09c2874 | Full: protected snapshot, claim, repeated preimage, one enable, postcheck, finish and no retry classification. Enabled verification uses supplied exactness booleans; no separate post-finish snapshot here. Port must provide trusted durable proof. |
| task-create-b/recovery-windows.mjs | 4dc2e66ed19337f702e9047d1b8fd8b999b8fe2d | Selected declarations: bounded reads, atomic-once marker, Task XML, original owner/journal/backups/candidate checks and operating port. Actual scheduler, lock release and durability behavior not fully reviewed. |

## Reuse and authority boundaries
- Candidates: exact owner claim and recovery lineage, repeat preimage, separate effect/receipt checks and bounded no-retry reporting. Review comment idempotency, concurrent lock readback and trusted IO before reuse. Historical approval cannot transfer; natural scheduled effects remain unverified. No tests executed, PC execution, installation or operational changes.
- Product MJS 2176/2176; Controller 596/1309; total MJS 2772/3485 (79.54%), remaining 713; total unique assets 2788. Duplicate register unchanged: 83 paths / 98 additional occurrences.
- Next: Batch479.
