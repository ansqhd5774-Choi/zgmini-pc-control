# Batch448 — Controller MJS 정적 조사

- #6869 / codex/shared-skill-library-20261212
- Fixed Controller commit: 484f239bbe4ebdb8a9a42bf437098486dedf6b57; tree: 4d396279526a9597b614b8ef0211ef4289df976b; binding verified, tree not truncated.
- New paths 8, duplicate 0; two Contents reads matched text and Blob SHA 8/8; fixed tree SHA 8/8. One full source review and seven selected declaration/guard reviews.

| Path | Blob SHA | Static classification |
|---|---|---|
| calendar-source-d30/windows-b-preflight.mjs | 72cd3164c20f104014c860a7ab1eca53d905cca7 | Selected read-only preflight entry point; implementation not fully reviewed. |
| calendar-source-d30/windows-b-probe-host.mjs | 74367fa0d5d0bec96c378462145b4424e2a8971b | Selected task action/launcher chain parsing, bounded file admission, realpath boundary, fixed Git and task XML reads. Static launcher tracing not proof of actual execution. |
| calendar-source-d30/windows-b-simulator.mjs | 02071fcd742cb1982b910386fa6efe4f15841c96 | Selected manifest draft and simulated transaction interfaces, lease/quiescence checks, staging and config CAS fixtures. No simulation executed. |
| calendar-source-d30/windows-d30-sqlite-readback.mjs | ba80126031fb8a63e065a7806f3154861d140615 | Selected calendar-day conversion, issue authorization, vendor row admission, SQLite readback and control SHA declarations. Actual read-only DB connection enforcement not verified. |
| calendar-source-d30/windows-preview-host.mjs | f91293a187b794d84ef0608c49289041b2c1b578 | Selected bounded event/file admission, fixed checkout/repository and revision validation, scoped file reads and output size limit. Host behavior and filesystem race safety not certified. |
| calendar-source-d30/windows-preview.mjs | 4c20639870e31654ab5e9995967977c9d6d027f0 | Full: injected read-only host interface, fixed three-file comparison, provenance separated from preview, bounded report. Scratch merge effects delegated; caller-supplied diagnostic fields and zero counters are not independently measured or validated by this wrapper. |
| calendar-source-d30/windows-stage.mjs | d487fe0a43b4f9de3c78ca0ebaa79736645fb11e | Selected byte/text admission, line ending validation, forward/reverse three-way merge checks, exact path and digest contracts. Temporary writes and Git subprocess execution distinct from operational writes; cleanup and merge correctness not certified. |
| calendar-source-recovery-b/installer/export.mjs | fc44967404440fb9aa14f64e41eb601a7e5dac57 | Selected historical issue/approval binding, fixed path scope, symlink and realpath admission, byte/encoding checks, secret pattern screening, Git identity and post-read stat checks. Raw source export requires existing authorization; pattern screening not proof of absence of secrets. |

## Reuse and authority boundaries
- Candidates: source provenance, bounded read ports, three-way merge preview, isolated transaction fixtures and exact path/digest validation. Separate scratch writes from operational effects. Do not treat fixed historical approvals as active authority, secret pattern checks as complete disclosure protection, or constant counters as observed telemetry. Actual SQLite read-only enforcement and host race safety remain unverified. No tests, simulation, PC execution, source export or operational changes performed.
- Product MJS 2176/2176; Controller 356/1309; total MJS 2532/3485 (72.65%), remaining 953; total unique assets 2548. Duplicate register unchanged: 83 paths / 98 additional occurrences.
- Next: Batch449.
