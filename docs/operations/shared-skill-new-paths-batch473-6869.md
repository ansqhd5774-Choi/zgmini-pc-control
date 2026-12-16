# Batch473 — Controller MJS 정적 조사

- #6869 / codex/shared-skill-library-20261212
- Fixed Controller commit: 484f239bbe4ebdb8a9a42bf437098486dedf6b57; tree: 4d396279526a9597b614b8ef0211ef4289df976b; binding verified, tree not truncated.
- New paths 8, duplicate 0; two Contents reads matched text and Blob SHA 8/8; fixed tree SHA 8/8. Four full source reviews, four selected declaration/test-name reviews.

| Path | Blob SHA | Static classification |
|---|---|---|
| sidecar-b/contract.mjs | 173c7ba88d6f6edcbc158b85f23c23c3515a6773 | Selected declarations: versioned fixed target/preimage contract, observation and candidate verification, one-file application. Exact successor transition and rollback semantics require full review. |
| sidecar-b/contract.test.mjs | 55598715dd8097e9b523c377b64c90e7a8b2c98f | Selected test names: fixed scope, independent preimage/source/Task/lease stops, readback, rollback and replay rejection. Tests not executed; no actual Windows rollback proof. |
| sidecar-b/entry.mjs | b85be475241d4216b3c3862bef709900f84af51a | Full: Windows-only entry, committed approval and candidate pins, passive drain, receiver and postinstall hash check, create-only result. Postinstall readback failure can occur after a real effect yet default failure report retains applied=false; result write failure separately affects exit status. Imported contracts require review. |
| sidecar-b/natural-idle-window.mjs | c3139692c2b6d8c694109a4d0174e96d348af7dc | Full: injected clock/observer, bounded passive polling, immediate shared-owner stop, aggregate counters. Ready observation precedes deadline check, so a late ready sample can pass; synchronous observation duration is not bounded here. No lease acquired by this module. |
| sidecar-b/natural-idle-window.test.mjs | aec6f98e74209d7ffd27687b48d9caffe2746cd8 | Full: fake-clock natural idle, shared-owner immediate stop, partial observation, aggregate counters, timeout and invalid window. No late-ready-after-deadline case visible; tests not executed. |
| sidecar-b/operating-probe.mjs | 7b0ccdafd894a254460c9704269ccb0f631f42ed | Selected declarations: protected file/source/Task snapshots, preimage successor classification, resource flags and Core readiness. Actual OS query completeness, path confinement and snapshot freshness not established. |
| sidecar-b/operating-probe.test.mjs | 2790240cdcb838dfee0d91fa0e73c400541a4289 | Selected test names: independent drift/activity/lease stops, bounded hashes and booleans, unknown readiness, already installed and successor preimage classification. Fixture proof is not live PC evidence. |
| sidecar-b/pinned-candidate.mjs | 622ae5c55aa77ebcf09c72947183f64844ff75c4 | Full: schema-fixed candidate path, exact HEAD, tracked/clean file, bounded type and realpath checks, final candidate-byte verification. File metadata/path checks and read are separate operations; concurrent replacement risk requires caller isolation. Git executable trust and imported digest contract remain external. |

## Reuse and authority boundaries
- Candidates: exact candidate source/byte binding, passive idle observation with injected clock, bounded resource projection and one-file rollback contract. Review late-ready deadline behavior, post-effect failure reporting and path/read race before reuse. Static findings are not reproduced runtime incidents. Historical approvals cannot transfer. No tests executed, PC execution, installation or operational changes.
- Product MJS 2176/2176; Controller 556/1309; total MJS 2732/3485 (78.39%), remaining 753; total unique assets 2748. Duplicate register unchanged: 83 paths / 98 additional occurrences.
- Next: Batch474.
