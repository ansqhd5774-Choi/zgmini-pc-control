# Batch344 — Product MJS 정적 조사

- #6869 / codex/shared-skill-library-20261212
- Fixed Product commit/tree: 584c3aec41edb91ca0b3a51c467fcddc9efa9022; recursive tree not truncated.
- Eight new paths; exact-path duplicate 0; two source reads matched 8/8; pinned tree SHA recorded. Selective static review of large suites, including fixture setup and test names.

| Path under tests | Blob SHA | Static classification |
|---|---|---|
| api-connection-health.test.mjs | 73ef5c4162149f057b8589f4d04ad56440e14eab | Evidence-based provider health fixtures: actual host/path receipts, freshness, mixed failures, quota unknown, separate denominators, redaction and retired provider exclusion. |
| api-site-five-public-readback-r60.test.mjs | bb3402e645c374f99bc663828b0d8bb811f09744 | Fixed five-key two-pass D1/public comparison fixtures; serialized envelope digest, timestamp window, exact SQL/key/URL scope, streaming byte bounds and structural/runtime distinction. |
| asset-r10-projection.test.mjs | 8e82e42a43b1dfbcb5b6917500c16f2fdd289aa2 | Research versus release separation, production eligibility fixture and payload-specific checkpoint; temporary filesystem harness. |
| asset-r10-raw-ui-r1.test.mjs | d10d98503f81f01a6310f2b5c24e6f74c696c1b5 | Raw UI merge without score mutation, exact vintage/factor matching, valid two-point trend and missing-history labeling. |
| asset-r10-refresh-gate-r1.test.mjs | 6a499104e18d12d4321daca7df48c5df585cd26a | Preservation of prior release on failed or absent refresh; asset-specific guard rather than global interference. |
| asset-r10-sidecar-auto-publication-r1.test.mjs | d9dfb9fa84cf6489e0286b9595ba467a5a009544 | In-memory two-sidecar publication fixtures: score/source lineage, idempotence, newer remote preservation, stop on unknown effect and no score write. |
| asset-r10-sp500-hardening-r49.test.mjs | 951f7ef5a9594b5ffaf1a62298533a3ef005eabc | Real entrypoint fixture with default-off authorization, existing storage checks, mock fetch timeout, success cache and failure backoff. |
| asset-r10-sp500-refresh-r1.test.mjs | 62fc5e6511a13e244e94515e8573ead01e2aa2ff | Refresh cache/backoff, history merge and regression rejection, identical-row timestamp preservation, correction and auxiliary checkpoint fixtures. |

## Reuse and authority boundaries
- Candidates: evidence-based health classification, bounded independent readback comparison, release/checkpoint separation, exact-vintage UI joins, scoped preservation, idempotent sidecar publication fixtures, refresh cache/backoff and correction-aware history merge.
- API health fixtures distinguish host connectivity, exact endpoint evidence, stale cadence, quota and unknown states; fixed 14/32 counts are contract-version-specific, not today's measured health. Temporary logs and redaction assertions are fixture evidence only.
- W05 fixture compares structural equality over bounded observation windows and explicitly denies runtime/authorization/deployment proof. Raw D1 envelope hash differs from API payload hash. Exact allowlist and stream limit tests are reusable patterns; no live query or HTTP invoked.
- Asset projection and UI tests keep research reports separate from release, preserve scores and label actual two observations rather than fabricated history. Fixture rights flags do not establish actual rights. Static source regex checks are supplementary, not semantic or browser proof.
- Refresh guard is asset-specific; do not elevate it into a global gate. Sidecar fake remote tests verify intended two-key behavior and stop after unknown effect, but mock writes are not actual CAS/concurrency or remote readback proof. Metadata-only changes require full lineage policy, not generic suppression.
- S&P500 tests use temporary SQLite, fixture environment and injected/global mock fetch; some temp roots lack explicit cleanup and time-based assertions may be sensitive to load. Global fetch/environment restoration and isolated execution are necessary. Current-vintage history revisions are not point-in-time evidence. No actual provider calls or test execution.
- Selective static review; tests executed 0. No PC/provider/D1/CI/subprocess execution, credential access, operational changes or global skill promotion.

## Inventory
- Product 1427; Controller 292; total 1719; MJS 1703/3485 (48.87%); remaining 1782; non-MJS 16.
- Duplicate register unchanged: 83 paths / 98 additional occurrences.
- Next: Batch345, next eight unregistered Product MJS.
