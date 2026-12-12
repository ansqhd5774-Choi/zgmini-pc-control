# #6869 receipt and test lineage batch 6
Read original JSON/TXT pair on main: results/maintenance-19800000-6364-4db6-9c31-202612080001.{json,txt}. Blob SHA matches batch 5 evidence: 173f23b08b4073a6c172430b6fab75c326e849aa / be0323e90f46cdaa37e8cb33055c0579c2d2721f.
Both agree on request, SUCCEEDED, WRITER_NATIVE_CORE_REGISTERED, manifest, native source, candidate source, 3 files, no automatic retry. JSON nativeRegistrationVerified=true, runtimeVerified=false; protected state/workflow null, TXT UNVERIFIED. Registration is not runtime proof. Separate historical live verification in batch 5 must retain its scope and timestamp.
Test lineage at historical candidate d8e970dffb272c7cd9d0d71127ebce21d445064f compared with batch 5 pinned tree:
- publication-guard.test.mjs ab94ab269fa318cff0650db5d7fada329b370232 SAME
- functional-provider-counts.test.mjs d47213e4a333ba47c9e954940e693874bc2bd148 SAME
- functional-provider-publication.test.mjs 31adf1953e9882d47a669fedc91cb727c2e82050 SAME
- functional-provider-runtime.test.mjs 6f935371693a4a789263c48e3a6aac855bdaff23 DIFFERENT
- functional-provider-stored-proofs.test.mjs 8f429fc50c70c9e653a9e818fd4a60661aedd40e DIFFERENT
3/5 same blobs; historical aggregate test count does not prove individual execution. No tests rerun. Candidate skills: receipt pair identity verification, registration/runtime distinction, exact revision test evidence binding. Keep authorization and existing implementation boundaries. 42/3495 unique targeted paths unchanged; overall 0/6. No production change. Next inspect remaining registered operation contracts and evidence, then classify reusable skills.