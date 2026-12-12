# #6869 Batch33 new static paths
Pin 484f239bbe4ebdb8a9a42bf437098486dedf6b57. Default-branch search used only for discovery; all 12 paths fetched at pin and excluded from B32 ledger. No recursive tree read connector available; exhaustive remaining list not established. Static import/export and source excerpt review, not complete semantic audit.
| Path | Blob | Classification |
|---|---|---|
| agent-handoff/issue-broker.mjs | cf95ed0f1ce0440a258402039ecc8740fa4d38e5 | domain routing, authenticated issue writes |
| agent-handoff/queue-selector.mjs | 14ec4b08f347646c27e1ded97c061b87cfe57339 | candidate selection, no execution authority |
| agent-handoff/queue-dispatcher.mjs | fdfa771348e315e6b999775c589746f26338e34e | bounded pagination candidate, trigger provenance domain |
| agent-handoff/queue-board.mjs | e6e256ef89df102f74eea289b16066167bbb1bc3 | pure board projection, domain policy |
| agent-handoff/owner-return-review.mjs | 9e962e7f51ea82c047423d7efefd609587d4a17e | receipt review, complete input required |
| writer-b/report.mjs | 25cfd43c41d9e30bc240746743a71f90bdb4a500 | create-only reporting, domain identity |
| writer-b/git-stage.mjs | 194f74d4c792f026b54d7427a8a3062d57bed6c1 | isolated approved overlay, restricted mutation |
| writer-b/preflight.mjs | 647b92b44d7cfa0536aa5e9f1ac54af75635a1db | approval preflight, create-only stop evidence |
| writer-b/provenance.mjs | d9c596be2042558e9f243c36450b0e5a5ef9ccf5 | immutable local provenance, no push |
| tools/controller-ci-scope.mjs | 168100e9a8be808d643103e025ae8f4484b1d5d4 | CI path classifier, domain mapping |
| tools/maintenance-source-packet.mjs | e1f32c842c04cb775335453784bd69888adb55b0 | fixed #3516 recovery, exclude generic execution |
| tools/maintenance-preflight-readonly.mjs | f8c762665466ac878128ebadefd226c615956161 | fixed install identity, ACL and receiver checks |
New 12; cumulative 193/3485 (175 control,18 product); 3292 remaining. No tests executed or production changes. Next new pinned paths, maintain cumulative dedup against B32+B33.
