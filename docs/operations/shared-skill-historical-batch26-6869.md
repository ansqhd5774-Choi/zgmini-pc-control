# #6869 Batch26 historical atomic pair readback

Retrieved both exact publication commits and four files independently. Each commit contains exactly its own JSON/TXT pair.
| Run/seat | Commit | JSON blob | TXT blob |
|---|---|---|---|
| 47041146250/3 | b08377869ea11cf49d15f46ba205668eb6969527 | 4f80cb99cf6af8867e8fd9eef49752e019321bbf | a3288b48ca4c9cfa4a1ec7b3ceab89a33b57e29b |
| 47041146270/6 | 8b9a78b263948922ce73058b91162c6bbe96342e | a4a5d1b21f198c22d71b50c8a0a3cd689d8b2a68 | a4d5f646e1689a54c92765a7e6f0f3ac2f06ae89 |

Both pairs agree on schema, job identity, seat, request pc-update-b3208239-d18c-4f85-b952-0ef31983950b-postcheck, operation core-status, PASS, actualExecutionSha 4b96d79b30e56e3f8afad146bf28ed1243f1fcd8, redacted code and SUMMARY_ONLY transfer. Blob IDs retrieved from contents API, not independently recomputed. Historical atomic publisher blob 2d3f4b3a32125b503f7576baaa115f3cec79609c differs from research pin dc42c5feec1a2466fded2be2e81ac26a7a775243 (Batch25). Historical E3 only; no current E4. Preserve per-run pair, exact identity, atomic publication, non-force CAS and readback; do not infer full private report, worker dedup or speedup from public summaries. No new global gate or recovery operation. Bot marker and maintenance receipt independent reread still pending; next compare historical/current source and test contracts, catalog candidate boundaries. Unique MJS 181/3485, Controller 130/130, overall 0/6. No runtime tests or production changes.
