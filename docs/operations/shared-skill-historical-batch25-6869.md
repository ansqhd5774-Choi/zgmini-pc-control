# #6869 Batch25 historical evidence

Read closed issues #3650 and #5514 and all 27 comments. #3650 original operation PASS but report transport failed; exact HTTP cause unproven. CI and installation passed with two wrong recovery identity literals (source SHA and seat); corrected before one-shot recovery. Original run not repeated. Final ledger comment 7170523755, bot 7170499674. Independently retrieved main original JSON/TXT blobs 45a65f5126aad8f27307e349a16f930c2a7e5797 / ae62186c7a09502dd5448139c6fd02abf689ead8: matching request, run 45649058563 attempt1 seat6, PASS, original controller 60f37de24cbad4adc0b6ee9eee3c98a43160443d, source 8cb18dfe4d839d42fd62b540334dd12d83511b73, zero operational/provider/D1 writes; JSON preserves expectedBuildVersionActive=false and sourceShaVerified=false. Workspace writes true.

Historical source readback:
| Path | Installed ref | Blob |
|---|---|---|
| controller/report-upload-verified.mjs | f50de351af0ef1502aeca99a913a6a9153fd3f10 | 2d61e8d52136630d6645fc61b78f82f43a37e0ad |
| controller/report-recovery-3650-once.mjs | e4bfd955ec06b6eecd4d67213309ec8f4e028af5 | d0e70da6c6fdc3e07491fd4fcb52b3a58abd1e27 |
| controller/report-upload-atomic.mjs | 4b96d79b30e56e3f8afad146bf28ed1243f1fcd8 | 2d3f4b3a32125b503f7576baaa115f3cec79609c |

Verified and atomic uploader blobs differ from current research pin (a8f6c90b23ee43661337d0016ddfaad591cd3736 / dc42c5feec1a2466fded2be2e81ac26a7a775243). Historical success does not certify current bytes.

#5514 final ledger 7368569508: B #5563 installed 4b96d79b; #5567 two runs 47041146250 seat3 and 47041146270 seat6 PASS, exact atomic pair commits b08377869ea11cf49d15f46ba205668eb6969527 and 8b9a78b263948922ce73058b91162c6bbe96342e, bot comments 7368537024/7368544022. These are historical ledger claims, original pair commits not independently fetched in this batch. Preserve per-run receipts, exact payload CAS, opened/late-label fallback. No proven worker dedup or measured speedup.

Provisional evidence grades: E1 static source; E2 test contract inspected (not executed); E3 historical operational receipt linked to historical source; E4 exact candidate regression and authorized runtime proof (not achieved). Exact byte readback and atomic publication historical E3 only; fixed one-shot recovery excluded from generic catalog. Next independently retrieve #5514 pair commits and compare source/test lineage, then catalog contracts. No new unique current-pin MJS; 181/3485, controller 130/130. No runtime tests or production changes.