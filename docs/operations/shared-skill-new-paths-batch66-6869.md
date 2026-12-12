# #6869 Batch66 runtime imports and calendar regression survey
Product tree 584c3aec41edb91ca0b3a51c467fcddc9efa9022. Baseline 302 reconstructed from 14 original ledgers. Four new paths, zero overlaps.
| Path | Blob | Classification |
|---|---|---|
| scripts/pc-writer/supply-r10.mjs | 24c9e5a7d7ad91f64b080b457672da2a538bf7dc | collection orchestration, subprocess and durable storage, restricted |
| scripts/pc-writer/asset-r10-sp500-refresh.mjs | 33ba4adb14bc534df93aabce8a6ed4604246b3d2 | explicit source approval, checkpoint/backoff, delegated collector |
| scripts/pc-writer/earnings-risk-provisional-r23-hook.mjs | f40dce0f0530984baa8fc985afe4da433d2602d1 | Windows sidecar dispatch, not completion evidence |
| tests/treasury-auction-history-source.test.mjs | 711ad48d21a55789abd9a790ab1b42925be4acc2 | five regression declarations, static only |
First three are actual imports of local-cycle.mjs. Treasury test discovered by source symbol search then fetched at fixed tree.
## Contracts
Supply success cache 24h, failure backoff 6h, two fixed subprocesses each timeout 120s, source manifests and JSON digest readback. SP500 success 24h/failure 2h, explicit source approval, existing root and DB checks. Do not merge backoff semantics or infer provider authority. R23 checks sidecar file presence/non-symlink, config, Git HEAD and tracked dirty state; detached process returns DISPATCHED_UNVERIFIED, not successful observation. Git calls 15s, unlike prior 10s readback group; no explicit maxBuffer in these calls. Child effects not audited.
Calendar collector existing release-calendar.mjs: EIA/USDA/CFTC/Treasury buffered text and character length limits, URL comparison after fetch; unlike TA_WS stream cap and explicit redirect:error. Store readback checks vary by provider. Five FiscalData regression declarations cover URL/window, one page, multi-page, malformed/overlap, network/HTTP/redirect/size. No tests executed; only first excerpt and declarations inspected.
Cumulative 306/3485 (199 Controller,107 product), historical denominator unverified, 3179 remaining. No live calls or production changes. Next follow actual supply and SP500 dependencies, inspect strict date validators and complete regression bodies; full denominator readback remains blocked by absent read-tree connector.
