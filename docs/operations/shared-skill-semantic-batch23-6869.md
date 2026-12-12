# #6869 Batch 23 semantic comparison

Source pin: 484f239bbe4ebdb8a9a42bf437098486dedf6b57. Seven source bodies reread; no new unique paths.

| Module | Blob | Finding |
|---|---|---|
| controller/common.mjs | c30be898dd62daf9413628ba3111991bb8921763 | digest(x) hashes supplied bytes/string; separate compact JSON report representation |
| controller/fixed-readonly-bytes.mjs | 94927a3f937a44f40e9867ca83aa54f8763e8cfa | existing bounded read, absolute fixed path, root, size, identity, mutation checks |
| controller/core-runtime-source-readonly.mjs | 2f2b6c883561cb773441e56e56d455e9f03a1e19 | selectCoreGitBinary identical selection behavior to R6; core identity hash scope remains distinct |
| controller/employment-r6-d1-readback-readonly.mjs | 3acd740f2ed74566563e37646794cb7c2535644e | selectR6GitBinary same Windows paths/order and non-Windows git fallback; hash(o) hashes JSON.stringify(o), not raw input |
| controller/pc-source-readonly.mjs | a543c74b0e13a1d65127bd93b03f51e083bc9802 | private sha256(bytes) duplicates digest primitive |
| controller/w05-cloudflare-deployment-readonly.mjs | 34e433596fb8b44ccf8ed11aa7296ffc0e910457 | actual R6 selector call; fixed read-only Git options |
| controller/w05-cloudflare-rum-readonly.mjs | b799211735bb026653449be95b745d49754448a1 | actual R6 selector call; same fixed Git options, different failure code |

Candidate: pure installed Git selector with existing exports preserved as compatibility wrappers; Windows no arbitrary PATH fallback, missing returns null, injected exists retained. Do not treat existence as executable integrity. Non-Windows behavior unchanged. Existing bounded reader reuse only with caller-owned verified root and bounds. Digest primitive reuse only after dependency and representation checks; do not import broad common module blindly. Keep R6 failure taxonomy, source identity, D1/Cloudflare authorization separate. Read-only Git wrapper requires exact command allowlist, checkout identity, timeout and output limits; no arbitrary args from issue.

Next: inspect existing selector tests and additional direct callsites; compare test contracts and historical receipts before catalog admission. Static research only, zero runtime tests, zero production changes. Cumulative 181/3485 MJS, controller 130/130 static inventory.