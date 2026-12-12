# #6869 approval and evidence contract survey batch 10
Control pin 484f239bbe4ebdb8a9a42bf437098486dedf6b57. Tree contains 130 top-level controller non-test .mjs paths. Eight targeted bodies retrieved; export/import inventory reviewed.
| Module | Blob | Candidate |
|---|---|---|
| cline-development-manifest-reader | 427f5d6cd5932a8677cd97d3b889bb32338b9bb4 | scoped development manifest reader |
| issue-lifecycle-process-evidence | f13e8687d996f0def8d30b6d37f3963e3fb64781 | process completion evidence |
| issue-lifecycle-review-evidence | 385ad8b0d69fdc2f9f5b916f0cb40892af8d6132 | receipt pair verifier |
| policy-cas-readonly | fdc436f946dcfbbe54b8a5c3c368eb4a261ebaa8 | policy observation/CAS comparison |
| preimage-manifest-contract | 95ec61a6291e1426befbca89c96f11863c0a57ba | approved preimage validation |
| preimage-manifest-stager | c01d0c6c8239deccbf5dc1de0b4e18491838c826 | approved staging |
| report-upload-atomic | dc42c5feec1a2466fded2be2e81ac26a7a775243 | atomic report pair upload |
| w06-fixed-receipt-readonly | b78f8b28384159158fe265de709f93cfffa53754 | domain fixed receipt inspection |
Stager imports common and preimage contract; atomic uploader imports report-upload-verified. These are candidates only; no generic authorization, upload or staging exposure. Exact semantics, tests and historical receipts pending. Targeted cumulative 72/3495 provisional, dedup pending; overall 0/6. No production changes. Next compare receipt verifiers and upload contract, link tests and historical evidence.