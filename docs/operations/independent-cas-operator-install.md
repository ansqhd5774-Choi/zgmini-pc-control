# Independent CAS operator recovery

This installs the fixed read-only independent CAS bundle and updates the existing
Watchdog through its existing Guardian. It does not replace the Controller,
change ACLs, Tasks, Core, Writer, DB or provider state, or remove Private-only gates.

Owner recovery authorization is bound to an exact source/preimage/ACL manifest
under `approvals/independent-cas-activations/<requestId>.json`.

1. For a first-time installation, run `node tools/independent-cas-install.mjs --prepare`.
   For an existing ten-module installation, run
   `node tools/independent-cas-install.mjs --prepare-upgrade`.
   The upgrade preparation is read-only: it requires the exact existing ten-file
   bundle manifest and every installed file hash to match, and requires the new
   Controller B observer file to be absent. It returns the current whole-manifest,
   Watchdog source, bundle-manifest, ten-file and receipt-ACL pins; it does not
   create directories or write to the host.
2. Bind the committed source and fixed source file set, current install/source hashes,
   and observed receipt ACL digest in a new one-shot approval manifest. For an
   upgrade, set `mode: "UPGRADE_10_TO_11"` and bind the exact
   `preimageBundleManifestSha256` and `preimageBundleFiles` returned by
   `--prepare-upgrade`. Never reuse a consumed installation request.
3. After source checks and Main integration, run
   `node tools/independent-cas-install.mjs --apply <requestId>` exactly once.
4. The installer acquires the existing controller-install lease and claims a durable
   journal. On a ten-to-eleven upgrade, it backs up all ten existing module bytes,
   the Watchdog and INSTALL manifest, then replaces the ten modules and adds the
   eleventh module under exact preimage CAS. A pre-rotation failure restores each
   replaced module byte-for-byte and removes only the newly created eleventh file.
   It then invokes the existing WMI Guardian helper for exactly one Watchdog rotation.
   It verifies the new process origin, unchanged protected state and READY2 health.
5. Prove actual independent intake using one new Owner-authored
   `pc-independent-cas-readonly` Issue with the installed maintenance manifest hash.
   Recover the immutable local terminal receipt and correlate its request and Issue.

The upgrade path refuses an absent, reordered, extra, symlinked, hardlinked or
hash-drifted legacy module, and refuses to overwrite an already-present eleventh
module. It does not weaken any receipt ACL, Runner identity, or Guardian proof.

Before rotation, a failed transaction restores only its own byte-matched writes.
After an uncertain rotation it preserves the journal/backup and relevant recovery
lease; inspect these before any further action. Never repeat the same request.
Source/CI, installation, and independent operating-host receipt are separate results.
