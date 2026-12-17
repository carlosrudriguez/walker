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

## Switch-over still pending (owner only)

On 17 December 2026 the repository was consolidated onto `main`. Two settings can only be changed by the owner, so until they are, two old branches remain. **Do not use either.**

| Old branch | Why it still exists | Owner's fix |
| --- | --- | --- |
| `claude/wizardly-rubin-i154y2` | It is still the repository's default branch, and GitHub will not delete a default branch. Identical to `main`. | Settings → General → Default branch → `main`. Then delete the branch. |
| `gh-pages` | Pages still serves from it. Kept identical to `main` meanwhile. | Settings → Pages → Build and deployment → Deploy from a branch → `main`, `/ (root)`. Then delete the branch. |

Until the Pages switch is done, whoever pushes to `main` also runs `git push origin main:gh-pages` so the live site follows. Once the owner has made both changes, delete this section and the line in [COLLABORATION.md](COLLABORATION.md).

## Limits of agent sessions seen so far

- Repository settings (Pages source, default branch) cannot be changed through the API from a cloud session. Ask the owner.
- The live site's host could not be opened from the cloud session, so "deployed" was confirmed through GitHub's deployment status, not by loading the page. Say which of the two you did.
- `.nojekyll` at the root tells Pages to serve files as they are. Keep it.

## Keeping the site self-contained

No runtime requests to other hosts: three.js is in `vendor/`, fonts are in `assets/fonts/`, all art and sound are generated in code. Keep it that way; it is why the game loads fast and works offline once cached.
