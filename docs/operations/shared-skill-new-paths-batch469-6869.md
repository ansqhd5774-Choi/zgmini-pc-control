# Batch469 — Controller MJS 정적 조사

- #6869 / codex/shared-skill-library-20261212
- Fixed Controller commit: 484f239bbe4ebdb8a9a42bf437098486dedf6b57; tree: 4d396279526a9597b614b8ef0211ef4289df976b; binding verified, tree not truncated.
- New paths 8, duplicate 0; two Contents reads matched text and Blob SHA 8/8; fixed tree SHA 8/8. Eight selected declaration/test-name reviews, no full source review.

| Path | Blob SHA | Static classification |
|---|---|---|
| r6-registered-data-b/dol-manual-v1.test.mjs | ea5eb08ffb45a13a13cb579e1f62a9d195982635 | Selected test names: exact authorization, source/claim ordering, unknown post-claim failure, lock ownership, bounded reporting, versioned PDF approval and latest complete 51-area week. Mock tests not executed; historical scope not transferable. |
| r6-registered-data-b/history-repair.mjs | 5fc3ad3918ad331cad66a82d5f1fc5a07368ea55 | Selected declarations: fixed History-only authorization, bounded file bytes, receipt/evidence digests, SQLite backup and injected repair sequence. Actual transaction atomicity, backup integrity and selection binding not fully reviewed. |
| r6-registered-data-b/history-repair.test.mjs | 3291ef984b1f3dfd2eed25b28ae9e6501118ff41 | Selected test names: lease, selection, backup, claim, transaction ordering; drift, backup failure, foreign lock and post-claim unknown. Fixture evidence only; no real DB restore proof. |
| r6-registered-data-b/operation-injected.test.mjs | 69a51e59315f7ba031d8774c60fb36b4862426bc | Selected test names: D1 read before lock, bounded wait, deadline, duplicate claim, ambiguous claim, source/target drift recheck, NOOP and partial publication. Injected timing and external effects not executed. |
| r6-registered-data-b/operation.mjs | 2f52a92f43fe64aeafe601b2a3a0dc43a6b1589e | Selected declarations: versioned approval, installed overlay/runtime checks, bounded Core lock, durable claim, provider fields, D1 read probe and one-shot collector. Real lock ownership, claim durability and provider/DB effects require full review; operation-specific authority. |
| r6-registered-data-b/operation.test.mjs | 068370c4fe60dbc21e884ddcf1c078a311acd3d8 | Selected test names: exact owner/manifest, caps, versioned overlay deltas, reject unauthorized paths and dirty checkout, manual DOL configuration exception. Test names do not prove actual effect enforcement. |
| r6-registered-data-b/report.mjs | 8df1ce406977e5085ed32fdbc3deaa84cb1f6b21 | Selected declarations: event validation, bounded group projection, result sanitization, TXT and paired delivery with verification summary. Complete status/request/run binding and transport ambiguity handling not reviewed. |
| r6-registered-data-b/report.test.mjs | 01db52954d9d0ea7fc4cc5f07affb339168cc375 | Selected test names: exact event, sanitized counts, schema/status mismatch, NOOP versus blocked, failed effect step, paired delivery readback. Atomicity named in test is not independent proof of remote atomic write. |

## Reuse and authority boundaries
- Candidates: bounded lock admission, source/target drift rechecks, durable one-shot claim classification, selection/backup ordering, status-safe paired report. Historic authorization and data scope are not transferable. Actual DB, provider, locking, remote delivery and recovery effects remain unverified. No tests executed, PC execution, installation or operational changes.
- Product MJS 2176/2176; Controller 524/1309; total MJS 2700/3485 (77.47%), remaining 785; total unique assets 2716. Duplicate register unchanged: 83 paths / 98 additional occurrences.
- Next: Batch470.
