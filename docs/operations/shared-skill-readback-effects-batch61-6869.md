# #6869 Batch61 readback handler effect review
Source branch codex/shared-skill-library-20261212; static inspection only.
| Controller module | Blob | Observed direct calls / boundary |
|---|---|---|
| sector-r3-d1-api-readback-readonly.mjs | af37c24c59e298b43561f0a87f59081138332fce | fixed SELECT, public GET, Git subprocess, local ledger dependency |
| cnn-public-d1-api-readback-readonly.mjs | 29d3392214c3f673f97646d620d312779d02be18 | fixed SELECT, public GET, Git subprocess, SQLite dependency; open mode not certified here |
| employment-r6-d1-readback-readonly.mjs | 3acd740f2ed74566563e37646794cb7c2535644e | bounded config/checkpoint reads, Git subprocess, approved client dynamic import, parameterized SELECT, local digest verification |
| market-r54-d1-api-readback-readonly.mjs | 06ab7000a9f3cae8bd8529e314869f4d0f3e31d2 | fixed SELECT, public GET, Git subprocess, source inventory dependency |
| w05-five-key-d1-api-readback-readonly.mjs | a0ebb756fe0e641b27bdd2db8ccc9592c1dc28ab | bounded config read, Git subprocess, tracked source integrity and path checks, delegated approved D1/API readers |
| ionq-d1-readback-readonly.mjs | ed9a6cdcb4507788b2be41b4c85de28d552876f3 | parameterized SELECT, Git subprocess, approved native source dependency |
| consumption-r5-d1-api-readback-readonly.mjs | a6eb90a66f47485f02bdd451d56dafa4a3da35f8 | fixed SELECT, public GET, Git subprocess, pure comparator dependency |
## Existing reusable dependencies
- fixed-readonly-bytes.mjs blob 94927a3f937a44f40e9867ca83aa54f8763e8cfa: all seven import existing bounded file reader. Requires caller-verified absolute root and fixed path; lstat/realpath containment, size bounds, open/fstat identity checks, complete read and post-read size/mtime checks. Not a general path discovery or complete race-proof sandbox.
- selectR6GitBinary in employment-r6 module: six other reviewed modules import existing selector. R6 and W05 use same Git timeout 10000ms and maxBuffer 65536, optional locks disabled. W05 additionally checks source file symlink and realpath containment; do not collapse differing integrity policies.
- consumption-r5-d1-api-comparator.mjs blob 866661e0930c2f983ff234241198dbaeec2d0501: pure comparison with 2MB body limit, strict date roundtrip, bounded trend, score range, semantic comparison rather than whole-body equality. Domain-specific scoring/shape stays separate.
## Effect and evidence boundaries
D1 SELECT describes SQL semantics, not HTTP transport method or credential refresh side effects. Dynamic imported Writer client and its transitive dependencies have not been certified here. W05 structural 5-key match remains STATE_UNKNOWN without deployment identity/runtime proof; R6 local mismatch returns PARTIAL in helper. No status normalization change proposed. No tests executed or live requests made. No new path credit; historical 293/3485 provisional, B33–35 and denominator unresolved.
Next: inspect remaining inflation and Cloudflare readback handlers, then trace approved Writer client transport and authentication dependencies and locate existing regression tests. No production changes.
