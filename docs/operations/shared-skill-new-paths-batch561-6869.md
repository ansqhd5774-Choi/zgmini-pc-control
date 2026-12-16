# Batch561 — Controller MJS 정적 조사

- #6869 / codex/shared-skill-library-20261212
- Fixed Controller commit: 484f239bbe4ebdb8a9a42bf437098486dedf6b57; tree: 4d396279526a9597b614b8ef0211ef4289df976b.
- New paths 8, duplicate 0, two source SHA checks against fixed tree 8/8, direct returned-content equality 8/8. Full source 5, selected function/test excerpts 3.

| Path | Blob SHA | Static classification |
|---|---|---|
| writer-b/preparation-task-evidence.test.mjs | a602ebb1bc7444e09a5b57f4d65e85075426a5f6 | Selected tests: Task evidence fallback, fixed reference, launcher chain drift, UTF-16 handoff preservation; not executed. |
| writer-b/preview-entry.mjs | baa2af34912957e6dfac10d5fb5cb5211f59a2d7 | Selected functions: fixed Windows preview adapter, exact event and spec hash authorization, canonical source reads and exclusive temp receipt. |
| writer-b/preview-report.mjs | 843ce587da15b00f5033f9e4504010e1e7cee3b0 | Full source: bounded SHA/anchor/drain receipt sanitization, existing bot comment detection, paired create-only upload and issue comment. Upload counts acknowledgments, not byte readback. |
| writer-b/preview-transport.test.mjs | 86e17d5e5860cd0e6b339c7c0bca9d21da88b77a | Full source: owner-only authorization, sanitized preview and scope rejection, bounded diagnostics and workflow pin fixtures; not executed. |
| writer-b/receiver.test.mjs | 23149523ba277055ab40bb84ec9046c1d9bfb5a8 | Selected tests: approved overlay, provenance, create-only paired readback, dirty target and rename scope, import diagnostics; not executed. |
| writer-b/recovery-1063-admission-report.test.mjs | ad50eee5162288a6d352bd9a798b742e31b03c21 | Full source: exact incident and owner admission, approval hash drift and recovery versus feature-install result distinction; not executed. |
| writer-b/recovery-1063-admission.mjs | 7111d3816a5edd8be285a284d124a4741f8f3d95 | Full source: pure incident-specific owner/event/manifest authorization, exact request keys and pins; no command execution. |
| writer-b/recovery-1063-approval.mjs | a331f3aa6b85d5bca43490a90b2e31f348202849 | Full source: fixed regular approval file and raw SHA verification, incident fingerprint and two exact permitted recovery effects; no generic execution authority. |

- Reuse candidates: exact schema and raw approval byte validation, bounded receipt projection, fixed source observation and fixture patterns. Incident-specific recovery authority and remote publication remain separate. Preview report counts HTTP create acknowledgments rather than verifying remote bytes; do not equate these with readback proof. No new execution authority implied.
- Prior import findings retained; actual CI/runtime not verified. Tests executed 0; operational changes 0.
- Product MJS 2176/2176; Controller 1260/1309; total MJS 3436/3485 (98.59%), remaining 49; total unique assets 3452. Duplicate register unchanged: 83 paths / 98 additional occurrences.
- Next: Batch562.
