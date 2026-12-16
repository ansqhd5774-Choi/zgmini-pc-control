# Batch458 — Controller MJS 정적 조사

- #6869 / codex/shared-skill-library-20261212
- Fixed Controller commit: 484f239bbe4ebdb8a9a42bf437098486dedf6b57; tree: 4d396279526a9597b614b8ef0211ef4289df976b; binding verified, tree not truncated.
- New paths 8, duplicate 0; two Contents reads matched text and Blob SHA 8/8; fixed tree SHA 8/8. Five full source reviews and three selected declaration/guard/test-name reviews.

| Path | Blob SHA | Static classification |
|---|---|---|
| inflation-bls8-b-once.mjs | ea0070a5b2ae65a82cb758527650829a84551743 | Selected declarations: request, approval, source hash, provider key, child environment and result validation, execution/upload. Historical effectful entry; actual limits and credential isolation not certified. |
| inflation-census-api-b/contract.mjs | 28c532f1eea29cebda9900714bc02dc74e3380b6 | Full: exact manifest keys, fixed endpoint/selector/paths, bounded effects, request and manifest digest binding, frozen WeakSet proof. Proof is process-local identity not independent authentication; trusted event and manifest ancestry require separate verification. |
| inflation-census-api-b/contract.test.mjs | d9243c3e0bfb057aea4eff77e36adb9353428dc5 | Full: proof identity, rejection of widened effects, request identity, digest and source pin syntax fixtures. No live authentication or execution proof. |
| inflation-census-api-b/coordinator.mjs | 3613fb18984bc67ab74abbe79a96737467a4014d | Full: preimage verification, existing Writer/Core lease order, one-way claim, journal, collector/readback validation and uncertain-state recovery. Injected lease/provenance methods rely on throw-on-failure; Writer acquisition failure before writer=true has no explicit ambiguous-acquisition reconciliation in wrapper. |
| inflation-census-api-b/coordinator.test.mjs | af39219f75498227eabf0bdd73c3ce17a5e55294 | Selected test names: ordering, owner/source drift, claim and lease uncertainty, bounded provider effects, raw archive provenance, freshness and scoped collector. Tests not executed. |
| inflation-census-api-b/report.mjs | 476b4c095d8d7d7266f884fc520850d0ddd26e50 | Full: bounded result projection, create-only JSON/TXT and exact byte readback; incomplete pair downgraded in receipt. Exported publisher accepts plain proof and event arguments without asserting process-local proof identity or binding issue number; CLI reauthorizes, but helper is not standalone authorization. Fixed zero counters not independent telemetry. |
| inflation-census-api-b/report.test.mjs | 316e8fc208b68eb862555e8dd8ac4237a9c3001c | Full: strict result status, bounded counters, secret/raw field stripping and paired remote readback fixtures. Mock proof and remote adapter do not establish actual authorization or transport behavior. |
| inflation-census-api-b/windows-adapter.mjs | cfb2a8ae52fde27e570e1d17570703c15b72fec8 | Selected declarations and guards: fixed regular files, Git provenance, archive digests, readback time window, owner-bound lease and claim checks, scoped collector. Actual Windows/lock race behavior and source ancestry implementation not fully reviewed. |

## Reuse and authority boundaries
- Candidates: exact effect contract, process-local proof identity, existing lease order, one-way claim, recovery retention, bounded result projection and paired readback. Review ambiguous Writer acquisition and publisher proof/issue binding before reuse. Preserve existing authority and shared resources; historical approvals do not transfer. No tests, simulation, PC execution, provider requests, publication or operational changes performed.
- Product MJS 2176/2176; Controller 436/1309; total MJS 2612/3485 (74.95%), remaining 873; total unique assets 2628. Duplicate register unchanged: 83 paths / 98 additional occurrences.
- Next: Batch459.
