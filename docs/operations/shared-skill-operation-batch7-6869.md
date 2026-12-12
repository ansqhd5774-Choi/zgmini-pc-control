# #6869 operation contract survey batch 7
Pinned control commit 484f239bbe4ebdb8a9a42bf437098486dedf6b57. Six targeted bodies read; static export/import and dispatcher mapping, not runtime proof.
| Module | Blob | Dispatcher line | Candidate |
|---|---|---:|---|
| controller/fear-greed-archive-readonly.mjs | da8f49c5904e3453141c64b2a692182606fbab15 | 589 | fixed archive inspection |
| controller/cnn-public-d1-api-readback-readonly.mjs | 29d3392214c3f673f97646d620d312779d02be18 | 590 | scoped local/D1/API comparison |
| controller/pc-source-readonly.mjs | a543c74b0e13a1d65127bd93b03f51e083bc9802 | 593 | source inventory and hashes; legacy fallback |
| controller/writer-publication-evidence-readonly.mjs | fa8246946dc0ebd21aaf735b88212a7420729eec | 595 | saved publication evidence |
| controller/core-runtime-source-readonly.mjs | 2f2b6c883561cb773441e56e56d455e9f03a1e19 | 582 | runtime source and lock ownership |
| controller/shared-resource-release-readonly.mjs | 94e46e9328697fb076cd397011498161d5427f3e | 587 | paired resource observations |
CNN imports archive inspector and fixed byte reader; writer publication also imports fixed byte reader; runtime source imports native identity; shared resource imports source context. Preserve fixed scopes, read-only contracts and existing authorization. Network readback is not zero-network by definition. No generic SQL, arbitrary path or command execution exposure. No historical receipts or tests checked for these six in this batch. Targeted Node paths 48/3495, overall 0/6. Prior seven deep operation reviews plus six targeted static module reviews are not equivalent to 13 fully verified operations. Next inspect remaining readback and runtime modules and link evidence. No production changes.