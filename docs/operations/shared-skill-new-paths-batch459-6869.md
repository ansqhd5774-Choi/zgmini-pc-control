# Batch459 — Controller MJS 정적 조사

- #6869 / codex/shared-skill-library-20261212
- Fixed Controller commit: 484f239bbe4ebdb8a9a42bf437098486dedf6b57; tree: 4d396279526a9597b614b8ef0211ef4289df976b; binding verified, tree not truncated.
- New paths 8, duplicate 0; two Contents reads matched text and Blob SHA 8/8; fixed tree SHA 8/8. Two full source reviews and six selected declaration/guard/test-name reviews.

| Path | Blob SHA | Static classification |
|---|---|---|
| inflation-eia-only-b-once.mjs | 96aa12bfac9547582cdde2987877b91e11f55823 | Selected declarations: pinned source and approval, provider configuration, bounded child environment and result validation, execution/upload. Historical effectful entry; actual isolation not certified. |
| inflation-eia-readback-b-once.mjs | 21eed14f088a39ad6147a5e3e84090a442489464 | Selected declarations: fixed saved file, directory and regular-file checks, timestamp validation, issue-bound result naming, readback and upload. Full implementation and live read-only effects unverified. |
| inflation-eia-readback-b-once.test.mjs | 980761a01d2f4e1b3a7340d9b511c7f5040f1dda | Full: fixed issue/request UUID, archive digest, unit/facet/order/time checks, symlink rejection, sanitized issue/request/run-bound upload fixtures. Not executed; fixture evidence only. |
| inflation-gas-electric-b-once.mjs | 644eb84a3388f251569d298bcbf227a6e7d1e7c6 | Selected declarations: fixed source roster, approval, provider configuration, result/partial summary and execution/upload. Historical collection adapter; actual quota and effects not certified. |
| inflation-manual-b/contract.mjs | ec2f44de5dc4d431160db1a52a92cd9011e3788e | Selected declarations and guards: V1/V2 manifest keys, raw blob versus CRLF checkout, approved import closure, event and process-local authorization. Full ancestry and trust implementation not certified. |
| inflation-manual-b/contract.test.mjs | 43fdfa505729d211e458522e5956cac5490b510e | Selected tests: exact two sources/targets, fixed effects, owner event and digest, CRLF preservation, explicit V2 closure admission and adversarial cases. Tests not executed. |
| inflation-manual-b/coordinator.mjs | 1c9b342a948e23bab447ed4ef57a9dd6ed42e4a9 | Full: live Core proof before shared lock, V1 exact HEAD versus V2 fixed closure, bounded official bytes, parse preflight, exclusive lease, claim and readback. Shared/Core lease acquisition or claim can throw before local flags set; wrapper has no explicit ambiguous-acquisition reconciliation. Journal failure before write may retain lock while reported preflight stop; injected adapter guarantees require independent review. |
| inflation-manual-b/coordinator.test.mjs | b030491731c20e7d044b259233e012e6c7b799c3 | Selected tests: source drift, shared lock refusal, Core proof/lease race, invalid workbook, partial commit recovery, readback uncertainty, V1/V2 source admission. Fixture tests not executed. |

## Reuse and authority boundaries
- Candidates: saved archive provenance, unit/facet validation, issue/run-bound reporting, immutable approval bytes and fixed import closure, preflight/lease/claim/readback sequencing. Review uncertain lease and claim acquisition, journal status and actual adapter guarantees before reuse. Historical approvals do not authorize new effects. No tests, simulation, PC execution, provider requests, publication or operational changes performed.
- Product MJS 2176/2176; Controller 444/1309; total MJS 2620/3485 (75.18%), remaining 865; total unique assets 2636. Duplicate register unchanged: 83 paths / 98 additional occurrences.
- Next: Batch460.
