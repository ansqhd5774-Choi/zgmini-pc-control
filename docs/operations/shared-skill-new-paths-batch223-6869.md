# #6869 Shared skill survey — Batch223

## Scope and fixed evidence

- Control repository: `ansqhd5774-Choi/zgmini-pc-control`.
- Control branch: `codex/shared-skill-library-20261212`.
- Previous branch HEAD / Batch222 commit: `898d98443ca9fd40746cf240bcb7713615b5d727`.
- Previous Batch222 ledger blob: `b7df157d6368815cddd2f4bcd0213b458c44be55`.
- Product source repository: `ansqhd5774-Choi/zgmini`.
- Fixed Product source commit: `584c3aec41edb91ca0b3a51c467fcddc9efa9022`.
- Previous cumulative count: 1,015 / 3,485 (29.13%), Controller 292 / Product 723.
- Eight complete Product test-contract files were inspected. Each file was fetched twice from the pinned Product commit; repeated Blob SHA values matched 8/8.
- Static source/test-contract review only. No tests/scripts were executed; no provider/API/database calls, PC access, production changes, publication, installation, workflow or schedule/configuration changes.
- Denominator remains the inherited 3,485 historical survey units, not a live repository file count.

## Index and duplicate reconciliation

- Re-fetched Batch222 ledger blob `b7df157d6368815cddd2f4bcd0213b458c44be55`; control branch HEAD before Batch223: `898d98443ca9fd40746cf240bcb7713615b5d727`.
- Re-fetched B75 Product baseline and B76–B164 consolidated index. Product baseline contains 124 paths. Consolidated index blob `88bf0d514330f701bf518785629468a825225d48`; checkpoint blob `2f3302d0303237eea28570b38c8d8693787b2f4a`.
- Retrieved all 225 #6869 issue comments. Selected exact-path comparison against returned comment bodies: 0.
- Product source tree at pinned commit: 3,057 entries, recursive listing `truncated=false`.
- All eight selected paths exist in the pinned Product tree and are absent from the B75 Product baseline, B76–B164 consolidated index and all 225 returned issue-comment bodies. Exact-path duplicates: 0.
- Two-fetch source SHA verification: 8/8 matched; partial or failed selected reads: 0.

## Full-source review register

| # | Product path | Blob SHA | Bytes | Static behavior / reusable contract | Boundary / reuse note |
|---|---|---|---:|---|---|
| 1 | `tests/iran-news-source-rights-r2.test.mjs` | `7839fcf899c4d0e8937de118d97c7084d1294b5f` | 6,393 | Reviews source rights per provider, attribution and display eligibility; rejects fake domains, aliases without valid reviews and explicit private flags. Requires special reuse evidence/notices for UN material and independent Korean facts for BBC source use; keeps already-published legacy GOV.UK material readable while blocking newly flagged private material. | Source inclusion, source attribution, display eligibility and lawful reuse are separate gates. Do not infer rights from an allowlisted host or collector flag; retain per-source review evidence and notices. |
| 2 | `tests/iran-operational-r2.test.mjs` | `4d710e2f1a50a192d45fbee1f924d6ae13a4e2eb` | 3,998 | Verifies the R2 operational public route and view consume the raw score rather than R1 display amplification; invalid R2 fails closed, stale R2 is delayed rather than silently replaced by R1. Publisher writes a separate key and reconciles timeout with exact readback. Duplicate headlines are held while materially different venues remain distinct; discovery failure preserves prior value and timestamp. | Versioned public score contracts must not silently downgrade or apply display transformations. Unknown write outcomes require exact readback, not blind retries. Preserve last-known values with explicit stale/delayed status. |
| 3 | `tests/iran-progress-ais.test.mjs` | `47ac4bbb0d3f4524ddfe2e199d58613cfd8c39be` | 4,602 | Tests seven-day observed transit evidence, restriction tiers and source/quality requirements. One vessel per day yields continuity but not recovered volume; observed zero differs from missing days. Partial/reconstructed/duplicate or unverified data cannot produce a score. Verified removal and normal operation are both required for full recovery; unresolved upstream rights block commercial scoring. Retired AIS parser is absent and active collectors retain official sources. | Continuity is not volume. Distinguish zero from missing observations, require official corroboration and terms approval, and prevent retired data paths from being reactivated. |
| 4 | `tests/iran-progress-candidate-batch.test.mjs` | `b4664d5db34072c721483349fbd374a7cdf25cad` | 6,319 | Persists AI article interpretation as candidate-only decisions; processes a 50-item backlog in bounded 20+20+10 batches; a failed model request preserves pending work and healthy articles continue. Resumes unfinished decisions without repeat model calls, does not consume queue when model unavailable, and uses durable cursors across SQLite reopen. | AI interpretation cannot verify an event. Candidate state, editorial/official verification and publication are distinct; failed candidates must not starve healthy work or be discarded, and retries resume from durable decision state. |
| 5 | `tests/iran-progress-facts-r15.test.mjs` | `3d0b24adeada104f890f293fc8df2c31e14040f8` | 3,575 | Public official-facts view requires linked historical evidence and immutable source/excerpt hashes. It keeps current score pending, uses observation date for the 14-day window instead of repeated publication time, excludes excerpts from public display, returns stored-read failure as 503 and rejects forged AI summaries, future verification and duplicate observations. | Historical fact evidence must not promote a current-state score or imply a verified agreement. Preserve observation clocks and hash bindings; never return a successful empty timeline on storage failure. |
| 6 | `tests/iran-progress-public.test.mjs` | `b65d5adf4d3eace9e31889862078e02e5cc9f7d0` | 3,956 | Validates stored-only public reads, raw weighted score integrity and freshness. Repeated publication cannot reset observation expiry; a 24-hour grace is explicitly STALE. Pending state cannot serialize as READY and immediately hides an older READY score. Publication timeout is reconciled by readback once; failed readback is outcome-unknown and not retried blindly. | Observation time and publication time are different. A new pending event must suppress old READY score immediately; unknown write outcome is not permission to replay. |
| 7 | `tests/iran-progress-qatar-input-r14.test.mjs` | `fb3ccbc32dfcc12d379b17a9616ed6db4905c316` | 1,735 | Keeps a Qatar mediator historical contact at its original observation date and blocks current readiness. Mutating source URL, excerpt or agreement assertion invalidates the trusted assertion. It does not infer mutual agreement from the existence of talks. | Mediator-reported talks, mutual agreement and implementation are separate facts. Historical evidence may support a dated observation but cannot be promoted into current verified status without new evidence. |
| 8 | `tests/iran-progress-r13.test.mjs` | `28559739adf3bc9148b53d0a9e7e21f965d7553a` | 8,926 | Exercises raw weighted scoring, absolute intensity caps, complete observation for zero, non-overlapping 7/21-day windows, revision/retraction handling, source-failure and unknown-date gates, relationship reopening, ceasefire effective-date boundaries, maritime constraints and stale/missing AIS handling. Collection success and AI quotation validation do not confer verification/scoring authority; SQLite revisions are immutable and leases prevent overlapping work. | A score of zero requires full evidence and is not equivalent to peace. Collection, model interpretation and event verification stay separate. Recalculation cannot refresh old evidence; corrections are appended as revisions, not rewrites. |

## Cross-file conclusions and reuse boundaries

1. **News reuse must be reviewed per source and use case.** Attribution, adaptation notices, source-specific terms, display eligibility and independent corroboration must be recorded separately; a fetchable URL is not proof of reuse permission.
2. **Versioned operational scores must remain semantically stable.** Do not mix raw and amplified scores or silently switch a stale R2 payload to R1. Keep separate publication keys and reconcile uncertain writes by readback.
3. **Transit continuity is a multi-gate evidence metric.** Daily observation continuity does not establish recovered volume or normal operations. Official restriction evidence, quality, source rights and date coverage all gate scoring.
4. **AI article analysis creates candidates, not facts.** Use bounded batches, durable cursors and resumable decisions; human/official verification remains an independent gate and one failed article must not starve the rest.
5. **Historical official facts cannot assert current-state progress.** Bind observation dates, source body/excerpt hashes and verification timestamps; public summaries must not expose raw excerpts or accept AI-generated claims as verified.
6. **Public freshness is based on observation, not repeated publication.** Preserve stale/pending states, suppress old READY values on new pending events and never retry unknown publication outcomes without readback.
7. **Mediator statements need semantic limits.** Talks continuing, agreement reached and agreement implemented are distinct states; preserve the source's exact assertion and historical observation date.
8. **Scoring and operational safety need immutable revisions and explicit coverage.** Do not equate missing with zero, collection with verification or calculation time with fresh evidence. Use exact event revisions and exclusive leases for durable state changes.

These are reusable contracts observed in test sources, not claims that any current conflict situation, vessel traffic, upstream source rights, AI model, PC state or public operational score was newly verified. No tests, collectors or provider requests were executed in this batch.

## Accounting and resume

- Previous cumulative count: **1,015 / 3,485 = 29.13%**, Controller 292 / Product 723.
- New full-source reviews: **8 Product paths**; repeated Blob SHA matches 8/8. Partial reads 0; unresolved paths 0.
- Exact-path matches against #6869's 225 returned comments: **0**.
- B75 Product baseline and B76–B164 consolidated index exact-path matches: **0**.
- New cumulative completed count: **1,023 / 3,485 = 29.36%**.
- New totals: Controller **292** / Product **731**; remaining **2,462**.
- Denominator remains the inherited historical survey population, not a live repository file count.
- Batch223 is static evidence only. No tests/scripts, DB/provider/API, PC, production source, publication, installation, workflow or schedule/configuration changes.
- Next: **Batch224**. Preserve B75–223 source/ledger pins and exclude every previously indexed or mentioned path.
