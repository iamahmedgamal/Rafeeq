# Checking a claim before you report it

Every item here is a check that was skipped once tonight and cost hours. They are short because they are meant to be
run, not read.

1. **A baseline is only a baseline if the dependencies are real.** Run `npm ci` from the lockfile before trusting a
   test count. A tree whose `node_modules` came from somewhere else will fail or pass for reasons that have nothing to
   do with the patch, and the count you quote is then a count of the wrong thing.
2. **A claim of absence needs two commands quoted beside it.** `git rev-parse HEAD` and
   `git ls-remote origin refs/heads/main`. A lane reading a ref older than `origin/main` reports absence with full
   confidence, and every command it runs agrees with it, because the tree it is reading really does lack the thing.
3. **"Not in the tree" and "not in history" are different checks.** `git log --all -- <path>` answers the second;
   `ls <path>` answers the first. Reporting one as the other has already turned a shipped file into a missing one.

## Seeing a screen of the shipped build without a device

The public host builds the landing page only (`site-mode.json`, `publicLandingOnly`), so the app routes there answer
the site's own 404. The app shell renders on a dashboard host when the query carries `admin_preview=1` and the viewer
holds an admin role, and the tab comes from `tab=`:

    https://rafeeq-panel.pages.dev/?admin_preview=1&tab=worship

That is the deployed bundle rendering itself, so a screenshot taken there shows the shipped build's header line
(`v2.10.55 · Build 397`) rather than a harness. The first-run overlay and the rating sheet have to be dismissed once
before the screen behind them is visible.
