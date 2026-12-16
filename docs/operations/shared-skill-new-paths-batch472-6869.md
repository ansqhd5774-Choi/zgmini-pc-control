# Batch472 — Controller MJS 정적 조사

- #6869 / codex/shared-skill-library-20261212
- Fixed Controller commit: 484f239bbe4ebdb8a9a42bf437098486dedf6b57; tree: 4d396279526a9597b614b8ef0211ef4289df976b; binding verified, tree not truncated.
- New paths 8, duplicate 0; two Contents reads matched text and Blob SHA 8/8; fixed tree SHA 8/8. Four full source reviews, four selected declaration reviews.

| Path | Blob SHA | Static classification |
|---|---|---|
| sidecar-b/admission.test.mjs | 7519391cd0af5329f4171e26a9c3b3dc9eb5ea77 | Full: synthetic owner issue, control SHA, manifest bytes and request binding; rejects foreign actor, wrong label, extra keys and invalid path. Mock event does not prove actual GitHub provenance. |
| sidecar-b/approval-cnn1521-exact.test.mjs | fd9bb31205a307e0ccccbb11acf7b50a795ad3eb | Full: fixed historical manifest size/digest, candidate bytes, installed source/config equality, task/wrapper pins and one-shot effect flags. Historical approval is not current authorization or live observation. |
| sidecar-b/approval-cnn1521-r2-exact.test.mjs | ae983026138f5d4307b280f7cc15346edb22ae8d | Full: historical R2 exact manifest, candidate length/digest and single source literal replacement. Byte comparison fixture is reusable as a pattern, not its hard-coded pins or approval. |
| sidecar-b/approved/archive-run-r1-20261124.mjs | ae5a0308584efb44c049da55d5eba4c754a2a522 | Selected declarations: approval/active-cycle checks, SQLite queries/writes, archive save, remote publish and dry-run option. Historical effectful candidate; full guards and dry-run safety not reviewed. |
| sidecar-b/approved/archive-run-w06-v2.mjs | e529b0ff5fd6e351d085f3383955c1c3cf170077 | Selected declarations: same apparent archive/publish interface and effectful DB helpers; distinct blob version. Exact behavioral delta and current authorization not established. |
| sidecar-b/approved/archive-run-w06-v3.mjs | 3f091bcd4522abf77b9ffb26d97888e15f3eb505 | Selected declarations: archive and publication version with approval/active-cycle helpers. Similar interface does not prove semantic equivalence to v2; no operational reuse without exact delta review. |
| sidecar-b/approved/archive-run.mjs | efd7642f92017865d62aeba402eba479a64ae08b | Selected declarations: archive/remote publication adapter with DB writes and publishRemote default true. Filename does not establish current installed version; effect and dry-run contracts require full review. |
| sidecar-b/candidate-source-identity.test.mjs | 566e8f312e6141e0792b422811410fdcfc94bdd9 | Full: fixed candidate digest/length, unique SHA literal and reconstructed preimage digest. Exact byte identity pattern; does not independently establish runtime semantics or installed state. |

## Reuse and authority boundaries
- Candidates: exact manifest/candidate byte binding, single-literal replacement proof, request identity and admission-negative fixtures. Four archive versions have overlapping interfaces but distinct blob identities; do not count as independently certified reusable skills. Historical pins and approvals are not transferable. DB/publish effects and dry-run behavior remain unverified. No tests executed, PC execution, installation or operational changes.
- Product MJS 2176/2176; Controller 548/1309; total MJS 2724/3485 (78.16%), remaining 761; total unique assets 2740. Duplicate register unchanged: 83 paths / 98 additional occurrences.
- Next: Batch473.
