# Setline redesign reviewer checks

On this separate tooling branch, a push changing only the product SHA pin can trigger nine verification jobs and one reconciliation job. Creation of the branch is excluded. Production and the two product branches have no write steps in this workflow.

After pushing the actual candidate to `codex/setline-athlete-redesign`, run `bash validation/run-redesign.sh <full-product-commit>` from the reviewer checkout. The command checks the remote product head, verified PR #14 ancestry, working tree and remote reviewer head before pushing only the new QA pin. The exact candidate and tested worktree are recorded in each job.

The six shards use the candidate’s Playwright configuration. The complete unsharded discovery must equal the union of six observed reports, with no skipped, missing, retried or unexpectedly failing tests. A separate job repeats the new rest reactivation cases and prior mobile or asynchronous regression cases three times. Tests use synthetic records.

The benchmark compares the verified PR #14 commit `69c29e7b76f53762a2181df99f15268dea65ca7f` with the redesign using the same browser and machine. For each of three historical workout counts (40, 500, 1,000), each of the two builds runs 20 times, alternating order. The workflow retains raw samples, verified fixture hashes, browser and host details, percentiles and bundle sizes.

Look for `release-summary` in the workflow run. Review `tests.json`, `benchmark-redesign.json`, `benchmark-redesign.zh.md`, `build.sha256`, and `preview-observation.json`. The latter reports anonymous responses for the candidate-specific Vercel Preview homepage and worker. If `verified` is false, investigate the deployment status or use a separate permitted preview before sharing. A successful CI run alone does not assert anonymous preview availability.
