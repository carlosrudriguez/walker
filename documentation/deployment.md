# Branch and publishing

**Live site:** https://carlosrudriguez.github.io/walker/

## One branch: `main`

Follow the [branch rule in AGENTS.md](../AGENTS.md#one-branch-main). Work on `main` unless the repository owner explicitly instructs you to use another branch. Names such as `input/drag` or `art/<city-id>` in [ROADMAP.md](../ROADMAP.md) are task labels, not branches.

- On an existing local `main`, run `git switch main` and `git pull --ff-only origin main`. If the checkout lacks a local `main`, fetch it with `git fetch origin` and run `git switch --track origin/main`.
- Commit small, checked steps and push them straight to `main`: `git push origin main`.
- If the push is refused because `main` moved, fetch, merge and push again (`git pull --no-rebase origin main && git push origin main`). Never force-push.
- When multiple agents are working, coordinate access to shared files such as `js/main.js`, `index.html`, `css/style.css`, `js/gfx/stage.js` and `js/cities.js`. Pull before starting and before pushing.

**Pushing to `main` publishes.** GitHub Pages serves the root of `main` with no build, so every push is live within a minute or two. Push only work that has passed the checks below. Unfinished work stays uncommitted in your checkout, or behind a switch the player cannot reach.

## Before you push

When game files change, update the [offline copy](installation.md) in `sw.js` before publishing. For documentation changes, check relative links and the commands or behaviour the edit describes.

1. `node tools/verify.mjs` passes.
2. `node tools/playthrough.mjs 1,10` passes.
3. You have looked at screenshots of what you changed, at desktop and phone sizes, with no page errors.

Then confirm the deployment:

```bash
gh api "repos/carlosrudriguez/walker/deployments?per_page=1" --jq '.[0] | {sha: .sha[0:7], created_at}'
```

and check that the latest status of that deployment is `success`.

## Limits of agent sessions seen so far

- Repository settings (Pages source, default branch) cannot be changed through the API from a cloud session. Ask the owner.
- The live site's host could not be opened from the cloud session, so "deployed" was confirmed through GitHub's deployment status, not by loading the page. Say which of the two you did.
- `.nojekyll` at the root tells Pages to serve files as they are. Keep it.

## Keeping the site self-contained

No runtime requests to other hosts: three.js is in `vendor/`, fonts are in `assets/fonts/`, all art and sound are generated in code. Keep it that way; it is why the game loads fast and works offline once cached.
