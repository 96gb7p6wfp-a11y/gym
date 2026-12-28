# Setline mobile verification

The original baseline is 895112c. The tested implementation is 722a052 on development/post-audit. The issue register keeps the original priorities and screenshot IDs. The QA archive pairs these with the named development screenshots and test logs. All records were synthetic.

## Recommendation

Use a private pilot. The double-tap failure no longer reproduced, including a 90 ms same-point replay. The 22-category unweighted score rose from 5.5 to 7.0. Of 60 findings, 38 were fixed within the recorded scope and 22 remain partial. Seven P1 items still need work. See the register for the exact limits. No real data migration, deployment or merge was performed.

## Checks

The production build passed with a large-chunk warning. The unit suite passed 986 cases before the guide-scroll adjustment and pluralisation. Safety tests ran again after the adjustment. The final targeted Chromium run passed 43 cases. The full browser catalogue was outside this run.

Use Node 24, npm ci, npm run build and npm test. The browser cases run against the local production bundle with isolated storage.

```sh
PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH=/usr/bin/chromium npx playwright test --workers=2 tests/post-audit-logging.web.spec.ts tests/post-audit-swaps.web.spec.ts tests/athlete-calendar.web.spec.ts tests/workout-continuity.web.spec.ts tests/trust-prefill.web.spec.ts tests/v18-logging.web.spec.ts
```

The timing CSV compares three fresh profiles per version using 240 ms pauses and 100 ms per character. Values are median seconds with the observed range. Physical training, dates and rest intervals used a simulated clock. Chromium phone emulation cannot verify real Safari keyboard geometry, VoiceOver, sound, background eviction or device loss.

## Before general release

Repeat on a physical iPhone in Safari and installed mode. Rehearse a device-to-device backup restore with disposable profiles. Verify historical setup conventions when importing older logs. Test other match schedules and compare projected time with actual gym time. Keep a separate verified backup before using any development build.
