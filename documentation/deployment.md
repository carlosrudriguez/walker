# Branches and publishing

**Live site:** https://carlosrudriguez.github.io/walker/

GitHub Pages serves the root of the **`gh-pages`** branch, with no build. Pages was switched on by pushing that branch; the repository's Pages settings have not been changed by hand.

## Branches

| Branch | Role |
| --- | --- |
| `gh-pages` | What the public sees. Every push here is live within a minute or two. |
| `main` | The reference copy. Kept identical to `gh-pages`. |
| `claude/...` | Working branches of agent sessions. Safe to push unfinished work to. |

At the time of writing the repository's default branch is still the first working branch, because the repository was empty when work began. Only the owner can change that (Settings, General).

## Publishing

Publishing means fast-forwarding both `main` and `gh-pages` to a commit that has passed the checks below:

```bash
git push origin HEAD:main
git push origin HEAD:gh-pages
```

Then confirm the deployment:

```bash
gh api "repos/carlosrudriguez/walker/deployments?per_page=1" --jq '.[0] | {sha: .sha[0:7], created_at}'
```

and check the latest status of that deployment is `success`.

**Publishing is outward-facing.** The owner approved these two branches for the sessions so far. If your session's rules limit you to a working branch, ask the owner before pushing to `main` or `gh-pages`. Never force-push either of them.

## Before you publish

1. `node tools/verify.mjs` passes.
2. `node tools/playthrough.mjs 1,10` passes.
3. You have looked at screenshots of what you changed, at desktop and phone sizes, with no page errors.
4. Unfinished work stays on your working branch. The live site should only ever move forward to something you would show the owner.

## Limits of agent sessions seen so far

- Repository settings (Pages source, default branch) could not be changed through the API from a cloud session. Ask the owner.
- The live site's host could not be opened from the cloud session, so "deployed" was confirmed through GitHub's deployment status, not by loading the page. Say which of the two you did.
- `.nojekyll` at the root tells Pages to serve files as they are. Keep it.

## Keeping the site self-contained

No runtime requests to other hosts: three.js is in `vendor/`, fonts are in `assets/fonts/`, all art and sound are generated in code. Keep it that way; it is why the game loads fast and works offline once cached.
