# #6869 Batch172

Source: ansqhd5774-Choi/zgmini @ 584c3aec41edb91ca0b3a51c467fcddc9efa9022
Previous HEAD: 9e14e903eedbedc3479efc22820e1de61d71d18a
Dedup: B75 index and B76–171 ledgers 97/97, no matches; two other tree candidates already covered B171. Initial oversized call failed; resumed in bounded groups successfully.

| Path | Blob SHA | Reusable candidate |
|---|---|---|
| lib/market-score/employment-r6-dol-advance-row-readback.mjs | 35b52af2f28b4a116610f275eb2d28972c3f06e4 | pure post-write lineage verification; exact four unique rows, source identity, observation hash, raw text and PDF hash, explicit publication not attested |

Static improvement candidates: Number(null) may equal zero; strict numeric and canonical UTC validation; availability lower bound is release-day midnight rather than exact release instant; observedAt metadata checked against raw retrieval but row retrieval not explicitly equated. Imported verifier exceptions not caught here. No runtime reproduction. No network/SQL/write/publication in this function; host owns authorization and effects.

Cumulative 579/3485 (16.61%), controller 292, product 287, remaining 2906. Survey only; no operational changes or #7109 changes. Next select unreviewed paths in groups.
