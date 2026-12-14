# Batch259 — Product MJS 자산 8개 정적 조사

- Fixed Product source: `ansqhd5774-Choi/zgmini@584c3aec41edb91ca0b3a51c467fcddc9efa9022`; recursive tree SHA `ddf902ad35713fd876843f0aacd2e61fb542e91d`; 3,057 entries, `truncated=false`.
- Starting canonical inventory: B75–B258, Blob SHA `fcc43ee9ed0e095d97b8fdba854a9bb538f7a4a9`; exact `repository + path` exclusion applied before reads.
- Candidate selection: 8 Product `.mjs` paths absent from all 1,031 current canonical records; no exact-path duplicate.
- Every selected source was fetched twice from the same pinned Product commit. Blob SHA repeatability: **8/8**; source SHA equals pinned recursive-tree entry SHA **8/8**.
- Supporting test files were fetched and inspected for behavior/call-site corroboration. **Tests were not executed**.

## Selected assets and classification

1. `lib/animation-progress.mjs` — 순수 진행률 clamp: 잘못된 duration/시계값을 안전 종료값으로 처리
   - Source Blob SHA: `2979c19b87b70b442e63f2654b9f39acc66eb58f`
   - Test: `tests/animation-progress-r1.test.mjs` (Blob SHA `21a83a354c522c0df8d306264a31a7bd684eae0b`; inspected, not executed)
   - Classification: pure/shared utility candidate
2. `lib/chart-extrema.mjs` — 표시된 날짜 관측치 기반 extrema·인덱스·라벨 배치/leader geometry
   - Source Blob SHA: `3bfa2c40ef5c53ed5ea439a1a673dd61d9be2e62`
   - Test: `tests/chart-extrema.test.mjs` (Blob SHA `23b9570f04cb8ed5935acb385c1f9e34eb4099dd`; inspected, not executed)
   - Classification: pure/shared utility candidate
3. `lib/cnn-intraday-buckets-r1.mjs` — 실제 CNN source observation만 분 단위 버킷으로 묶는 표시 전용 projection
   - Source Blob SHA: `6a3ad9502c91f5935885d861aa48a34260bb9377`
   - Test: `tests/cnn-intraday-buckets-r1.test.mjs` (Blob SHA `2cf8e5e211d520ac8b2774c746289fd3b2e1845e`; inspected, not executed)
   - Classification: domain-bounded helper; retain existing Product ownership/authority
4. `lib/cnn-observed-reader-integrity-r1.mjs` — 동일 observation/check instant의 충돌을 거부하는 저장 reader integrity helper
   - Source Blob SHA: `c7085cf57f1a46253ae2f84f16b0be8ba25241d7`
   - Test: `tests/cnn-observed-reader-integrity-r1.test.mjs` (Blob SHA `81573fc74a16387a6f194b1545ad595714550370`; inspected, not executed)
   - Classification: domain-bounded helper; retain existing Product ownership/authority
5. `lib/cnn-observed-sampling-r1.mjs` — 실제 관측치 first/last/min/max bounded sampling 및 period projection
   - Source Blob SHA: `4a5d28b976f081d456906d32e323b9d2b47f4a92`
   - Test: `tests/cnn-observed-archive-r1.test.mjs` (Blob SHA `a9601e125599fbc015be5fe2bdc323c89c7f9f4c`; inspected, not executed)
   - Classification: domain-bounded helper; retain existing Product ownership/authority
6. `lib/cnn-period-chart-r1.mjs` — 실측 source/daily fallback 기반 period chart bucket 및 range projection
   - Source Blob SHA: `3d439bcd69abda1e56465ed53b598c1073cd6617`
   - Test: `tests/cnn-period-chart-r1.test.mjs` (Blob SHA `1b1d36718d7e022aac6c86821f9603322921cc9b`; inspected, not executed)
   - Classification: domain-bounded helper; retain existing Product ownership/authority
7. `lib/company-detail-route.mjs` — SEC CIK/ticker/exchange 검증 후 단일 회사 detail route resolve
   - Source Blob SHA: `b691340f3b801d3ba3dae665f3e3b6ceae1de4b4`
   - Test: `tests/company-detail-route.test.mjs` (Blob SHA `436b8a4f075a6675be63b79a21c3a218e75f9b20`; inspected, not executed)
   - Classification: domain-bounded helper; retain existing Product ownership/authority
8. `lib/composite-observed-history-r1.mjs` — 검증된 composite score만 append-only local history에 반영하는 순수 계약
   - Source Blob SHA: `add52c6e5f9e8f3b75aa9840f80d0c1d933d2a0b`
   - Test: `tests/composite-observed-archive-r1.test.mjs` (Blob SHA `c4fa1187afd296522d17c186095efe408e2728e0`; inspected, not executed)
   - Classification: domain-bounded helper; retain existing Product ownership/authority

## Reuse conclusions

- Immediate general-purpose candidates: bounded animation progress normalization; chart extrema/index/label geometry. These have narrow, deterministic inputs/outputs and no I/O or mutation.
- Domain-bound reusable patterns: observation bucketing, conflict-safe stored observation admission, bounded observed-point sampling, period chart projection, verified company identity routing, and append-only verified composite snapshots.
- These CNN/company/composite assets are not unrestricted shared skills. Their data provenance, New York observation-day, SEC identity, verified-score, licensed-source, and local storage constraints remain owned by Product callers.
- The composite helper imports the Product paid-breadth validation contract; it is not independently portable without that dependency.
- Existing tests provide static corroboration only. No claim of passing test execution is made.

## Reproducibility

| Check | Result |
|---|---:|
| New MJS paths | 8 |
| Exact-path duplicates against prior canonical inventory | 0 |
| Source double-fetch Blob SHA matches | 8/8 |
| Pinned Product tree SHA matches | 8/8 |
| Supporting test files inspected | 8 |
| Tests executed | 0 |

## Cumulative canonical coverage after Batch259

- Unique reviewed paths: **1,039** (Controller **292**, Product **747**).
- MJS reviewed: **1,023**; non-MJS: **16**.
- Duplicate register remains **83 paths / 98 additional occurrences**.
- MJS denominator remains **3,485** (Controller 1,309 + Product 2,176).
- Comparable MJS coverage: **1,023 / 3,485 = 29.34%**; remaining **2,462 MJS**.
- These are reviewed source paths, not approved shared skills or deployment-completion counts.

Static-only. No tests, PC access, network/provider requests, DB/D1/API operations, local writes, production edits, publication, installation, workflow, schedule or configuration changes.
