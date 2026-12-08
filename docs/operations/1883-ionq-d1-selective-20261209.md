# IONQ D1 read-only selective Controller candidate (#1883)

Installed baseline receipt #6449: `609f08eeacc4ed88f2cfb664ccf608d27b66e6a2`.
Candidate: `4cc280b0ac7856651e8cb46f5b9502048e22b55b`, branch `codex/1883-ionq-d1-selective-20261209`, reviewed Main `4c4fe0ea6734ecb2fd9e959ef8c09294eccf4a8c`.

Actual operator test evidence: Node 24.19.0 syntax 2/2, IONQ tests 3/3, latest contract import closure VERIFIED 76 modules, deltaVerified=true, Git byte fingerprint `aa27269aed5446cce90e3688f9136bdb3efdf00a67866d7fe0b46966b7ce177e`. Candidate exact-head hosted CI not observed. Three files only, single commit, no deletion. Fixed D1 SELECT only, no provider or write calls. Main reader blob reused; custom config and operations registration preserve installed baseline. No Native, Receiver, Watchdog or cadence changes. Fresh installed-source CAS required before B execution. This PR contains approval artifacts only, not the divergent candidate tree.
