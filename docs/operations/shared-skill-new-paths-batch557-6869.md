# Batch557 — Controller MJS 정적 조사

- #6869 / codex/shared-skill-library-20261212
- Fixed Controller commit: 484f239bbe4ebdb8a9a42bf437098486dedf6b57; tree: 4d396279526a9597b614b8ef0211ef4289df976b.
- New paths 8, duplicate 0, two source SHA checks against fixed tree 8/8, direct returned-content equality 8/8. Full source 1, selected function/test excerpts 7.

| Path | Blob SHA | Static classification |
|---|---|---|
| windows-runtime-mode-a/report.mjs | 802dd622ec75b90ca2e9b5e0cc495e68d900e641 | Selected excerpts: bounded file/task/profile projection and sanitized report, paired remote publication and readback. |
| windows-runtime-mode-a/run.mjs | f46273ffe5268c0794c01094fe429c0961163bbf | Selected excerpts: exact request and registry authorization, Git blob/worktree CRLF equivalence, Task XML query and runtime profile inspection, temp receipt. |
| writer-b/approved-versioned-bundle/configured-runtime-b-dispatcher.mjs | 72e507be77e5337a69348030452b1228acb71a9b | Selected excerpts: fixed receiver dispatch, package/Windows proof, shared lease, preflight, one-shot consumption, install and readback; effectful orchestration. |
| writer-b/approved-versioned-bundle/configured-runtime-b-dispatcher.test.mjs | 7a1d6039c6f70221d4a10f8af395d57ecc00ab82 | Selected test excerpts: mocked receiver sequencing, untrusted callbacks and mismatched pins, uncertain install/lease/readback failures; not executed. |
| writer-b/approved-versioned-bundle/configured-runtime-b-fixed-receiver.mjs | d3f9cc5c74acb80821dc724158cf8386f7859c2c | Selected excerpts: pinned package staging and dynamic imports, cross-version compatibility, locked preimage, one-shot claim and installed readback, lease retention/release; operational effects separate. |
| writer-b/approved-versioned-bundle/configured-runtime-b-fixed-receiver.test.mjs | 6797a0cec2a2b3bdad72897015b667e296e7425c | Full source: isolated temp fixture, approval/package mismatch and non-Windows denial, post-lock active/Task/manual byte drift checks; not executed. |
| writer-b/approved-versioned-bundle/windows-cross-version-proof.mjs | bd1cb8a29df2e4b2a0ef2dca57bf102c83264c2d | Selected excerpts: old/new module loads, isolated private cycle, checkpoint revision/CAS, daily budget and writer lease fixture proof; no live compatibility claim. |
| writer-b/approved-versioned-bundle/windows-cross-version-proof.test.mjs | e6f76c63fddfab651f1e89e26f2482cb1e631609 | Selected test excerpts: fake runtime/provider, checkpoint conflicts, duplicate fetch and budget faults, platform denial; not executed. |

- Reuse candidates: bounded receipt projection, immutable registry readback, locked preimage predicates and isolated compatibility fixtures. Fixed receiver, one-shot claim, lease, installation and remote publication remain operation-specific effects; no new execution authority implied.
- Prior import findings retained; actual CI/runtime not verified. Tests executed 0; operational changes 0.
- Product MJS 2176/2176; Controller 1228/1309; total MJS 3404/3485 (97.68%), remaining 81; total unique assets 3420. Duplicate register unchanged: 83 paths / 98 additional occurrences.
- Next: Batch558.
