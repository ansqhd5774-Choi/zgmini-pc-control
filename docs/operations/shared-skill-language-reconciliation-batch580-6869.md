# #6869 Batch580 — application shared helpers

Fixed Product commit 584c3aec41edb91ca0b3a51c467fcddc9efa9022, tree ddf902ad35713fd876843f0aacd2e61fb542e91d. Eight new source bodies retrieved; fixed SHA matches 8/8; selected declarations/imports reviewed. No overlap with prior batches.

| Path | Fixed SHA | Static classification |
|---|---|---|
| app/chatgpt-auth.ts | a0ae2ed9a9771b5fc36a06af554a05c18b2a13b3 | authentication adapter, relative return-path validation; trust boundary requires independent review, not generic authorization |
| app/companies/company-data.ts | 98e095ab60cc39f421805a3bbbb8ffa8b2db57ae | domain public directory read/merge adapter |
| app/companies/company-model.ts | 6e8a6823784e170a61dd1b69afd9dc8bd53d072f | domain score validation, ranking and presentation tone |
| app/korea-funds-store.ts | 312caf3cd4b88227333d6a814530f9df378b1187 | shared subscriber refresh lifecycle; stored-update acceptance and teardown |
| app/market-breadth-trend.ts | dd36d39bec04b48a84238b0bf020cb3095979ce0 | five-session breadth mean; preserve trading-session semantics |
| app/market-card-shared.ts | a240be4612e4bcbf15afe1200fb0c24927a97fa9 | typed period configuration and lookup; domain defaults |
| app/market-chart-animation-context.ts | 6dc24b4feb705b5e72398feab9684b3482eab8aa | UI context declaration |
| components/market-explorer-catalog.ts | ae543ef48f703577b47957ee2a7a1e2c89684796 | product catalog metadata, not executable operation |

Reuse candidates: subscriber lifecycle, typed lookup, pure score/rank validation and session-aware rolling aggregates. Preserve authenticated header provenance and return-path constraints; no generic identity trust or permission grant. Review common live-refresh module rather than duplicate its callers. No tests or operational changes.

Component TS helpers 4/4. App page/domain TS 7/10; remaining three. Expanded fixed-scope source evidence 3625/3914 (92.62%), remaining 289 (TS 60, TSX 220, SQL 9). MJS/shell 3561/3561 unchanged. Next B581: three remaining app non-API TS, plus selected API contracts; separately reconcile six issue design criteria. Overall project completion not certified.
