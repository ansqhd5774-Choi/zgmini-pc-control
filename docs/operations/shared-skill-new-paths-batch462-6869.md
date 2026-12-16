# Batch462 — Controller MJS 정적 조사

- #6869 / codex/shared-skill-library-20261212
- Fixed Controller commit: 484f239bbe4ebdb8a9a42bf437098486dedf6b57; tree: 4d396279526a9597b614b8ef0211ef4289df976b; binding verified, tree not truncated.
- New paths 8, duplicate 0; two Contents reads matched text and Blob SHA 8/8; fixed tree SHA 8/8. Four full source reviews and four selected declaration/test-name reviews.

| Path | Blob SHA | Static classification |
|---|---|---|
| inflation19-gas-refresh-b/receiver.test.mjs | afb5b4d6c2fdb7ad85e05b893a400f8fd3538e4d | Full: scoped manifest, old preimage and isolated receipt, source hash drift, owner/event/run attempt and paired request identity, bounded receipt fixture. Tests not executed. |
| inflation19-gas-refresh-b/upload.mjs | 911ba29e8a8a5e5e0c3a99e03b4a9328afb79ea0 | Full: fixed issue admission, bounded report projection, existing comment marker search and POST response equality. Source SHA is 40 hex in receiver but safeSha only accepts 64 hex; source identity lost in receipt. Report lacks request/run binding and PASS completeness enforcement; first-page dedup and concurrent POST not atomic. |
| inflation19-public-d1-b-once.mjs | 52d92d0f5ce70209f1d07b32b46620a57089fdb9 | Selected declarations: pinned source/publisher, fixed key, request/platform admission, child process and route gate, execute/upload. Historical effectful entry; actual reservation and publication implementation not fully reviewed. |
| inflation19-public-d1-b-once.test.mjs | 4a1aa835f8e6adfda67061518cb3dffbc5936bc0 | Full: fixed owner/private issue, paired UUID, source, target key and marker, extra fields and replay/platform rejection. Synthetic admission tests only. |
| inflation19-public-diff-a-once.mjs | 716a6dd0711fc9d84924c47f2e2587d5c4c47a34 | Selected declarations: fixed source, request, payload comparator, public reader, sanitized report and upload. Actual comparison semantics, bounded GET and privacy enforcement not fully reviewed. |
| inflation19-public-diff-a-once.test.mjs | 112306bcd21b782083446085fcf87a85a01758ef | Selected tests: owner identity, full coverage, material/metadata/checkpoint differences, version collision, fixed GET and redaction. No tests executed. |
| inflation19-public-preview-b-once.mjs | 8463f32272848511c9f58533ef75ef7e89591f37 | Selected declarations: fixed source/approval, bounded issue result name, preview validation, limited environment, execution and upload. Read-only label not independent effect proof. |
| inflation19-public-preview-b-once.test.mjs | e7d0c14dd34fd57334303f4a53b2ae7ed7d73289 | Full: request/ref identity, source and replay rejection, full and partial coverage, explicit missing source roster, no mutation and redaction fixture. Actual runtime counters not proven. |

## Reuse and authority boundaries
- Candidates: request identity and source pin, bounded receipt, fixed-key publication, material/metadata comparison and explicit partial coverage. Review SHA40 versus SHA64 mismatch, raw request/run binding, status-specific completeness and comment dedup pagination/race before reuse. Historical approvals do not authorize new effects. No tests, simulation, PC execution, provider requests or operational changes performed.
- Product MJS 2176/2176; Controller 468/1309; total MJS 2644/3485 (75.87%), remaining 841; total unique assets 2660. Duplicate register unchanged: 83 paths / 98 additional occurrences.
- Next: Batch463.
