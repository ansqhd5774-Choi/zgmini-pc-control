# Batch447 — Controller MJS 정적 조사

- #6869 / codex/shared-skill-library-20261212
- Fixed Controller commit: 484f239bbe4ebdb8a9a42bf437098486dedf6b57; tree: 4d396279526a9597b614b8ef0211ef4289df976b; binding verified, tree not truncated.
- New paths 8, duplicate 0; two Contents reads matched text and Blob SHA 8/8; fixed tree SHA 8/8. Four full source reviews and four selected declaration/test-name reviews.

| Path | Blob SHA | Static classification |
|---|---|---|
| calendar-source-b-install-20261107/preflight-windows.mjs | 40273425050ae7591f395f187f135324d184b930 | Selected task XML/action parsing, VBS call summary, candidate checkout and checkpoint inspection, issue authentication and runtime inspection declarations. Static wrapper resolution is not live execution proof. |
| calendar-source-b-install-20261107/preflight-windows.test.mjs | 51a41f157e05650d5ff70900582bda36f19c9309 | Selected fixtures for exact issue admission, task action ambiguity, VBS diagnostic-only classification and retired intake. Test names only; no execution. |
| calendar-source-b-install-20261107/upload-preflight-result.mjs | 353bea4d5bc32817f1d5661e14b1a5d93419feec | Selected diagnostic/candidate/checkpoint sanitizers and write-once/readback interfaces. Contains remote write path; actual collision and redaction behavior not independently verified. |
| calendar-source-b-install-20261107/upload-preflight-result.test.mjs | 7cbdbf7a3d43df3fccfbab7a144e6247102e22a0 | Full fixtures for exact byte readback, duplicate PUT avoidance, collision refusal, ambiguous delivery and allowlisted diagnostic export. Fake transport not production evidence. |
| calendar-source-b-install-20261107/vbs-static-dataflow.mjs | ae3063363ee1070c971a249af8cf6a62dda885db | Selected comment/string parsing, logical lines, bounded expression resolution, environment expansion and command classification interfaces. Static analysis candidate, not interpreter or execution authority. |
| calendar-source-b-install-20261107/vbs-static-dataflow.test.mjs | 830355d99ebf635a0471a021ea3427715b8d093d | Full fixtures for concatenation, bounded known functions, branches, indirect execution, comments, shell ambiguity and basename redaction. Tests not run. |
| calendar-source-d30/contract.mjs | 3c8de72a1ac1ec2cf85c534a56ea652637aadedf | Full pure contract separates live and corroborated registered Core identity; validates exact three-file manifest and merge-preview digests. Supplied evidence and approval provenance require independent verification; historical pins not current authority. |
| calendar-source-d30/install-core.mjs | 5b86d9293fa79b451483fedccc696db3f2883313 | Full injected-host transaction coordinator: staged bytes, lease/quiescence, prewrite recheck, backup, exact commit, config CAS, readback and recovery. Host contract must enforce authority and throw on failed checks; fixed zero counters are not measured telemetry. Runtime publisher/sidecar explicitly unverified. |

## Reuse and authority boundaries
- Candidates: diagnostic-only launcher analysis, bounded dataflow, write-once evidence, live/registered identity separation and injected-host transaction coordination. Do not generalize historical pins, approvals or retired intake. Verify host enforcement (authority/lease/quiescence calls rely on rejection on failure), observed telemetry and approval provenance before reuse. No tests, simulation, PC execution or operational changes performed.
- Product MJS 2176/2176; Controller 348/1309; total MJS 2524/3485 (72.42%), remaining 961; total unique assets 2540. Duplicate register unchanged: 83 paths / 98 additional occurrences.
- Next: Batch448.
