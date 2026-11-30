# Independent CAS operator recovery

This installs the fixed read-only independent CAS bundle and updates the existing
Watchdog through its existing Guardian. It does not replace the Controller,
change ACLs, Tasks, Core, Writer, DB or provider state, or remove Private-only gates.

Owner recovery authorization is bound to an exact source/preimage/ACL manifest
under `approvals/independent-cas-activations/<requestId>.json`.

1. On the actual Windows operator host, run `node tools/independent-cas-install.mjs --prepare`.
   This checks the current healthy Watchdog/Guardian and protected state and prepares
   only the fixed bundle/receipt directories. It returns hashes, never SDDL or tokens.
2. Bind the committed source, fixed source file set, current install/source hashes,
   and observed four-path receipt ACL digest in the exact approval manifest.
3. After source checks and Main integration, run
   `node tools/independent-cas-install.mjs --apply <requestId>` exactly once.
4. The installer acquires the existing controller-install lease, claims a durable
   journal, verifies backups, stages the ten-module bundle plus Watchdog/manifest,
   and invokes the existing WMI Guardian helper for exactly one Watchdog rotation.
   It verifies the new process origin, unchanged protected state and READY2 health.
5. Prove actual independent intake using one new Owner-authored
   `pc-independent-cas-readonly` Issue with the installed maintenance manifest hash.
   Recover the immutable local terminal receipt and correlate its request and Issue.

Before rotation, a failed transaction restores only its own byte-matched writes.
After an uncertain rotation it preserves the journal/backup and relevant recovery
lease; inspect these before any further action. Never repeat the same request.
Source/CI, installation, and independent operating-host receipt are separate results.
