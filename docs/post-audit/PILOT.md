# Setline private pilot

**Use separate test records.** Keep your current installation as the training record until a recovery drill passes on the actual iPhone. The development preview has its own address. It may expire, require a sign-in or lose its storage. The previous audit score has not been recalculated.

## Before the first workout

1. On the installation containing your history, finish or pause any workout, allow pending saves to complete and close other tabs. Open **You → Settings → Data & Backup → Export backup**. Keep the dated JSON in a private Files folder. CSV cannot restore the app. JSON contains readable personal information.
2. Keep a second copy off the phone. Check that the file is accessible on another device. Where available, choose **Check a saved JSON against this device** and select that file. A match compares the saved records at that moment. It does not confirm later edits or delivery to iCloud. A different but valid file may be older.
3. For a fresh rehearsal, open the pilot link ending in `?pilot=1`. For an existing installation of this build use **You → Private pilot → Test a copy of my data**, or **Resume pilot**. If the preview is empty you can import a regular JSON into the pilot using **Restore a backup** during setup. Use synthetic data for the cloud preview if you prefer to keep your data on the original device.
4. Check for **Pilot · Report or exit** after onboarding and after every relaunch. Safari, Home Screen and different addresses can have separate stores. Opening a link with the pilot query selects it for that URL. Entering through You remembers pilot mode in that browser until exit. Both modes use space on the same origin. If space is tight, avoid duplicating a large history. Never clear site data to make room.
5. Load online first, then test reopening with airplane mode on. Tap **Pilot · Report or exit** to copy a note with screen and time. Nothing is sent. The note clears on reload. **Exit pilot** returns to regular records and keeps test records separate. There is no merge. This build rejects marked pilot backups in regular mode. Older builds may ignore that marker.

## Recovery and rollback

- After a saved workout Setline attempts to retain three full, read-back-checked copies in IndexedDB. They can disappear along with the primary data. Browser persistence is optional and may be denied. A failed local copy does not undo a successful workout save. Export after important settings changes, edited history or an interrupted workout as well. The workout reminder follows completions and can be snoozed for seven days.
- On the correct address and in the correct mode, export any newer records first. In **Data & Backup** choose **On-device recovery points → Review** or **Import backup**. Check the date, record counts and active workout. Restore replaces the entire destination, including settings. Close other tabs before confirming. Reopen, check the last session, plan and schedule, then export again.
- To reverse a restore, immediately choose **Export pre-restore safety copy** and import that JSON after review. Another restore can replace this fallback. An unreadable-data recovery file is for diagnosis only. If storage is full or the preview is stale, preserve the current records, reopen the preview and retry only after resolving the warning.
- To roll back the software, first exit the pilot and keep both exports separately. Keep the previous build at `ceee0b0` available in a separate checkout. Use the verified **regular pre-pilot** JSON if recovery is needed. Older builds may reject dated practice changes. Never overwrite newer workouts with an older backup without preserving them separately.

## Release gates

Test both iPhone Safari and the installed Home Screen app. Verify Files download, cancelled share, off-device access, restore into an empty pilot, screen lock during rest, a forced close while editing, offline start after caching, timer sound, numeric keyboard, enlarged text and VoiceOver. Simulate storage pressure or reinstall only in a disposable profile. No automatic off-device backup has been verified.

The [register](Setline-register.csv) covers all 60 original issues. The pilot revisited the ten partial items and the substitution regression. Priority remains iPhone recovery, then scheduling and verified exercise guidance. The calendar retains two recurring Berlin weekdays with dated exceptions through Saturday. To move one practice, cancel the old date and add the new one. Use the Sunday match calendar for Sundays. Trends require matching equipment and recorded effort. A plateau cue is a prompt to review recovery, never a diagnosis.

## Verification record

All test profiles were synthetic. Across staged runs 998 unit tests passed, followed by 78 focused checks after refinements. These counts overlap. Chromium passed 15 backup and trust checks and 33 workout, calendar and continuity checks. Seven targeted scenarios were rerun, including denied storage. The final bundle passed five Chromium pilot and timer checks, including recovery of four workouts after removing the primary record. TypeScript and the PWA build passed. Vite still warns about large chunks.

Three Linux WebKit pilot tests passed before the final paused-clock fix. The first run encountered a navigation error under simulated offline mode and a restore test timeout. The repeat used an isolated server that was shut down after caching and a longer timeout. The offline test confirmed direct requests failed before reopening. The closed-server test verifies cached operation on this engine only. A new Chromium test exposed the frozen countdown in an unclaimed paused workout. It passed after the clock fix. The QA archive includes the logs, including earlier failures, and screenshots.

**Disposition** — 51 fixed within tested scope, 9 partial. This is a private rehearsal candidate. Keep a verified external copy and parallel training record until the physical-device checks pass.
