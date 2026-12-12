# #6869 Batch67 supply and SP500 dependencies
Product tree 584c3aec41edb91ca0b3a51c467fcddc9efa9022. Baseline 306 reconstructed from 15 ledgers. Five new paths explicitly checked against baseline; sixth extra-sources fetched after tool-call limit, not credited until dedup.
| Path | Blob | Classification |
|---|---|---|
| lib/diagnostic-layer/supply-r10-candidate.mjs | 20aa51c85723ac20b1886cbb8ad5d5c27fa78161 | domain scoring, OLS and historical percentile |
| lib/diagnostic-layer/supply-r10-factor-mini-history.mjs | 012ea40c2e70fffe3ecea1b39e90978d33a0947e | domain trend, missing/gap preservation |
| scripts/supply-source-validation.mjs | 5e2784693be17be1436015e87affa5543e7bc5ed | CSV validation and restricted paired storage |
| scripts/pc-writer/collect-sp500-shadow.mjs | 041f2184ceeda16c211c8a065e88d76f9d847afb | quota collector, domain merge |
| scripts/supply-r10-source-audit.mjs | a614c3c7cb5172f364ae25f25c732eed443a3102 | top-level network and file writes, CLI only |
Uncredited: scripts/supply-r10-extra-sources.mjs blob 69bda2ca203b2da1d3ad601fcf3e76b7c109808f, explicit collector with three parallel fetches and manifest write; dedup pending.
## Findings
Supply FRED CSV requires strict UTC date roundtrip and increasing dates, skips missing values. SP500 parser checks date shape only, sorts and rejects duplicates, filters nonpositive values. Do not merge validators without preserving distinct contracts. Supply raw and JSON .next files are renamed separately; pair-wide atomicity and concurrent safety not proven. Source audit executes at import/top level, unlike guarded extra-sources CLI; never import audit as inert skill. Supply percentile uses prior up to 240 observations, minimum 60, ties half-weight; distinct from whole-array ER1 rank. Factor mini history rejects duplicate months and marks gaps, not zero fill.
Treasury test body remaining section read at fixed tree (blob 711ad48d21a55789abd9a790ab1b42925be4acc2); mocked malformed metadata, JSON/content type, overlap, short page, network error redaction, HTTP503, URL mismatch and declared oversize. No actual streaming overflow proof. Five declarations inspected across B66–67, not executed.
Cumulative 311/3485 (199 Controller,112 product), denominator historical, 3174 remaining. Static excerpts, not full semantic certification. No tests/live calls/production changes. Tool call limit interrupted sixth dedup; recovered source separately, no credit. Next dedup sixth and follow actual imports xlsx-lite, nyfed-worldbank adapters/components; compare date and storage contracts.
