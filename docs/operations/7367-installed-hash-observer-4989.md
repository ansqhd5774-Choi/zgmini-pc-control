# #7367 installed Controller hash observer approval

This approval branch pins the single-file, read-only Controller overlay for the exact installed preimage `4989c7cdcdbf8b0b4ad4204ac996f597bc2a7b84`.

The overlay target is maintained on `codex/7367-installed-hash-observer-4989-preimage-20261215`. It adds only bounded SHA-256 observations for the fixed `controller/common.mjs` and `controller/engine.mjs` paths against trusted `host.json` pins. It returns hashes and match states only; it does not return source contents or paths outside the two fixed relative names.

This PR will contain the exact target Pin, update Manifest, and regression proof. Controller installation remains a separate B request after CI and Main readback.
