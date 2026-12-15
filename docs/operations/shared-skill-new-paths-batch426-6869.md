# Batch426 — Product MJS 정적 조사

- #6869 / codex/shared-skill-library-20261212
- Fixed Product commit: 584c3aec41edb91ca0b3a51c467fcddc9efa9022; recursive tree not truncated.
- Eight new paths; duplicate 0; two Contents reads matched text and Blob SHA 8/8 in preceding investigation; fixed tree SHA matched 8/8. Four shorter sources reviewed in full; four longer sources reviewed through selected declarations and validation expressions only.

| Path | Blob SHA | Static classification |
|---|---|---|
| worker/composite-history.mjs | 78be47980201f95a18d6029417d2808854aca897 | Stored curve preservation, date-keyed merge, score admission and bounded sorted history; not a universal no-lookahead validator. |
| worker/consumption-daily-history.mjs | 77de855ab42c085b687accfde97cc0fcd38c3363 | Genuine stored evaluation-date admission, matching stored timestamp and methodology, separate monthly and daily history; mutates the supplied consumption object. |
| worker/consumption-r3-census-lib.mjs | 4795dfc5219e0b18373c8ec46a8a8b29923dd36a | Selected XLS/OLE and XLSX format recognition, sector-chain loop checks, missing-value parsing and aligned retail observation dates. |
| worker/consumption-r3-external-scheduler.mjs | 336178fd9fce3c674e25bcccada726dcdf3ba895 | POST and bearer admission, configured secret requirement, bounded batch and provider timeout with abort propagation and cleanup. |
| worker/consumption-r3-history-reader.mjs | e296a37cc73f8e317178cd8e7c7839cccdd320a9 | Stored-only complete snapshot selection, revision/date/count filters, bounded history and explicit unavailable results. |
| worker/consumption-r3-nyfed-lib.mjs | 42c7d1923b73df7a17f76d2940e748ce409de48b | Selected ZIP/XLSX parsing, header normalization, ambiguous intersection rejection, semantic unit-change detection and adaptive sheet identity. |
| worker/consumption-r3-operational-calculator.mjs | fdde77b4846f1bb731eadac3b37da8f4bae3f061 | Selected input and candidate/axis count checks, feature mismatch rejection and complete-axis calculation prerequisites. |
| worker/consumption-r3-operational-refresh.mjs | c58d37e2312b03af64a6d9c055b6fb6e61125752 | Selected bounded source batch admission, claim lifecycle declarations, unknown-key rejection and collection/store/calculation separation. |

## Reuse and authority boundaries
- Candidates: history preservation, genuine evaluation-date admission, workbook format and semantic validation, abort cleanup, complete stored snapshots, bounded collection and calculation input admission.
- Legacy R3/R65 methodology, scheduling, provider rights, source identities and storage/publication permissions are dedicated contracts. Inventory does not authorize restoring obsolete calculation or scheduler lanes. Custom workbook/ZIP parsing, authentication and claim implementation require independent security, resource-bound and regression validation before general reuse.
- No tests executed, provider calls, browser execution, local writes, database writes, scheduled task changes or publication. Unread implementation and dependencies not certified.

## Inventory
- Product 2083; Controller 292; total 2375; MJS 2359/3485 (67.69%); remaining 1126; non-MJS 16.
- Duplicate register unchanged: 83 paths / 98 additional occurrences.
- Next: Batch427, next eight unregistered Product MJS.
