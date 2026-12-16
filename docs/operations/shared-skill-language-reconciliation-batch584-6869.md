# #6869 Batch584 — internal API contracts

Fixed Product commit 584c3aec41edb91ca0b3a51c467fcddc9efa9022, tree ddf902ad35713fd876843f0aacd2e61fb542e91d. B581–583 cumulative 21 distinct API paths reconciled; eight new bodies retrieved and fixed SHA matches 8/8. Selected excerpts reviewed, especially repair-route header and validation helpers rather than full semantic review.

| Path | Fixed SHA | Static classification |
|---|---|---|
| app/api/internal/census-runtime-probe/route.ts | 978cdd1a3c632c16ddca39025a6e3fbc55544d55 | temporary owner-only diagnostic adapter, bounded provider request declared; callee effects require evidence |
| app/api/internal/community/moderation/route.ts | d402f47972dd08c87909d6d866aaf681c8a083bb | shared community handler GET/POST; restricted mutation-capable domain boundary |
| app/api/internal/diagnostic-v1-canary/route.ts | 6618b21e51f545e3025411d9a6058f03417e0b56 | temporary runtime diagnostic adapter, existing allowlist and injected fetch |
| app/api/internal/employment-r6-auth-probe/route.ts | 2df7e457bb6c018f1682e0d0ffa90f92d0f61fd5 | request inspection adapter, non-cacheable response; HTTP 200 is not proof of authentication success |
| app/api/internal/fmp-runtime-probe/route.ts | ecdd4cfe03fae64d04e4ff8955cbb0546973fce4 | owner admission, explicit missing-secret/provider failure mapping, 8000ms timeout input |
| app/api/internal/growth-r2-forward-runtime-probe/route.ts | 3da2b98c6900e0652ae8335908ce4557c55a0d45 | temporary diagnostic handler delegation, GET/POST alias |
| app/api/internal/inflation-pce-vintage-repair/route.ts | 893243020b3df7c9f42ee3364f325ec6773a8641 | temporary restricted repair workflow, fixed series/date scope and owner admission; full effects not established by excerpt |
| app/api/internal/kfg-rev7-canary/route.ts | 3107e4f635de8177b4767de5d46e7f5402f1ec1a | temporary bounded owner canary adapter; existing callee contract |

Reuse candidates: injected authentication/fetch dependencies for isolated tests, explicit fail-closed owner checks, no-store diagnostic response, bounded provider-request contract, calendar round-trip validation. Temporary probes and repair routes are lifecycle/retirement review candidates, not general execution skills; verify active consumers and historical evidence before any retirement. Preserve community moderation authority, distinguish HTTP transport success from diagnostic verdict, and verify callee timeout enforcement and response redaction before reuse. No confirmed runtime incidents, no endpoint invocation, no secret retrieval, no operational changes, tests executed 0.

API TS evidence 29/57; remaining 28. Expanded fixed-scope evidence 3657/3914 (93.43%), remaining 257 (TS 28, TSX 220, SQL 9). MJS/shell 3561/3561 unchanged. Next B585: reconcile B581–584 paths and inspect next eight API contracts; six design workstreams remain separately assessed. Overall project completion not certified.
