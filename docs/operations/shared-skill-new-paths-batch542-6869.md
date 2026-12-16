# Batch542 — Controller MJS 정적 조사

- #6869 / codex/shared-skill-library-20261212
- Fixed Controller commit: 484f239bbe4ebdb8a9a42bf437098486dedf6b57; tree: 4d396279526a9597b614b8ef0211ef4289df976b.
- New paths 8, duplicate 0, two source SHA checks against fixed tree 8/8, direct returned-content equality 8/8. Full source 1, selected functions/imports 7.

| Path | Blob SHA | Static classification |
|---|---|---|
| tools/operator-packets/w04-3409-recovery-once.mjs | 2142fd1a5315c83de14f5a42373e2d825bbd123f | Selected functions: incident-bound V2 recovery result, independent operator and trusted Git isolation, installed manifest verification, archive readback; mutating one-shot. |
| tools/operator-packets/w04-3516-recovery-once.mjs | 824adec90634b127b3c460a06980f150840cf7ec | Selected functions: incident-bound V1 approval, CAS and staged source checks, trusted operator/Git provenance, recovery result and report; mutating one-shot. |
| tools/operator-packets/w04-4938-recovery-once.mjs | 49c3f9f08a52bcd1330dad732ba99a8d9ba672d3 | Selected functions: distinct incident-specific V1 recovery scope, CAS, staged files, operator identity and report generation; mutating one-shot. |
| tools/pc-host-inventory-readonly.mjs | 908a3343f521da9d73ec75d268e58edaa0adea53 | Selected functions: authenticated seat and host observation, bounded disk and fixed VM probes, sanitized result-pair publication; remote report effect. |
| tools/pc-process-inventory-readonly.mjs | 17687a8fb1b763b0febb3982ed6d393b8ce24b0c | Selected imports/functions: read-only probe composition, fixed recovery checkpoint projections, process and endpoint observations, serialized result and remote pair upload. |
| tools/pc-volume-identity-readonly.mjs | 4e84b60a96390c8f7b0c4cc1b565c0bb32a6ad4b | Selected functions: fixed native volume probe, bounded response decoding and identity validation, no execution authority; result transport separate. |
| tools/pc-winpe-vm-firmware-readonly.mjs | 04493bb9578550de4dcbbe44f01766c8e219da28 | Selected functions: authenticated handoff seat, fixed WMI and VM discovery, pinned path and owner-count projections, firmware observations; report transport separate. |
| tools/public-ci-merge-tree.mjs | 9ba61444b1e8122efef1324795658c40f64168f0 | Full: trusted merge checkout parent and ancestry verification, original PR scope plus actual merge delta, fail-closed incomplete scope. |

- Reuse candidates: trusted Git provenance, bounded observation and projection, merge scope verification. Incident recovery and remote report writes remain separately scoped effects. Historical approvals confer no live authority; no reuse certification implied.
- Prior import findings retained; actual CI/runtime not verified. Tests executed 0; operational changes 0.
- Product MJS 2176/2176; Controller 1108/1309; total MJS 3284/3485 (94.23%), remaining 201; total unique assets 3300. Duplicate register unchanged: 83 paths / 98 additional occurrences.
- Next: Batch543.
