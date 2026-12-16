# Batch487 — Controller MJS 정적 조사

- #6869 / codex/shared-skill-library-20261212
- Fixed Controller commit: 484f239bbe4ebdb8a9a42bf437098486dedf6b57; tree: 4d396279526a9597b614b8ef0211ef4289df976b; binding verified, tree not truncated.
- New paths 8, duplicate 0; two Contents reads matched text and Blob SHA 8/8; fixed tree SHA 8/8. One full source review, seven selected declaration/test-name reviews.

| Path | Blob SHA | Static classification |
|---|---|---|
| tests/ci-native-dispatch.test.mjs | 4ce9d910f343d3ec0b2ec9e8814ad34c76525501 | Selected test declarations: installed receiver and immutable workflow pin, exact approval/run, durable claim, unknown POST and no repost across policy revisions. Fixture transport and actual cross-run durability unverified; dispatch acknowledgment is not execution proof. |
| tests/ci-native-policy-successor-host-swap.test.mjs | 4b9b11fbe1504589fd77271460273de792f8bb19 | Full: static PowerShell token/regex checks for owner-only scope, pinned preimage, mutex ACL, backup/journal, remote receipt proof and rollback claim absence. Assertions do not establish semantic enforcement or actual ACL/atomic rollback; historical pins not transferable. |
| tests/ci-native-policy-successor-windows.test.mjs | d04e80ba6c010022ef4aecade356e027f560db5d | Selected fixture/test declarations: Windows-only parser, exact claim namespace, CAS/ACL rejection, post-rename restoration and terminated-child recovery. Platform-conditional tests not executed; actual crash recovery unverified. |
| tests/ci-native-publisher-local-readonly.test.mjs | 9af8aa671813797353536410bf86aed83ee5112f | Selected test names: fixed readonly scope/root metadata, sanitized policy/proof, alias/overlap/drift rejection, disabled state and owner gate. Observed candidate does not confer authority; live local host and installed policy unverified. |
| tests/ci-public-owner-submission-scope.test.mjs | 7804c4ceaac052738fc2bb966bbf9934be2bffd9 | Selected declarations: immutable owner merge scope, rejection of serialized/forged capability and bot self-approval, exact policy and unique handoff resolution. Submission scope is not execution authorization; mocked API provenance and actual grant freshness unverified. |
| tests/ci-zizmor-pr.test.mjs | 2be5c375e32254be63bc82ad295218ff4c411ba6 | Selected test names: exact PR audit scope, release hash rejection, bounded JSON/SARIF/diagnostic rule IDs, malformed output and hosted runner pin. Scanner execution, security coverage and output parsing implementation not fully reviewed. |
| tests/cloudflare-rum-field-parser.test.mjs | f73bf3a4a70dee07ed7ecaa3a3991d169e49f717 | Selected test names: account/host/window scope, P75 unit conversion and thresholds, zero versus absent metrics, device/bot filtering, GraphQL errors, duplicate groups and sample confidence. Aggregated field evidence not a site certificate; actual provider response semantics and current measurements unverified. |
| tests/cnn-public-d1-api-readback-readonly.test.mjs | 10935301fc2107775b3d65f69f8fe8c0dd8b6908 | Selected declarations: fixed read-only local/D1/API comparison, observation identity, historical range, exact score and generation transitions, bounded retry and optional history. Fixture evidence and named SQLite tests do not prove actual current data parity; zero versus missing and independent failure scopes retained. |

## Reuse and authority boundaries
- Candidates: durable effect claim and acknowledgment classification, exact successor CAS/recovery, owner submission provenance, bounded audit parser, RUM metric confidence and cross-store readback comparison fixtures. Test-only assets, not certified runtime skills. Historical approvals and source assertions cannot authorize effects. Actual Windows crash recovery, scanner behavior, API provenance, provider metrics and current data parity remain unverified. No tests executed, PC execution, installation or operational changes.
- Product MJS 2176/2176; Controller 668/1309; total MJS 2844/3485 (81.61%), remaining 641; total unique assets 2860. Duplicate register unchanged: 83 paths / 98 additional occurrences.
- Next: Batch488.
