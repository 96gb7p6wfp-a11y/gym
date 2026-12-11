# PR #14 reviewer verification

The validation branch pins a product commit in `CANDIDATE_SHA`. Its GitHub Actions workflow runs only on pushes to this branch. Product checks use a separate checkout at that exact commit. The validation branch and its workflow are outside the product PR.

The six browser shards use the candidate's Playwright configuration, including its two workers per shard. Each runner records the list of tests discovered, exit code, test statuses and attempts, with one execution per selected case. A separate job runs the seven targeted regression cases ten times each. All inputs are synthetic. Job artifacts include failure traces when available.

The two benchmark jobs compare the fixed commit with the original PR #14 and the CI-only production main. Each pair uses one isolated Linux runner, the same browser binary and the same three deterministic fixtures as the previous audit. Fixture generation must reproduce the archived hashes before timing can start. The results include raw samples, browser/host details, number of attempts, median, nearest-rank p95, and raw and estimated gzip JavaScript sizes. Compare each pair within its own runner.

A passing run requires the unit/build job, all six browser shards, the targeted repetition job and both benchmark jobs to succeed. Merge and production deployment require the owner's separate decision.
