# Batch468 — Controller MJS 정적 조사

- #6869 / codex/shared-skill-library-20261212
- Fixed Controller commit: 484f239bbe4ebdb8a9a42bf437098486dedf6b57; tree: 4d396279526a9597b614b8ef0211ef4289df976b; binding verified, tree not truncated.
- New paths 8, duplicate 0; two Contents reads matched text and Blob SHA 8/8; fixed tree SHA 8/8. Eight selected declaration/test-name reviews, no full source review.

| Path | Blob SHA | Static classification |
|---|---|---|
| r17-writer-b/r17-writer-b-install-windows.mjs | 53894baa476457d7afd7ae3660018fdedb1294c2 | Selected declarations: Windows command adapter, regular-file and source-state checks, Task XML and config replacement, isolated Git commit preparation. Actual filesystem confinement, atomicity and scheduler effects not verified. |
| r17-writer-b/upload.mjs | 296ebf65cf8eab6920e832714865085c68b11dd2 | Selected declarations: bounded patch/import diagnostic projection, request-bound sanitized preflight report and upload. Complete validation and remote readback semantics not reviewed. |
| r17-writer-b/upload.test.mjs | 0632f4cc2ee6362d19f4e78a75c89f63b40d0155 | Selected test names: full evidence required for PASS, original hashes rejected, bounded diagnostics, create-only pair and untrusted actor rejection. Tests not executed; transport guarantees unverified. |
| r54-evidence-once/entry.mjs | 2968f8acaded4b85f6fd59b1082af4c38817a8c0 | Selected declarations: fixed adapter ref/hash, confined files, request and approval verification, read-only evidence projection and upload. Evidence is expressly not publication approval; historical authority cannot be reused. |
| r54-readiness-once/entry.mjs | f21b90725133e277577dda73a9c9908ca1c8939d | Selected declarations: bounded file metadata, recent evidence, New York dates, task observations, source lineage and scoped R35 projection. Fixed task roster includes historical Iran task; current applicability not inferred. |
| r54-readiness-once/entry.test.mjs | 853d98964e4de77ef4b894c2fdb627ddd7b3029a | Selected test names: owner IDs/ref, fixed operation, isolated task errors, NY dates, raw-page hashes, bounded report and no raw XML/stderr. No execution or actual scheduler proof. |
| r54-score-once/entry.mjs | cf53139da063ac27f52afa136df7dd78ac21b881 | Selected declarations: immutable public/adapter pins, safe-relative helper, approval, candidate selection, saved evidence and installed source inspection. Candidate identity, path safety and actual replay effects not fully reviewed. |
| r6-registered-data-b/dol-manual-v1.mjs | 9963ecbf94a3246ace77a1c53b43a942dc9cd17e | Selected declarations: versioned DOL manual approval, injected collector options, state/latest-week SQL readback, installed collector and one-shot execution. Actual provider/DB writes and authorization scope require full review; not a generic read-only skill. |

## Reuse and authority boundaries
- Candidates: bounded diagnostic projection, fixed source/adapter provenance, date-aware evidence and independent state readback. Historical task roster and one-shot authorization are not transferable. No tests executed, PC execution, installation or operational changes.
- Product MJS 2176/2176; Controller 516/1309; total MJS 2692/3485 (77.25%), remaining 793; total unique assets 2708. Duplicate register unchanged: 83 paths / 98 additional occurrences.
- Next: Batch469.
