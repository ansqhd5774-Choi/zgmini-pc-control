# #6876 Archive successor approval architecture — evidence-based draft

## Verified precedent (do not reuse its authorization)

The repository has one concrete W06 precedent:
- Approval PR #4289 merged at `1c0e8b2e3b032548548b42df535dc060a40ff64c`, adding exactly `approvals/sidecar-b/w06-cnn-v2-to-v3-20261128.json`.
- Manifest SHA256 in the exact post-merge owner comment: `1a3225c73c6cb474d215a570661ea132c6a05083fd64ae69548403c1672e09e9`.
- Owner consent comment #7227805440 is posted by account ID 327938088 after merge and binds before/after hashes, one-file=true and no provider/DB/D1/Task effect.
- Separate source/runner PR #4293 is pinned independently by `public-v3-independent-owner-b-once.mjs` as `REVIEWED_SOURCE_PR=4293`. That runner checks PR merge ancestry, exact source closure, exact installed Windows ancestry, independent Windows identity, live CAS, natural idle, existing shared lock, backup/atomic replace/readback/rollback.
- #4270 records actual use of that exact approval and runner for W06 V2→V3. It also records a later natural scheduled execution and SQLite/D1/API read-only match.

Sources: [PR #4289](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/4289), [owner consent](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/4289#issuecomment-7227805440), [runner PR #4293](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/4293), [completed W06 record #4270](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/4270#issuecomment-7228413877).

**This is not an Archive retirement approval.** PR #4289 authorizes only its precise V2 SHA `eb3c...` to V3 SHA `894411...` source-pin swap. Its manifest, approval comment, requestId, candidate and runner constants are spent and immutable. Do not replay or broaden them for #6876.

## Required architecture for #6876 (separate approval and execution)

1. **Candidate-source PR** — reviewed source change and tests only. Pin its immutable merged commit and the complete transitive source closure. Candidate path and byte SHA are frozen here. It must not contain an operational effect approval.
2. **Effect-approval PR** — separate exact manifest only, authored/approved through the existing independently reviewed owner-consent pattern. Its immutable merge SHA, exact manifest blob/SHA and post-merge owner comment are all pinned by the later runner. Do not put its own merge SHA into its own manifest (circular dependency); runner pins it after merge.
3. **Dedicated Windows runner** — a new fixed, non-generic owner runner must pin BOTH PRs separately (candidate source PR and effect-approval PR). It must verify each is owner-authored/merged on the same repository/main, approval ancestry and candidate ancestry, exact manifest bytes and exact post-merge owner consent. It must not change W06 constants or existing V1/V2/V3 paths.
4. **Current PC preflight** — same installed Windows independent-owner origin, authenticated local maintenance ancestry, actual writer HEAD/config equality, exact target preimage SHA, Task/Wrapper SHA, source/config/Task lineage, shared installation lease, natural idle and protected-state observations. Unknown/stale/mixed evidence blocks. No inference of Legacy when Native proof is missing.
5. **Single effect transaction** — reuse only the reviewed fixed Windows file adapter after code/schema review; exact target only; durable backup; CAS; atomic replace; protected readback while lease held; rollback with readback; retain lock and report RECOVERY_REQUIRED when recovery or lease outcome is unknown.
6. **Post-install operation verification** — do not equate install with success. Observe one natural scheduled execution and verify Core COMPLETE/Writer VERIFIED and expected Native/Legacy branch outcome, Archive exit semantics, CNN/composite data/publication and historical records. No forced Task start, provider replay, backfill, schema migration or synthetic success.

## Approval manifest fields to freeze (draft only)

- unique schema distinct from `ZGMINI_CNN_SIDECAR_ONEFILE_B_V3`;
- fixed exact effect and one operational target;
- before SHA, after candidate SHA and rollback SHA (rollback must equal verified original);
- candidate source PR number/merge SHA and candidate file path;
- installation-time writer HEAD, approved config source, Task hash and wrapper hash;
- one-shot request ID, issued/expiry times and no provider/DB/D1/Task changes;
- exact manifest blob digest and post-merge owner comment computed from those immutable bytes.

The approval PR's merge SHA cannot be self-referenced in its own manifest. The later runner source must pin the approval PR number + merge SHA + exact consent text, as the existing W06 runner does.

## Non-negotiable unresolved trust items

- Actual independent owner authentication and separate human consent for *this exact Archive runtime effect*.
- Anti-replay persistence and one-shot request lifecycle.
- Exact Native and Legacy same-invocation receipt fields. Legacy-specific receipt absent or unproven => UNKNOWN.
- Consumer/effect inventory proving which Legacy-only Archive effects may remain.
- Exact candidate and regression suite, including Native retire, Legacy preserve, UNKNOWN/failure propagation, stale/mixed proof, duplicate invocation, rollback and history preservation.
- Real Windows owner execution route and output collection.

No current approval, source PR, dedicated runner or install authority has been created for #6876. Existing #4289/#4293 are evidence of a possible pattern, not delegated authority.
