# #6869 Batch 24 — candidate test and callsite contracts

Pinned source 484f239bbe4ebdb8a9a42bf437098486dedf6b57. Six previously inventoried files reread, no new unique paths.

| Path | Blob | Evidence |
|---|---|---|
| tests/employment-r6-d1-readback-readonly.test.mjs | 964f4e1ddeaa885aa42af1be0fcf14b1309e08e2 | 7 declarations; L82–88 selector tests first/second Windows location, absent null, Linux git |
| tests/fixed-readonly-bytes.test.mjs | 83d22e2bf1aeb043209304a5a39e2c463f2adba3 | 8 declarations; exact bytes, missing/size, root/relative, symlink, short read/inode, mutation, opened size, malformed/IO |
| tests/core-status-timeout-stage.test.mjs | 0803ea1b91a8261f00835a9b659f8b3e70e50ee8 | 5 declarations; fixed stages, private stage only, unknown observation, bounded parser, normal job protected state |
| controller/cnn-public-d1-api-readback-readonly.mjs | 29d3392214c3f673f97646d620d312779d02be18 | L145 bounded read, L157 selector, L161 10s/65536 bytes |
| controller/w05-cloudflare-deployment-readonly.mjs | 34e433596fb8b44ccf8ed11aa7296ffc0e910457 | L101 selector, L105 10s/65536 bytes, L129 bounded read |
| controller/w05-cloudflare-rum-readonly.mjs | b799211735bb026653449be95b745d49754448a1 | L117 selector, L121 10s/65536 bytes, L143 bounded read |

Provisional catalog: P1 installed Git selector (platform + trusted exists -> fixed executable/null), bounded reader (fixed absolute path + verified root + explicit bounds -> exact bytes or bounded failure), digest primitive (explicit byte/string representation -> SHA256 hex). P2 read-only Git execution (fixed command allowlist, verified checkout, bounded timeout/output, scoped authorization; not arbitrary commands), stage reporting (fixed stage enum; no private leakage; not universal success). Preserve domain-specific error codes. Selector test for both locations simultaneously and Core compatibility still to check. Digest tests and dependency coupling still to check. Historical receipts not yet linked in this batch. 20 test declarations inspected, zero executed. No production changes. Cumulative 181/3485 MJS and 130/130 Controller static inventory. Next: historical #3650/#5514 receipts, exact source/test lineage and candidate evidence grades.