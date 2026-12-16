# Batch470 — Controller MJS 정적 조사

- #6869 / codex/shared-skill-library-20261212
- Fixed Controller commit: 484f239bbe4ebdb8a9a42bf437098486dedf6b57; tree: 4d396279526a9597b614b8ef0211ef4289df976b; binding verified, tree not truncated.
- New paths 8, duplicate 0; two Contents reads matched text and Blob SHA 8/8; fixed tree SHA 8/8. Three full source reviews, five selected declaration/test-name reviews.

| Path | Blob SHA | Static classification |
|---|---|---|
| research/multi-core-5900/bottleneck-simulation.mjs | ff921b597256e1a039569b9820c5a436927971e0 | Selected declarations: model-driven bottleneck scenarios, capacity and same-lane workload makespan/peak/blocked checks. Synthetic timings are not measured PC throughput. |
| research/multi-core-5900/fault.test.mjs | c08aec8907079f76f5329b36dfaf4d60817474c0 | Selected declaration only: fixture setup with contracts and worker limit. Detailed fault cases not reviewed; no fault-injection certification. |
| research/multi-core-5900/model-v2.mjs | 72d79a820a07420e0d9d8da707085ffbd6663627 | Full: immutable release identity, epoch CAS, resource conflict, fencing, exit/effect separation and output/input CAS. Depends on trusted proof ports and durable serializable store; duplicate resource keys and contradictory proof adapters require independent validation. |
| research/multi-core-5900/model-v2.test.mjs | c077dab4edb89fe6ec7cd70a27a1ec885057ea96 | Selected fixtures/test declarations: restart dedup, alias conflicts, capacity versus reservation, ABA, fence, before/after commit failure, generation pipeline and reconciliation. In-memory fixture does not establish crash durability. |
| research/multi-core-5900/model-v3.mjs | 0fe38b4905086d52435154e9a7edcd6189c3c61b | Selected declarations: release prepare/select, scoped claim, launch/process attachment, positive no-spawn reconciliation, finish and in-use deletion guard. Real process identity, transaction and fencing enforcement not reviewed. |
| research/multi-core-5900/model-v3.test.mjs | 0e8386d2d293905697107b959b1314df397995c4 | Selected test declarations: partitions/read concurrency, shared capacity, stale CAS, no-spawn fencing, historical-only output, lineage freshness and indexed hot path. Fixture metrics are not production benchmarks; tests not executed. |
| research/multi-core-5900/model.mjs | debabb9a09fc3485caa952b84007e314f62e7f95 | Full: in-memory reference state transitions, resource contracts, version pin and epoch CAS, worker capacity, unknown reservation and deletion guard. No durable store, authentication, real process tracking or recovery; caller outcome trusted. |
| research/multi-core-5900/model.test.mjs | ebd7815097888bae09fa31a20a609b0583624762 | Full: synthetic release transitions, pinned running version, conflicting resources, duplicate job, unknown retention and ABA checks. Pure fixture assertions only; no production integration or execution evidence. |

## Reuse and authority boundaries
- Candidates: resource conflict model, version pin/epoch CAS, exit/effect distinction, fencing and generation lineage fixtures. Prototype versions are related research assets, not independently certified operational skills. Prefer comparative review before selecting a canonical version. Synthetic capacity and fault tests do not establish real PC throughput or durable recovery. No tests executed, PC execution, installation or operational changes.
- Product MJS 2176/2176; Controller 532/1309; total MJS 2708/3485 (77.70%), remaining 777; total unique assets 2724. Duplicate register unchanged: 83 paths / 98 additional occurrences.
- Next: Batch471.
