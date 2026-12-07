# Mirroring Astrocade code drops the dev harness

- **What broke:** PR 687 copied each game's live Astrocade code into `prototypes/`. Astrocade only ever receives the
  upload set (`tools/astrocade-upload-set.sh`), which strips `// dev:start` .. `// dev:end`. The mirrored games had no
  `?local` lib stub, so they stayed on the splash and ui-lint failed (flat dead bands, screenshot timeouts) in CI.
- **Fix:** re-insert each `dev:start` block from the repo version at the same anchor line (the tail bootstrap at the
  end of `game.js`). Shipped code is unchanged because the upload set strips them again.
- **Rule:** when pulling a live game into the repo, diff it against the repo first and keep the repo's dev blocks;
  a mirrored game must boot under `?local` before the PR is opened. A sync PR touching 40+ games also needs the bundle
  job's longer timeout (now 150 min).
