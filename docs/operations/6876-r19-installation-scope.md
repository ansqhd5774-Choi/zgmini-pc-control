# #6876 R19-B proposed installation scope — NOT APPROVED
Evidence: R19-PREIMAGE comment 7648684313; R18 comment 7648580599.
Reviewed pair at f77586132d2448dffffb447c9c8ae52e431bdeb1, 93 isolated tests passed.
Native preimage source 0896a188fa8dac44eb5d240812b060a3fc8f597a; launcher SHA256 5a9d96ad162d94040e06e08a8e7293a78130077d71e8de94c2d33eb6ab93c162.
Archive V3 preimage 894411dea16462c4ee305f7ec80102d81662063f5f76c8a8384f04977e860ac3.
## Proposed effects
1. Native A/B: new immutable release, exact launcher change only, preserve existing selected release and unrelated overlays. Do not overwrite selected files. Require existing activation/restore and full closure checks. If scope unsupported, explicit narrowly reviewed successor required.
2. Independent owner B: exact archive-run.mjs successor only. Existing V3 pin-only verification remains unchanged. Separate reviewed implementation and exact owner consent required.
3. Provision fixed archive-invocation-6876 directory only with verified owner/SYSTEM write authority, no reparse redirection, inherited file permissions checked. No change to parent ACL.
## Runtime lifecycle design
Prefer bounded storage without periodic cleanup Task. Per-outer identity receipt and exclusive consumption marker retained until outer invocation no longer live. Cleanup restricted to exact generated filenames within dedicated directory, only after verified absence of matching PID+creation identity; ambiguous process observation retains evidence. Proposed maximum age 24h for accepting receipt, not for deleting live records. Proposed capacity 256 entries; when capacity/cleanup uncertain, fail closed to existing archive path without altering Core exit. Never delete historical CNN/composite or existing logs. Retention/capacity are proposed values requiring review, not existing policy.
## Deployment order
Review/harden pair first (file-specific ACL, bounded read, stable content and retention). Publish exact new bytes and delta tests. Obtain separate explicit owner approval for final bytes. Provision directory; activate new Native release through existing A/B. Install archive successor only with natural idle and existing shared install lock, exact live CAS, backup, claim, replacement/readback. If any stage cannot be verified, stop; preserve prior release and archive. Restore exact archive preimage before reverting Native if needed. Do not force task execution or disable scheduler.
## Explicit exclusions
No provider calls, DB/D1 changes, new checked-history production, changes to fixed entry/VBS/Task, broad allowlist, existing V3 contract, global gates or unrelated workloads.
## Status
HOLD: this document is not an approval or executable manifest. R17 pair is not final because lifecycle and file-specific ACL remain unresolved. No installation PR may describe those bytes as ready. Actual Windows exact argv and file permission checks remain required. No effects authorized.
