#2028 Consumption R5 Controller selective install approval staging

This branch contains **approval artifacts only**. It must not merge the divergent candidate Controller tree into main.

- Installed baseline: `8e208b3b5822bb55fad876fffabf0b81336bdd90` (latest successful #6387 receipt; verify live CAS again).
- Candidate branch: `codex/2028-consumption-readback-selective-20261208`.
- Candidate target: `ec552cf2c2fca07ae772678d7b132b0e7836d7e1`.
- Source provenance: merged PR #6396, commit `7d5b822176991fb1c376e8986d4515b20268b6e8`.
- Four changed Controller paths only, no D1 writes or other runtime changes.
- Sorted manifest fingerprint SHA256: `cf60c048abcac484d14dbb1783d30ac13f1e9c068d183e95307e908cbc4af33d` (based on GitHub connector UTF-8 contents; independently verify raw bytes before B submission).

Approval artifacts must reference the merged approval PR and pass the selective source pin validator before submission. Do not treat this staging note as approval or an installation receipt.
