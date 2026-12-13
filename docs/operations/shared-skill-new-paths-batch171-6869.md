# #6869 Batch171 — 신규 경로 조사

- Source: ansqhd5774-Choi/zgmini @ 584c3aec41edb91ca0b3a51c467fcddc9efa9022
- Previous ledger HEAD: 63f00ea831068732d4351e3997872848939fee44
- Fixed tree not truncated; 96/96 prior index/ledger checks, 27 candidates, 3 duplicates, 24 new reviewed.
- Duplicates: earnings-recession-history-r1 (B166), breadth-b1-r3-history-score-r4 and breadth-r2-stored-score-r2 (B170).
- Cumulative: 578/3485 (16.59%); controller 292, product 286, remaining 2907.

| Path | Blob SHA | Reusable candidate |
|---|---|---|
| lib/market-score/breadth-b1-r3-history-engine-r4.mjs | 03ce2afcfeb647748e1bd82dd474bd133a7e56ec | bounded chunks, checkpoint resume, priority protection |
| lib/market-score/breadth-b1-r3-history-ingest-r1.mjs | e2c7ef9f4b2ade7c34ea07ba543c5b68d97fe944 | input contract, protected dates, duplicate gate |
| lib/market-score/breadth-b1-r3-history-ingest-r2.mjs | a75aaa865c23a621f9fcc205eb260d92134439d9 | semantic hash, conflict protection |
| lib/market-score/breadth-b1-r3-history-r4.mjs | 790b86f9c78b05ffcde03e2ceea44012f65b3671 | identity matching, bounded retries, PIT |
| lib/market-score/breadth-b1-r3-store.mjs | d20d6d8decd4d038ef1371aec534c45357112586 | history, noop, token lock |
| lib/market-score/breadth-r2-d1-store-r2.mjs | 82694acc659f3a12d1e67c16d128a60d77bf179f | snapshot identity, validation |
| lib/market-score/breadth-r2-d1-store.mjs | aaa4ba3635b4bdb2914ef8ffac6b43b4f0efacf7 | raw dedup, event separation, retry |
| lib/market-score/breadth-r2-history.mjs | 70edad35ed1ee4d5c08d5c35fa4acc71429b1e74 | stored history, version cutoff |
| lib/market-score/breadth-r2-pipeline.mjs | e6a48d8e3dc0f59edf7e546a563a0f1b74f59195 | candidate/live isolation |
| lib/market-score/consumption-r3-baseline-history.mjs | 996b29f575766067ec56a7cba9258333f06529e5 | offline baseline, 1031 rows, 30 candidates, 278 source events, zero duplicate keys/nonfinite values/future observations |
| lib/market-score/earnings-e1-r3-d1-store.mjs | e1d2e2598df26db07c704bd6740d4da394b4c76a | issuer identity, history, run accounting |
| lib/market-score/earnings-recession-stored-r4-pc-r1.mjs | d5570bd43a1672dd5aa2bf6257489270f8411d1e | read-only SQL, parity, current vintage not PIT |
| lib/market-score/employment-r4-history-backfill.mjs | 2d613315e1e44fa605060fad32cf54fe65eec9f4 | oldest missing batch, bounded writes |
| lib/market-score/employment-r4-history-worker-domain.mjs | 0512fbd4484136fdc1e66f90d8e8214f0670b958 | parallel families, lease throttle |
| lib/market-score/employment-r4-shadow-store.mjs | b7b5b4c3bf13260d55e58d4d0510de40477f8d6e | grouped current/history writes, material revision |
| lib/market-score/employment-r6-dol-advance-store-candidate.mjs | 1ef5dc01fadcd17b47dfdf88e24508416c83508c | binary/text/record hash separation, candidate only |
| lib/market-score/employment-r6-read-model-store.mjs | 35ac75e231d17d960e68c05b66c0006fcb3f3da4 | staged version, ready pointer |
| lib/market-score/employment-r6-store.mjs | 0f1f0790fbcb89d9982e3ee7e13336f442c4c5dc | chunked raw snapshot, verified lineage |
| lib/market-score/growth-r2-chart-history-r1.mjs | 5be8095ddde83afe709ca0931d52f9934d19b360 | release-aware refresh, size bound |
| lib/market-score/growth-r2-d1-store-r1.mjs | da3d7ecb85043e26a48229716059951d3fd9a6a8 | per-db init retry, history isolation |
| lib/market-score/growth-r2-reference-history-r1.mjs | 49c06e11e09695a1d7719a8a6cc3ecf2faa6723d | strict date, revision tie rejection |
| lib/market-score/growth-r2-store-r1.mjs | 7fca74ae1b1840796620a75e406e1f57734205b5 | local file hash, duplicate key check |
| lib/market-score/liquidity-history-diagnostic-r1.mjs | d57d606ce16e4c2c044e3e612cb402e28f99df6b | overlap and bottleneck diagnostic |
| lib/market-score/stored-index-publication-order-r4.mjs | 885d5d8a5b9f7ce0ddecaab6366042698916b80f | separate publication and observation clocks |

## Static improvement candidates (not runtime-confirmed)
- High: growth chart M3 request URL includes key and is passed as sourceUrl to storage; sanitize credentials before persistence; actual exposure unverified. Cross-year provenance currently uses last response hash/URL for all rows.
- Atomic current/history grouping (R4 example) requires transactional adapter; sequential fallback not atomic. R6 snapshot chunks need completeness readback; failed initialization promise needs reset.
- Strict calendar/CIK validation, duplicate input keys, exact required identity and contiguous date coverage; distinguish missing numeric data from zero. Growth ratios need finite/zero denominator guards; exact24 set size does not prohibit duplicate rows.
- Liquidity READY_1Y gate checks start but not end or gaps; verify overlap and as-of coverage. Local growth validator can pass empty records; enforce required coverage.
- READY promotion and pointer need consistency and monotonic ordering; undated publication responses need explicit policy. Preserve current-vintage vs PIT distinction.
- Failure accounting must retain actual requests/writes and verify lease release. Exclude retired MarketParquet execution paths. Baseline absolute local path portability and shallow freeze review.

Survey only; no runtime tests, provider calls, operating DB changes, implementation or #7109 changes. Next: select unreviewed product paths using existing dedup evidence.
