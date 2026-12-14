# #7304 Core binding correction selective B

- Installed Controller: `f7bbc855bf56d46f23e134365a9663b18959ff09`
- Target (direct child): `d4f3e01044dd62abf2ebd0b0cfec33e2fa38e379`
- Source Main: `599e1aab8a1349ad4404df3f61f513b43a755601`
- Exact allowFiles: `controller/core-publication-failure-readonly.mjs` only.
- This one-file change corrects the pinned Native source field path. No Core/Writer execution is part of installation.
