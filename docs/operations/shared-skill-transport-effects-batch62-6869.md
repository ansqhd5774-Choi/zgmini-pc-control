# #6869 Batch62 transport/authentication effects
Controller immutable source 484f239bbe4ebdb8a9a42bf437098486dedf6b57; product tree 584c3aec41edb91ca0b3a51c467fcddc9efa9022. Product tree is a reference implementation, not proof of bytes installed on PC.
| Controller handler | Blob | Direct observed contract |
|---|---|---|
| inflation7-d1-readback-readonly | 1b0c8692c887362a020f2cc2b097ded8819bf62b | fixed parameterized SELECT, Git subprocess, dynamic Writer client |
| inflation19-d1-readback-readonly | 0c74595b8f94e1e4fca521a230d823f2b089972f | same transport pattern, distinct local payload comparison |
| inflation-r2-d1-readback-readonly | 088a60c36f82c435e687ce11c50e1919170a5272 | fixed SELECT, Git subprocess, local R2 inspection |
| w05-cloudflare-deployment-readonly | 34e433596fb8b44ccf8ed11aa7296ffc0e910457 | GET, redirect error, no-store, Git subprocess, credential loader |
| w05-cloudflare-rum-readonly | b799211735bb026653449be95b745d49754448a1 | GraphQL POST reads, optional browser query, Git subprocess, credential loader |
All five import existing bounded reader and Git selector. No claim of complete transitive closure.
## Product transport source
- d1.mjs b45c04e05e3f7dd544ad07e9e1b40d42cc9e7b7f: D1 query uses HTTP POST even for SELECT, 60s timeout; query rejects non-readonly SQL and checks returned rows_written; one retry for transient read failure or changed credential, Retry-After above 5s stops. General request/adapter also supports writes, so do not expose entire client as readonly capability. Adapter optional directory caches to disk; direct query does not invoke save.
- credential: API token path or official Wrangler OAuth file read. Near-expiry wait/re-read; expired credential invokes official whoami subprocess (60s timeout), then rereads credential file; valid renewed file may reconcile timeout. Credential file mutation is a possible delegated CLI effect, not a directly observed write in credential function. Cloudflare W05 explicitly passes apiToken:null on default loader.
- d1-transient.mjs c7b37c470da1d9e19e40a3dac4452452602297c0: transient classification, no mutation replay by query retry wrapper.
- d1-diagnostics.mjs 6bbec7625812989ed500982dc23caa7435e24b27: bounded diagnostic metadata and optional separate append helper; query callback may have effects, not automatically invoked append helper.
- core-release-native.mjs 09347ac6e56a331a69e795b762b5620e1eb03683: pinned execution and D1 binding guards conditional on core-releases root; do not assume those guards activate for legacy checkout. Controller source integrity checks remain necessary.
## Regression evidence
tests/d1-request-auth-refresh.test.mjs blob 86966eb7f9b0d48b44b88e537c710270a17c9173: seven test declarations inspected, covering expiry, near-expiry wait, concurrent renewal, timeout reconciliation, per-request credential resolution, unchanged rejected credential/mutation no replay, second rejection stop. Not executed.
## Classification
Separate SQL READ, HTTP POST/GET, conditional auth refresh process and possible credential state change. POST alone is not a business mutation. Zero D1 writes does not establish zero authentication effects. Existing source checks and bounded reader preserved; no new execution permission. No live API, credentials accessed, tests run or production changes. No new path credit. Historical 293/3485 provisional.
Next: verify readback test bodies and per-handler Git integrity differences; recover B33–35 exact historical ledger refs and reconcile unique paths.
