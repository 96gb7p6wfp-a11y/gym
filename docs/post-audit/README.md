# Setline • Mobile audit follow-up

[Current private pilot, backup and rollback guide](PILOT.md). The scores and counts below describe the preceding audit.

**7.4/10 · Private pilot only.** The 22 equally weighted category scores average 7.41, up from 6.95 at f29bacf and 5.55 originally. These are product judgments. A 5 means serviceable, 7 competitive, 9 industry-leading and 10 exceptional. The competitor columns retain the original audit evidence and unknowns. No competitor total was inferred from sparse ratings.

We revisited all 22 partial findings on development/post-audit. The tested implementation is 26dcb00. Twelve passed their original user task. The [register](Setline-register.csv) now lists 50 fixed within scope and 10 partial across the original 60. The other 38 statuses are carried forward. The [matrix](Setline-rescore.csv) gives category rationales. All test records were synthetic.

## What changed in use

From Today, a warmed-up lifter started a routine, entered 35 kg, completed two sets of eight before rest expired and opened replacement search. This went from **10 to 6 taps** plus two digits in both versions. Median scripted time fell from **3.403 to 2.422 seconds**. Cumulative vertical page movement fell from **182 to 4 CSS px**, including automatic scrolling. All six timed profiles saved both sets correctly. [Task timings and ranges](Setline-timings.csv) show weight entry alone was essentially unchanged.

The same script used three new profiles per build, Chromium touch at 390 × 844, Berlin time, a 200 ms pause per tap and 85 ms per typed digit. Totals are medians of per-run task sums. Physical work, onboarding, selector review, between-task capture time and actual rest are excluded. Results measure the scripted path. Human thinking time, real touch accuracy and gym speed remain unmeasured.

[Hevy](https://www.hevyapp.com/use-cases/workout-logger/) shows [previous performance next to logging](https://www.hevyapp.com/features/track-exercises/). [Strong](https://help.strongapp.io/article/229-my-first-workout) documents direct set editing and completion with [automatic rest](https://help.strongapp.io/article/231-rest-timer). Setline can match a one-tap completion for a ready row or an eligible repeat. The coached path still asks more questions and has more competing actions. I would choose Setline for the school and volleyball adjustments, and Hevy or Strong for simple logging. Competitor flows were compared from documentation. There were no timed competitor installs.

## Five simulated profiles

| Scenario | Browser observation | Remaining friction |
|---|---|---|
| First gym visit | Fresh onboarding, warm-up, 2,001 kg rejected, 35 kg corrected, chest press occupied, “db bench” substitution reviewed and nine sets saved. The longer rest reduced two sets to one. | The original menu also works. A newcomer may overlook the faster swap icon. |
| Volleyball | Poor sleep, hard PE and 30 minutes reduced an 11-set deload to six working sets with no planned jumps. A timed drill, Quick Log at 320 × 568, finish and Progress worked. | Seven taps to reach quick warm-up with those flags. First loads still need calibration. |
| Returning lifter | A 90 ms double tap logged one set. A 25 kg warm-up stayed separate. A 600 kg outlier prompted review. Edited 55 kg, 3 RIR and corrected form survived offline reopen. Skip, restore, add and save passed. | Saved rest needs explicit takeover. A confirmed outlier can still affect coaching. |
| Student | The same build-week day at 30, 45 and 60 minutes produced 9, 15 and 17 sets. Estimated durations were 30, 43 and 49 minutes. All three prescriptions survived reload with no horizontal overflow. | Real queues and longer rests can exceed estimates. |
| Switcher | A synthetic Strong CSV defaulted to unknown. Selecting pair totals previewed 25 and 22.5 kg per hand. Import then undo preserved the original profile. | Mixed conventions cannot be inferred. A full restore still needs JSON. |

The timed path and exploratory runs used isolated browsers during this change set. Simulations include first-use flows and seeded history. No unfamiliar people were recruited. The separate recording of the beginner session used the visible options menu. The timed path used direct replacement. During retesting we found an immediate restore tap being suppressed after skipping, an empty recovery preview and clipped import text. These were corrected and checked again.

## Priorities before a wider release

1. **S12 · P1** Test recovery after a lost phone. The optional folder writer makes separate unencrypted, read-back-verified copies on compatible browsers in the current tab. The browser test substituted a sandbox directory for the OS picker. iPhone users still need a separately stored JSON backup. External sync is unverified.
2. **S09 · P1** Broaden recurring schedules beyond two Berlin weekdays. Independent hours, PE, exam weeks, missed gym, cancelled practice and extra matches work within this model. A miss adds no training debt. PE start is informational and Sunday uses the existing match calendar.
3. **S16 · P1** Extend reviewed demonstrations. Built-in diagrams and written cues still leave gaps in motion, tempo and exercise coverage.
4. **S35, S43, S44 · P2** Reduce the separate All sets editor, guarded extra taps and rest takeover friction. **S49, S51 · P2** Improve next-session guidance and machine identity. **S56, S60 · P3** Check enlarged text and shorten the lower workout page.

## Verification

Node 24. Install with npm ci, then run npm run build and npm test. The build passed with a large-chunk warning. The full unit suite passed 992 tests. The targeted browser run covered 67 tests, followed by two transfer checks after the import wording change, including one repeated backup test. The complete historical browser catalogue was outside this run.

```sh
PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH=/usr/bin/chromium npx playwright test --workers=2 tests/{athlete-calendar,post-audit-logging,post-audit-swaps,post-audit-backup,trust-prefill,elite,exercise-media,exercise-library-guides,workout-continuity,v18-logging}.web.spec.ts
```

On physical iPhone Safari and the installed PWA, verify keyboard overlap and decimal entry, large text, VoiceOver order and announcements, background audio and timer recovery after screen lock, storage eviction, OS file permissions and a second-device restore. Test actual one-handed use, practice rescheduling and adherence in a multiweek pilot before general release.
