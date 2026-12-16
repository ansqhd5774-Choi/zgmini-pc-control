# #6869 Batch575 — TS/TSX/SQL role triage
Fixed Product tree ddf902ad35713fd876843f0aacd2e61fb542e91d, non-truncated. Path-based classification of 341 assets, not semantic certification.

| Role | TS | TSX | SQL | Total |
|---|---:|---:|---:|---:|
| App page/domain | 10 | 133 | 0 | 143 |
| API route | 57 | 0 | 0 | 57 |
| Type declaration | 3 | 0 | 0 | 3 |
| Build/config/other | 7 | 0 | 0 | 7 |
| UI component/helper | 4 | 88 | 0 | 92 |
| DB contract | 2 | 0 | 0 | 2 |
| SQL migration | 0 | 0 | 9 | 9 |
| Example | 2 | 0 | 0 | 2 |
| Shared helper candidate (hooks/lib) | 8 | 0 | 0 | 8 |
| Worker runtime/domain | 18 | 0 | 0 | 18 |
| Total | 111 | 221 | 9 | 341 |

Eight new source bodies fetched and fixed SHA matched; selected exports/imports reviewed. No duplicate with four historical TS/TSX records.

| Path | SHA | Preliminary classification |
|---|---|---|
| hooks/use-chart-calendar-day.ts | 37013865beb2acc954d887bebf87a1ca9e610968 | UI hook over existing chart-time-window module; frontend only |
| hooks/use-dashboard-chart-startup.ts | 4e1567db0b8cd28034ed5f1cf6727af06f34bfbc | UI paint/startup scheduling adapter |
| hooks/use-dashboard-mobile-axis.ts | d90e57d45de86d5979f4a931af0aee2537aa895d | dashboard-specific mobile-axis hook |
| hooks/use-mobile.ts | 2b0fe1dfef3b17850bbac040665f514a8ffd0f15 | reusable UI breakpoint hook candidate |
| lib/economic-detail-catalog.ts | 6e465a5aedf98eabe2e3c173c1ae686c85e87d7e | domain catalog and lookup functions |
| lib/investor-search-content.ts | 8cb206a01d5c94fef8bf6eb59daf3584bd2a0fce | domain presentation copy, not executable operational skill |
| lib/theme-configured-series.ts | 4d576338a571ccb47151dbd419678c3ef8fdf694 | domain chart series transformation; preserve confirmed/provisional semantics |
| lib/utils.ts | b500fb167fdaa78785feb0ff03b51f8a182a44ae | generic UI class composition using clsx/tailwind-merge |

Decision proposal: preserve UI/DB/domain assets as searchable reference metadata, not independent Controller operations. Prioritize worker contracts, build helpers and shared functions for deeper inspection; no arbitrary SQL migration or API execution. Path triage is 341/341; expanded body evidence 3585/3914 (91.59%), remaining 329 (TS 100, TSX 220, SQL 9). MJS/shell remain complete. No tests or operating changes. Next review worker and build/config files, then reconcile six issue workstreams. Overall project not complete.
