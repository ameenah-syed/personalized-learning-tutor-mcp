# Learning CI

This small workflow demonstrates GitHub-hosted CI without a server, model key,
deployment, or changes to application behavior.

## What Happens

1. A pull request targeting `main` opens, reopens, or receives a new commit,
   or a person chooses **Manual learning CI** in GitHub's Actions tab.
2. One standard `ubuntu-latest` runner checks out the selected revision.
3. Node 24 installs the existing lockfile, compiles TypeScript, runs three
   deterministic protocol regression groups, then runs the existing MCP smoke check.
4. A failing command fails the job; the job has a two-minute timeout.

The smoke check starts a short-lived local stdio child process, completes the
MCP handshake, discovers and calls all five tools, and rejects empty source
input. It does not call an AI provider or start an HTTP service.

## Why These Settings

- `pull_request` checks target `main`; `workflow_dispatch` remains available.
  There is no standalone push trigger or `pull_request_target` trigger.
- Concurrency groups use the workflow name and PR number (or ref for manual
  runs). New runs cancel superseded runs in the same group.
- PR checks report results; they are not required checks or merge protection.
  This workflow does not configure branch protection or merge anything.
- `contents: read`: the automatic GitHub token cannot modify repository content.
- `persist-credentials: false`: checkout does not leave its Git credentials
  configured for later commands.
- Both actions use verified full commit SHAs, with release labels in comments.
- Automatic dependency caching is explicitly off. No cache/artifact action,
  application secret, external service, publish, or deployment step is used.
- `npm ci --ignore-scripts` skips install hooks and the root `prepare` build.
  The explicit build runs once and also type-checks the source. The selected
  build/smoke path does not use the skipped esbuild/fsevents development hooks.

Dependency setup still needs GitHub/Node distribution and npm registry access.
Two minutes is an intentional learning cap, not a cold-download guarantee.
Investigate a timeout rather than silently skipping checks or increasing it.
Run logs are public in this public repository; use only synthetic learning text.

## Run Locally

With Node 24 and npm:

```sh
npm ci --ignore-scripts --no-audit --no-fund
npm run build
npm test
npm run smoke
```

## Manual Runs And Merge Boundaries

PR checks can exercise a workflow change on an unmerged pull request. Manual
dispatch requires the workflow definition on the default branch. Select Actions,
**Manual learning CI**, **Run workflow**, then the desired branch. A green check
is evidence for review, not approval to merge. Local passing commands are not a
hosted-run result.

See [GitHub's manual workflow documentation](https://docs.github.com/en/actions/how-tos/manage-workflow-runs/manually-run-a-workflow).
