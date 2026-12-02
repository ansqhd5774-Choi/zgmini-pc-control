# Independent CAS operator recovery

This installs the fixed read-only independent CAS bundle and updates the existing
Watchdog through its existing Guardian. It does not replace the Controller,
change ACLs, Tasks, Core, Writer, DB or provider state, or remove Private-only gates.

Owner recovery authorization is bound to an exact source/preimage/ACL manifest
under `approvals/independent-cas-activations/<requestId>.json`.

1. Choose the preparation mode by the exact currently installed generation:
   - First install: `node tools/independent-cas-install.mjs --prepare`.
   - Existing ten-module bundle: `node tools/independent-cas-install.mjs --prepare-upgrade`.
   - Existing eleven-module pre-Writer bundle: `node tools/independent-cas-install.mjs --prepare-writer-upgrade`.
   - Existing sixteen-module Writer A bundle: `node tools/independent-cas-install.mjs --prepare-writer-refresh`.
   - Existing nineteen-module bundle: `node tools/independent-cas-install.mjs --prepare-current-refresh` (**operator-only**, read-only; no Actions bypass).
   Each prepare mode is read-only and verifies the current Watchdog/Guardian,
   whole INSTALL manifest, Watchdog source, receipt ACL pin, ordered installed
   bundle manifest and every installed module hash. The sixteen-module refresh
   requires all sixteen expected files to exist and match; it does not permit
   missing, extra, reordered, aliased or drifted modules.
2. Bind the committed source and fixed source file set, current install/source hashes,
   observed receipt ACL digest, exact bundle-manifest digest and every installed
   module preimage in a new one-shot approval manifest. Select the matching mode:
   `UPGRADE_10_TO_11`, `UPGRADE_11_TO_16_WRITER_A`, or
   `UPGRADE_16_TO_19_CAS_WITH_WRITER_A`, or `REFRESH_19_TO_19_CAS` for an
   already installed 19-file generation. The latter pins **all 19 existing
   module digests**, existing Watchdog and INSTALL manifest, receipt ACL and
   Controller/Maintenance runtime manifests. No added/missing paths are allowed.
   Only the target-different files are replaced, while the full installed
   preimage and final 19-file destination set remain verified. This verifies the historical 16-file
   preimage and installs the exact current 19-file CAS target; bind all sixteen
   preimage entries; the three new target modules are derived from the fixed 19-file
   source inventory and must be absent before the transaction. The old
   `UPGRADE_16_TO_16_WRITER_A` name remains accepted only for existing approvals. Never reuse a consumed request.
3. After source checks and Main integration, run
   `node tools/independent-cas-install.mjs --apply <requestId>` exactly once.
4. The installer acquires the existing controller-install lease and claims a durable
   journal. On a 10-to-11 or 11-to-16 generation upgrade it backs up every
   installed module and adds only the specifically expected new modules. On a
   16-to-16 refresh it backs up all sixteen existing module bytes and replaces
   only those same sixteen paths under exact preimage CAS; no bundle path is added
   or removed. Every mode also backs up the Watchdog and INSTALL manifest.
   For an approved 19-to-19 refresh, existing modules identical to target
   bytes are not rewritten, while all 19 files are included in CAS and
   postcheck. A pre-rotation failure restores each replaced file byte-for-byte and removes
   only files created by that exact transaction. It then invokes the existing
   WMI Guardian helper for exactly one Watchdog rotation.
   It verifies the new process origin, unchanged protected state and READY2 health.
5. Prove actual independent intake using one new Owner-authored
   `pc-independent-cas-readonly` Issue with the installed maintenance manifest hash.
   Recover the immutable local terminal receipt and correlate its request and Issue.

Every upgrade/refresh path refuses an absent, reordered, extra, symlinked,
hardlinked or hash-drifted preimage. A 16-to-16 refresh also refuses to create
or remove bundle paths: every current module must exist and match its approved
preimage before replacement. It does not weaken any receipt ACL, Runner identity,
or Guardian proof.

Before rotation, a failed transaction restores only its own byte-matched writes.
After an uncertain rotation it preserves the journal/backup and relevant recovery
lease; inspect these before any further action. Never repeat the same request.
Source/CI, installation, and independent operating-host receipt are separate results.

**Current WP-06 scope:** 19-to-19 support is source-level capability only until the exact target SHA, approved fresh one-shot activation manifest, operator-origin execution, complete CAS, Guardian rotation and postchecks are verified. The previous 16-to-19 approval must never be reused. The `pc-watchdog-b-upgrade` workflow requires a private repository and is not an authorization/execution route for the public repository. A successful read-only #5216 receipt grants no installation permission.
