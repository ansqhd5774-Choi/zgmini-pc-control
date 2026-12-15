# Batch433 — Product MJS 정적 조사

- #6869 / codex/shared-skill-library-20261212
- Fixed Product commit: 584c3aec41edb91ca0b3a51c467fcddc9efa9022; recursive tree not truncated.
- Eight new paths; duplicate 0; two Contents reads matched text and Blob SHA 8/8 in preceding investigation; fixed tree SHA matched 8/8. Five shorter sources reviewed in full; three longer sources reviewed through selected declarations and validation expressions only.

| Path | Blob SHA | Static classification |
|---|---|---|
| worker/korea-rev7-public-projection.mjs | c43c00573dfd6de9e9f79f351a68dad351f4c0d6 | Historical projection with methodology and backfill readiness gate, latest score parity, 40-row insert-or-ignore batches and persisted count; not full row readback or atomic cross-batch verification. |
| worker/korea-rev7-refresh.mjs | e7f7c37c28e013ec4ee6cd5fd8d1bd860f9d79b2 | Selected refresh entry point, maximum date admission, requested-date/snapshot readiness and latest score checks, bounded error reporting. |
| worker/market-operational-refresh.mjs | 15bd3942c81bd3975ed0802661b2a23416fe1468 | Selected collection routing, network-forbidden stored calculation adapter, score contract admission, grouped readiness and failure classification; not proof of all-path isolation. |
| worker/market-projection-queue.mjs | 770f031fc131bdc686ff17151541159e05aa2f3e | Allowlisted message fields/IDs, source version and timestamp shape checks, injected build/write, ack after write resolution and retry on failure; deduplication and retry limits not proven. |
| worker/market-public-projection-store.mjs | 52cc6cdc91107e646c7ae63bcaab6b7c0047a228 | Allowlisted storage keys, bound SQL, stored-only GET with future/stale rejection; unconditional upsert lacks explicit version ordering and readback in this module. |
| worker/market-retired-breadth-domain.mjs | c09edab3b393e6adfddd66371362c5e75d216e6b | Explicit retirement tombstone with unavailable/null score and empty history; no alternate provider, synthetic score or retired-source restoration. |
| worker/market-score-cache.mjs | b71fc860a6cfcaacba4127a81c94b4613dc213dd | Selected response-store import and cache wrapper, remember and collection helper declarations; cache correctness and isolation not certified. |
| worker/market-score-computation-cache.mjs | 03f7bf8c3d3698a790bc398709eac2019046d1b9 | Request-local memoization by function and argument equality, nonempty arrays by identity; requires immutable input and does not detect in-place mutations. |

## Reuse and authority boundaries
- Candidates: stored calculation isolation, projection parity, bounded persistence, queue admission, stored-only freshness, explicit retirement and request-local memoization.
- MarketParquet retirement remains binding. No alternate provider, synthetic score or retired data restoration. Existing methodologies, provider rights, queue policies, schedules, storage/publication authority and production eligibility remain unchanged.
- Unconditional projection upsert does not demonstrate version ordering; queue retries and ack do not establish exactly-once processing; identity memoization requires immutable inputs. These are research observations, not runtime findings or approval to change existing contracts.
- No tests executed, provider calls, browser execution, local writes, database writes, scheduled task changes or publication. Unread implementation and dependencies not certified.

## Inventory
- Product 2139; Controller 292; total 2431; MJS 2415/3485 (69.30%); remaining 1070; non-MJS 16.
- Duplicate register unchanged: 83 paths / 98 additional occurrences.
- Next: Batch434, next eight unregistered Product MJS.
