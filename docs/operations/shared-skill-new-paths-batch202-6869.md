# #6869 Shared skill survey — Batch202

## Scope and fixed evidence

- Control repository: ansqhd5774-Choi/zgmini-pc-control.
- Control branch: `codex/shared-skill-library-20261212`.
- Product source repository: ansqhd5774-Choi/zgmini.
- Fixed Product source commit: `584c3aec41edb91ca0b3a51c467fcddc9efa9022`.
- Previous completed batch: Batch201. Ledger blob `3b1637dc3776488a3b34be57d0f3650a33c51aa2`; cumulative 847/3,485 (24.30%), Controller 292 / Product 555.
- Static source/test review only. No tests or scripts were executed, no DB/provider/API calls were made, and no PC files, production source, publication, installation or schedule/configuration were changed. Assertions below are code contracts, not test-run evidence.

## Index/checkpoint and prior-path reconciliation

- Re-fetched B75 Product baseline index blob `48222b8b519b559721101a99e4bd7ea01f05a78c`, B76–164 consolidated index blob `88bf0d514330f701bf518785629468a825225d48`, and checkpoint blob `2f3302d0303237eea28570b38c8d8693787b2f4a`.
- Checkpoint remains COMPLETE with 85 completed records; `indexBlobSha` matches the B76–164 consolidated index.
- Canonical index/checkpoint implementation remains PR #7129 (closed/merged=true), stacked onto `codex/shared-skill-library-20261212`; #7109 remains a closed duplicate draft (merged=false).
- B165–201 delta ledgers were fetched and scanned in bounded groups. All eight final paths have zero exact-path matches in these ledgers.
- B75 baseline and B76–164 consolidated index were also checked; exact-path matches: 0.
- An initially considered `tests/earnings-e1-r5-stored-factor-mini-history-1349.test.mjs` was excluded because it already exists in the consolidated index. It receives no new credit.
- No previously credited source/test path is counted again.

## Full-source review register

All eight files were fetched from Product commit `584c3aec41edb91ca0b3a51c467fcddc9efa9022`; each returned Blob SHA was used for a second full-body readback.

| # | Path | Blob SHA | Verified behavior / reusable contract | Static boundary / improvement candidate |
|---|---|---|---|---|
| 1 | tests/theme-nine-r37-public-reader.test.mjs | f57d36e06674b0bba7448b2571e08abba911f469 | R37 reader upgrades existing themes without adding an eleventh theme; newer R54 anchor rechecks biotech sidecar while preserving R32 methodology; already-public AI is upgraded at its existing index; provisional overlay preserves ten public theme scores; missing/unauthorized/malformed feed leaves old feed untouched; anonymous-derived-work publisher acceptance is a separately disclosed path; independently verified newer R32 date can advance without rewriting legacy anchor; forged future dates, broken histories, missing approval and expired unrelated L7 do not block independently fresh R37 confirmations. | New/public feed acceptance requires a distinct disclosed publisher authority. Preserve fixed theme cardinality/index and prior valid publication on invalid candidate. Do not allow a newer legacy writer to downgrade methodology or relabel confirmed source dates. |
| 2 | tests/market-batch-provenance-r1.test.mjs | 48399766928a6d9fff853b848450aff3383870c7 | Returns exact batch identity and irreversible storage digest; compares decoded body independent of JSON property order; same body at a different stored time is not the selected input; same timestamp with different saved body is also not selected; duplicate saved identities, foreign prefix, failed decoding, unsupported key and missing evidence fail closed; function does not call DB/providers/storage because all evidence is caller supplied. | Provenance is a binding between exact selected key, stored time and immutable body digest. A matching JSON payload is insufficient when identity/time differ. Keep this helper pure and do not turn caller-supplied evidence into an independent storage read. |
| 3 | tests/p0-consumer-compatibility.test.mjs | b90b532ef892c11a9bdfb2771702cafad6c13163 | Feature OFF preserves original Map identity and complete public JSON byte equality even when secondary FRED input is supplied; OFF does not apply secondary source; ON uses only eligible fixture; real raw UNRATE zero stays valid; serialized/derived/recent preview cannot replace raw history; cross-series raw result rejected; duplicate conflicts rejected while same-value duplicates dedupe; collector mock handoff retains full validated raw history without changing OFF batch. | Feature flag OFF is a strict compatibility boundary, not a soft preference. Enabling secondary data requires series-specific provenance and raw history; derived previews cannot stand in for raw observations. |
| 4 | tests/p0-fallback-policy.test.mjs | 04eb08496fb2ab489287f12d9ed1e4b593ff2171 | Successful primary BLS data, including zero, is preserved without inspecting secondary; semantic/unit failure in primary blocks fallback even if secondary is valid; only a missing batch member may switch and the other three BLS results remain; PPI secondary eligibility requires equivalent source, exact five-month observations and matching metadata; stale/future secondary is rejected rather than automatically selecting a newer provider; CPI exact YoY baseline and payroll prior month are mandatory; fallback failure cannot produce a live selected result; whitelist excludes secret/raw response fields and input objects remain untouched. | Fallback is a narrow recovery for a missing member, not a generic response to invalid primary values. Keep exact series-specific allowlist, comparable observation windows, provenance and secret filtering; no silent provider substitution. |
| 5 | tests/consumption-r5-public-minis-1347.test.mjs | cd346265ded0b2bf0f4e699656c9066073df57c9 | R5 projects only actual 13 score-factor minis through stored reader; public composite/W06 guard preserve existing score/history while displaying 13 minis; factor-specific monthly partial remains null and is not connected across gaps; scored zero remains distinct from missing; ambiguous/future months, wrong versions and mismatched latest scores suppress mini history; release is validated saved-input availability, never forecast or GET date; pure projection makes no external provider request and does not mutate stored calculated rows. | UI minis are a projection of verified stored factor values, not a new score or collector. Keep monthly partial gaps, exact version and source availability; no GET-time inference or mutation. |
| 6 | tests/earnings-risk-only-panel-r1.test.mjs | 5cf4f5eadc0bc52d0a72871ac5134d252e01da5f | Eight-risk candidate renders an independent diagnostic score/chart and exactly four risk factors; it does not fabricate one-year points, deltas or source scores; BLS retrieval day is canonical source day, not publication/observation day; stale/partial BLS does not mask other independent ready rows on desktop/mobile; R5-11 BLS/BEA/SEC gaps do not create false latest marker; D1 publication time remains distinct from BLS retrieval. | Candidate panel remains diagnostic/independent from approved score publication. Do not generate source scores or historic points from missing rows. Retrieval, observation and D1 publication timestamps must remain distinct. |
| 7 | tests/market-score-earnings-e1-r1-public-integration.test.mjs | 41c2672b45b09a875ddaae0163d6a759bd663907 | E1-R2 PARTIAL parser failure preserves upstream methodology through public response; E1-R1 public earnings explicitly overrides diagnostic earnings in CM-R1; PARTIAL/null never falls back to diagnostic earnings; public market-score API consumes `external.publicDomainScores.earnings` and applies CM-R1 weight. | Approved public-domain earnings is the source of truth; diagnostic earnings is not a hidden fallback. Preserve PARTIAL/null through API and fixed composite allocation rather than replacing it with a convenient diagnostic value. |
| 8 | tests/market-score-domain-adapter-r1.test.mjs | 8f75b7d98f4be335fa790f02ab7a759f9283638d | CM-R1 adapter preserves fixed 12-domain order and prohibits proxy substitution; unresolved domains accept only explicit approved public-domain inputs; Employment R54 explicit score, indicators and native trend are retained; Employment R54 PARTIAL never falls back to legacy current score. | Adapter is an explicit contract boundary. Keep canonical domain order and approved input allowlist; missing/PARTIAL domains remain unresolved and cannot be silently supplied by legacy proxies. |

## Cross-file conclusions and reuse boundaries

1. **Batch identity and content digest must agree.** Exact input selection requires key, stored timestamp and immutable body hash; semantically identical JSON at another time is not the same stored batch.
2. **Feature flags and fallback have asymmetric rules.** OFF preserves byte-for-byte legacy behavior. Secondary sources are eligible only for explicitly missing members, never to mask a primary semantic/unit error or select a fresher arbitrary provider.
3. **Stored projections must not become collectors or calculators.** Consumption R5 minis and earnings-risk-only views consume already stored evidence and cannot infer source availability from GET time or synthesize historical observations.
4. **Composite domain adapters preserve explicit source hierarchy.** E1 public earnings can override diagnostic earnings, but PARTIAL/null cannot fall back to diagnostic values; CM-R1 order and weights remain fixed.
5. **Theme publication requires separate authority.** R37 upgrades existing indexes and retains old valid output under invalid candidates; a separately disclosed publisher acceptance is not implied by reader validity.
6. No runtime issue was reproduced and no tests or scripts were executed. All findings are static source/test-contract observations only.

## Accounting and resume

- Previous cumulative completed count reused: **847 / 3,485 = 24.30%**, Controller 292 / Product 555.
- New full-source reviews: **8** Product paths; exact-path matches in B75 Product baseline, B76–164 consolidated index and B165–201 delta ledgers: 0; partial reviews: 0; unreviewed: 0.
- New cumulative completed count: **855 / 3,485 = 24.53%**.
- New totals: Controller **292** / Product **563**; remaining **2,630**.
- Denominator remains the inherited historical survey population, not a fresh current repository file count.
- Batch202 is static evidence only. No tests/source scripts/DB/provider/API/publication/operating changes.
- Next: **Batch203**. Preserve B75–202 source and ledger pins; exclude all prior-mentioned paths; reuse the existing checkpoint/index and select only new Product source candidates.
