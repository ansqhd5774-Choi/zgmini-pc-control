# Batch475 — Controller MJS 정적 조사

- #6869 / codex/shared-skill-library-20261212
- Fixed Controller commit: 484f239bbe4ebdb8a9a42bf437098486dedf6b57; tree: 4d396279526a9597b614b8ef0211ef4289df976b; binding verified, tree not truncated.
- New paths 8, duplicate 0; two Contents reads matched text and Blob SHA 8/8; fixed tree SHA 8/8. Six full source reviews, two selected declaration/test-name reviews.

| Path | Blob SHA | Static classification |
|---|---|---|
| sidecar-b/receiver.test.mjs | f4cd54966dc92b745dea5e3a516c9fa743623cb4 | Full: one negative fixture rejects missing pinned issue before PC IO; no positive receiver integration or IO spy assertion in this file. |
| sidecar-b/report.mjs | e5a92d2f46af7d2746acb70b9ed1ff1b63c8f6ce | Selected declarations: event request, bounded idle counters, sanitized result and current digest, paired publication. Full origin binding, effect versus delivery classification and CAS implementation not reviewed. |
| sidecar-b/report.test.mjs | 8419ae111b6571bacb452e8b19ce30c6df3862e2 | Selected test names: exact origin/current bytes, unknown/recovery projection, atomic pair, CAS rejection, lost acknowledgment reconciliation, bounded result-only rebase and overwrite prevention. Mock tests not executed; real remote atomicity not established. |
| sidecar-b/trusted-approval.mjs | 328c022286e9c8ef460756a143b3c38587831495 | Full: fixed manifest path, exact control HEAD, tracked and clean leaf, realpath and size checks, delegated admission digest. File checks/read are separate; trusted checkout and Git executable remain prerequisites. No proof of concurrent mutation resistance. |
| sidecar-b/trusted-approval.test.mjs | 7dac4961983fdf2ea905c4d2a214562f3a0ab00b | Full: mocked Git, temporary fixture cleanup, HEAD drift, dirty/untracked/missing file, forged hash, path scope and actor rejection. No actual Git or junction race fixture visible. |
| sidecar-b/w06-approved-pin.test.mjs | 38bcc55fefebc09b42f20c4aeeed7b0368377cfd | Full: exact V1/V2 candidate hashes, equal size and unique source literal substitution, schema/byte mismatch rejection. Historical pins are not current runtime evidence. |
| sidecar-b/w06-r3-operating-approval.test.mjs | cc45ce60a248d18755aa6c67e35ebcf8a135d026 | Full: historical manifest and target/preimage/candidate pins, fixed Task/wrapper and no unrelated effect flags, altered source/bytes rejection. Does not measure live task or installed source. |
| sidecar-b/w06-r3-ready-approval.test.mjs | 3bbd92db8c9b2559b4695ec8edcadfcf89ace0a7 | Full: new one-shot request identity with identical other manifest fields, prior failure receipt and later read-only readiness fixture. Historical readiness is not lasting permission or fresh observation; actual receipt authenticity not independently checked in this review. |

## Reuse and authority boundaries
- Candidates: clean committed manifest read, exact byte substitution proof, bounded receipt projection and paired CAS delivery/reconciliation fixtures. Review concurrent file mutation, actual Git/remote transport and current observation provenance before reuse. Historical approvals and readiness cannot transfer. No tests executed, PC execution, installation or operational changes.
- Product MJS 2176/2176; Controller 572/1309; total MJS 2748/3485 (78.85%), remaining 737; total unique assets 2764. Duplicate register unchanged: 83 paths / 98 additional occurrences.
- Next: Batch476.
