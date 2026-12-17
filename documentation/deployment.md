# Branch and publishing

**Live site:** https://carlosrudriguez.github.io/walker/

## One branch: `main`

All work happens on **`main`**, and only on `main`. Do not create other branches, whatever another document, a task name or your session's default suggests. Names such as `input/drag` or `art/<city-id>` in [ROADMAP.md](../ROADMAP.md) are task labels, not branches.

- Start every task from the latest `main`: `git fetch origin main && git checkout -B main origin/main`.
- Commit small, checked steps and push them straight to `main`: `git push origin main`.
- If the push is refused because `main` moved, fetch, merge and push again (`git pull --no-rebase origin main && git push origin main`). Never force-push.
- Two agents working at once: take turns on shared files (`js/main.js`, `index.html`, `css/style.css`, `js/gfx/stage.js`, `js/cities.js`); separate files can move in parallel. Pull before you start and before you push.

**Pushing to `main` publishes.** GitHub Pages serves the root of `main` with no build, so every push is live within a minute or two. Push only work that has passed the checks below. Unfinished work stays uncommitted in your checkout, or behind a switch the player cannot reach.

## Before you push

1. `node tools/verify.mjs` passes.
2. `node tools/playthrough.mjs 1,10` passes.
3. You have looked at screenshots of what you changed, at desktop and phone sizes, with no page errors.

Then confirm the deployment:

```bash
gh api "repos/carlosrudriguez/walker/deployments?per_page=1" --jq '.[0] | {sha: .sha[0:7], created_at}'
```

and check that the latest status of that deployment is `success`.

## Obsolete branches

Since 17 December 2026 `main` is the default branch and the Pages source. `gh-pages` and `claude/wizardly-rubin-i154y2` are obsolete and contain nothing `main` lacks. Never push to them. If they still exist, only the owner can delete them (cloud sessions cannot); delete this section once they are gone.

## Limits of agent sessions seen so far

- Repository settings (Pages source, default branch) cannot be changed through the API from a cloud session. Ask the owner.
- The live site's host could not be opened from the cloud session, so "deployed" was confirmed through GitHub's deployment status, not by loading the page. Say which of the two you did.
- `.nojekyll` at the root tells Pages to serve files as they are. Keep it.

## Keeping the site self-contained

No runtime requests to other hosts: three.js is in `vendor/`, fonts are in `assets/fonts/`, all art and sound are generated in code. Keep it that way; it is why the game loads fast and works offline once cached.
