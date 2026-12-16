# Batch491 — Controller MJS 정적 조사

- #6869 / codex/shared-skill-library-20261212
- Fixed Controller commit: 484f239bbe4ebdb8a9a42bf437098486dedf6b57; tree: 4d396279526a9597b614b8ef0211ef4289df976b; binding verified, tree not truncated.
- New paths 8, duplicate 0; double Contents text/Blob SHA match 8/8; pinned tree SHA 8/8. Six full reviews, two selected assertion/declaration reviews.

| Path | Blob SHA | Static classification |
|---|---|---|
| tests/controller-cline-development-result-contract.test.mjs | 374d49e1d5ffc158c894f561b5e44e019a9a192a | Selected declarations/assertions: exact SDK result provider/model/iteration/time and prompt binding, pre/post hashes, allowed paths, duplicate/unchanged patch rejection, source/prompt redaction. Contract acceptance is not evidence of actual model execution. |
| tests/controller-cline-development-route.test.mjs | b39dcca6cb40cb48f2e284d42bccb088935cad26 | Selected declarations/assertions: approved originals to fixed child, tamper rejection, unauthorized request before HTTP, exact approval identity and redacted result. Named real-child tests not executed; transport and host integration unverified. |
| tests/controller-cline-development-source-reader.test.mjs | bd062bfbec3aeb248ce000f5828027e058bc6ef8 | Full: approved request/spec before fetch, exact commit/tree/blob identity, duplicate/truncated tree and nonregular/executable mode rejection, bounded canonical base64 integrity. Injected Git API does not establish live provenance. |
| tests/controller-cline-development-stage.test.mjs | c00927a15465680153c1ad225bc7b138cd5976ba | Full: authenticated staging/readback, exclusive no-overwrite, exact run/issue/request/source binding, manifest hash/encoding and extra field rejection, unrelated operation bypass, rerun refusal. Temporary fixtures do not establish production ACL or durability. |
| tests/controller-cline-development-stager.test.mjs | fd524ef8aa5ceaae8c95f631740e5a162bc3a045 | Full: labeled-event staging chain, unauthorized actor before network, missing token and 403/404 failure, no overwrite and token exclusion. Synthetic credentials and fetch do not prove real authorization. |
| tests/controller-cline-development-termination.test.mjs | 3c1a2d41b302676fe205a4034c25b592123cb158 | Full: exact operation/code/status and explicit unverified termination classification, ordinary denial and verified failure excluded. Predicate fixture does not establish actual process death or recovery lease behavior. |
| tests/controller-cline-fixed-communication.test.mjs | 3316cc55c0f4c086c0fef2a58bc47350b9e81f9e | Full: strict result parser, provider/model/cost/completion/count/tool-event checks, fixed Windows invocation and inherited credential exclusion. Historical result shape and mocked spawn do not demonstrate current inference or installed CLI. |
| tests/controller-core-lock-source-contract.test.mjs | 8c5337da44103f46587ed75fd437d4c3e171f5d8 | Full: cross-module task-engine/Node lock-owner source fixture and inflation observer contract, absent legacy lockOwner fails closed, no B authority or raw command disclosure. Injected snapshot does not verify actual Windows PID or lock. |

## Reuse and authority boundaries
- Candidates: strict result contract, immutable source acquisition, authenticated no-overwrite stage, bounded failure classification and cross-module lock evidence. Test-only assets, not certified runtime skills. Mock transport, historical evidence and fixture assertions do not confer execution authority. Tests executed 0; operational changes 0.
- Product MJS 2176/2176; Controller 700/1309; total MJS 2876/3485 (82.53%), remaining 609; total unique assets 2892. Duplicate register unchanged: 83 paths / 98 additional occurrences.
- Next: Batch492.
