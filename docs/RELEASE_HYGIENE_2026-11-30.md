# Setline release baseline · 30 November 2026

The release-hygiene PR adds one GitHub Actions job. It runs the lockfile install, TypeScript and unit tests on pull requests targeting `main` and on pushes to `main`. It uses Node 24, commit-pinned actions and read-only repository access. Build and browser tests remain separate release checks. Branch protection and required checks are owner settings.

## Which version is live?

| Surface | Evidence |
| --- | --- |
| GitHub `main` | `693265cc96c00f198700c43634bdba8e001d3366`, 82 commits, merge of #10. Setline V18 with Volleyball Performance Plan V9. |
| Existing production domain | An HTTP 200 read of the app and its service worker returned `index-C0CrPNNa.js`, `index-CNSLksXh.css` and `setline-pwa-0c12b755da157bd1ac30`. A clean local build of `main` reproduced all three. The latest successful `Production – gym-kveq` record pointed to the same SHA. |
| Combined #12 and #13 | Reproduced cache `setline-pwa-410ad7e24b73a8908860`. |
| Native-experience candidate #14 | Open at `0f90445055b01433bd0fb100fed25f5863e0487b`. Its recorded build uses `setline-pwa-97c7ccee3df79a773bac`. Four Vercel preview statuses were green. |

The production fingerprint identifies the files served by the domain. An installed phone can still be serving an older cache. All local tests in this review used synthetic data and a localhost origin. [Live service worker](https://gym-kveq.vercel.app/service-worker.js) · [Production deployment status](https://api.github.com/repos/96gb7p6wfp-a11y/gym/deployments/7713909608/statuses)

## Open work at the start of this review

The remote had 15 branches and six open PRs. The restored workspace was initially on an older V16 commit. The hygiene branch starts at the fetched `origin/main`. Neither the advertised `claude/audit-20261122` ref nor its capacity module, tests or audit report were present on `main` or #14. A private or unpublished audit branch still needs a separate comparison if it becomes available.

| PR | Head | Disposition for the owner |
| --- | --- | --- |
| [#1](https://github.com/96gb7p6wfp-a11y/gym/pull/1) | `57d2ef6`, conflicting, 54 behind main | Later code covers export, share cancellation and domain portability. Retain the link to the unique historical product audit. Its full CI workflow has a 25-minute ceiling. The hygiene PR implements only the two requested checks. |
| [#5](https://github.com/96gb7p6wfp-a11y/gym/pull/5) | `8c64c2b`, draft, conflicting, 43 behind | Main already carries eligible set values forward. #12 adds durable editing and continuity. The older fixed safety banner differs from the later prescription summary and preflight explanation. No separate merge is needed for autofill. |
| [#11](https://github.com/96gb7p6wfp-a11y/gym/pull/11) | `ff31ef1`, draft | A trial merge with #12 conflicts in `src/PreWorkoutCheck.tsx` and `tests/pre-workout-premium.web.spec.ts`. Main's “Not quite” selects `poor` immediately. Prefer #12's explicit original, lighter, recovery and rest choices, with its medical guards. |
| [#12](https://github.com/96gb7p6wfp-a11y/gym/pull/12) | `8e5f30d` | Durable logging and preflight choices. Its exact head is an ancestor of #14. |
| [#13](https://github.com/96gb7p6wfp-a11y/gym/pull/13) | `98824e2`, draft | Offline launch and iPhone touch behavior. Its exact head is an ancestor of #14. |
| [#14](https://github.com/96gb7p6wfp-a11y/gym/pull/14) | `0f90445`, reviewable | Contains both heads and subsequent fixes, including persisting set completion before showing success and keeping the All Sets touch target steady while its guide loads. Review this candidate once. |

**Release order.** The owner can review CI independently. For the product changes, prefer #14 as the single integration candidate. If the owner chooses to split the product release instead, apply #13 then #12, port #14's subsequent integrity fixes and repeat release validation on the resulting head. The verified bare pair alone lacks those fixes. Review a subsequently supplied audit branch against the selected candidate before stacking it. No existing PR requires closing as part of this change.

## Checks reproduced

| Tree | TypeScript | Unit | Production build | Chromium |
| --- | --- | --- | --- | --- |
| CI branch, identical app and test sources to `693265c` | Pass | 831 passed | Pass | Full `npm run test:web` suite, 457 passed in 38.0 minutes, 2 workers, zero retries |
| Exact #13 + #12 tree `6597a762b76ea43f9d6f6a70859f2e0151e64d9e` | Pass | 866 passed | Pass | 127 passed in 11.7 minutes, 19 files, 2 workers, zero retries |
| #14 evidence recorded 18 November | Pass | 900 passed | Pass | 516 passed in one run. Checked against the committed record, not rerun in this task. |

The bare pair changes disjoint paths (37 in #12, five in #13). We merged #13 then #12 in a detached worktree. Its tree hash equals the #14 integration commit `2403ac6^{tree}`, which took #12 then #13. The 127 cases include all 26 new #12 cases and every case in its five other changed browser files (63 total across nine). Ten additional files contribute 64 network, offline or related regression cases. #13's service-worker changes also have two unit specs. The existing Vite large-chunk advisory appeared on both builds. [#14 validation record](https://github.com/96gb7p6wfp-a11y/gym/blob/0f90445055b01433bd0fb100fed25f5863e0487b/docs/NATIVE_VALIDATION.json)

To reproduce the pair in a **new detached worktree** with the repository objects fetched, run:

```bash
git worktree add --detach ../setline-pair 693265cc
cd ../setline-pair
git merge --no-ff --no-edit 98824e2
git merge --no-ff --no-edit 8e5f30d
git rev-parse 'HEAD^{tree}' '2403ac6^{tree}'
npm ci
npm run typecheck
npm test
npm run build
CI=1 PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH=/usr/bin/chromium npm run test:web -- \
  tests/{coach-planning,exercise-media,exercise-precision,master-program,pre-workout-choice,pre-workout-premium,premium-performance,pwa-update,schedule,training-journey,trust-prefill,trust-workout-lifecycle,v14-performance,v16-quicklog,v18-logging,v9-logging,v9-metrics,v9-upgrade-preview,workout-continuity}.web.spec.ts
```

The brace expansion in the final command requires Bash. The local environment used Node 24.19.0, npm 11.9.0 and Linux Chromium 151.0.7922.173. The project uses synthetic browser storage, Europe/Berlin dates and an iPhone user agent. Both browser commands exited zero with no skipped or failed cases. On the hygiene branch the full run covered offline completion, saved plans, restore, edits, rest timers and the ten-activation set regression. The hosted PR job also ran `npm ci`, typecheck and all unit tests successfully. [Initial hosted run](https://github.com/96gb7p6wfp-a11y/gym/actions/runs/46453016929)

## Audit findings carried forward

- **Storage and save cost.** Main validates and serializes the primary `setline.gym.v1` blob. #14 reuses exact validated bytes and checks for intervening writes, but it still serializes the full store. The final read/write is not an atomic transaction across tabs. Continuity can still re-read the blob when a receipt or timer needs to be saved. The audit's projected workout capacity and eviction timeline are not verified limits for an individual iPhone. No capacity probe wrote data. [Main storage](https://github.com/96gb7p6wfp-a11y/gym/blob/693265c/src/storage.ts#L194-L206) · [Candidate storage](https://github.com/96gb7p6wfp-a11y/gym/blob/0f90445/src/storage.ts#L188-L231)
- **Performance and offline.** #14 already measured cached navigation with a hanging network and substantial history. Its 10,000-set benchmark and the audit's 40/500-workout CPU-throttled benchmark have different inputs. The latter and a 2,000-workout storage migration remain unverified. This CI change makes no application performance claim. [Benchmark methods, measurements and limitations](https://github.com/96gb7p6wfp-a11y/gym/blob/0f90445/docs/NATIVE_BENCHMARKS.md)
- **Accessibility and layout.** Source confirms the “Complete set” / “Use previous” controls have divergent accessible names, the tablist lacks a navigation landmark, and the floating rest control is outside the main landmark. The audit's 16-screen axe counts and rest-pill overlap require a fresh UI run on the chosen release candidate. The CI change has no visual diff. [Focus controls](https://github.com/96gb7p6wfp-a11y/gym/blob/0f90445/src/FocusedWorkout.tsx#L432) · [Main navigation](https://github.com/96gb7p6wfp-a11y/gym/blob/0f90445/src/components/design.tsx#L66)
- **Ready and preflight.** #14 still uses the Ready intent gate against repeated taps. Completing an eligible preceding set carries the values forward. Ready arms the next completion. The preflight still asks two questions and preserves explicit choices when unwell. Redesigning either interaction is an owner decision. [Ready handling](https://github.com/96gb7p6wfp-a11y/gym/blob/0f90445/src/FocusedWorkout.tsx#L258) · [Preflight choices](https://github.com/96gb7p6wfp-a11y/gym/blob/0f90445/src/PreWorkoutCheck.tsx#L50)

## Review and rollback

The PR changes workflow configuration and this evidence record. The runtime, schema, backup format, primary key, training prescriptions and service worker match main. Rolling back an accepted hygiene PR means reverting its workflow and documentation. It requires no app reinstall, storage operation or backup import. If the owner later makes the job required, remove the corresponding branch rule before retiring the job. Real iPhone Safari, standalone cold launch, VoiceOver, keyboard placement and locked-screen sound remain device checks for a product release.

## Next owner checkpoints

1. Review the hygiene check and #14's release candidate. Decide separately whether to require the hosted check on `main`. The branch currently reports no protection or required contexts.
2. Once the product baseline is selected, compare any unpublished capacity changes, then qualify the storage work on an isolated, default-off branch. Require a verified recovery copy, exact record equality and old-client, two-tab, interrupted-write and restore tests before activation.
3. Reproduce the accessible-name and landmark issues on that baseline. Preserve visible labels and the completion intent gate while repairing names and landmarks.
4. Verify and fix rest controls covering inputs across narrow widths, both appearances and reduced motion. Check actual hit targets before and after.
5. Decide on the Ready gate and pre-workout questions using one-handed device trials. Preserve duplicate-tap and medical guardrails. Profile the remaining cold-start/large-history costs before more code splitting.
