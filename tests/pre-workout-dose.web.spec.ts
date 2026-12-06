import { expect, test } from '@playwright/test';
import { DEFAULT_PROFILE, ProfileSchema, SessionSchema } from '../src/domain.js';
import { createRecommendedMasterPlan, MasterProgramSettingsSchema } from '../src/volleyball-master-plan';
import { defaultReminderState } from '../src/reminders';

const storageKey = 'setline.gym.v1';
const cases = [
  { revision: '9', date: '2026-11-28', phase: 'normal', exercises: 11, sets: 29 },
  { revision: '9', date: '2026-11-28', phase: 'deload', exercises: 11, sets: 20 },
  { revision: '9', date: '2026-11-28', phase: 'evaluation', exercises: 10, sets: 19 },
  { revision: '13.1', date: '2026-11-28', phase: 'deload', exercises: 5, sets: 8 },
  { revision: '8.1', date: '2026-11-29', phase: 'deload', exercises: 7, sets: 10 },
] as const;

for (const { revision, date, phase, exercises, sets } of cases) {
  test(`V${revision} Lower B: ordinary preflight starts every previewed ${phase} exercise at its selected dose`, async ({ page }) => {
    const guidance = { impact: 'cleared', heavyLifting: 'cleared' };
    const masterProgram = MasterProgramSettingsSchema.parse({
      version: 1, revision, startDate: '2026-11-02', clearance: guidance, matchWeeks: [],
      ...(revision === '9'
        ? { calendarMatches: [{ date: '2026-11-29', scheduled: false }], periodizationMode: 'manual',
          trainingPhases: [{ startDate: date, endDate: date, phase }] }
        : { readiness: [{ date, status: 'green' }] }),
    });
    const profile = ProfileSchema.parse({
      ...structuredClone(DEFAULT_PROFILE), plan: createRecommendedMasterPlan(masterProgram), trainingGuidance: guidance,
      masterProgram, sessionDrafts: [],
    });
    const data = { schemaVersion: 1, profileVersion: 0, profile, sessions: [], activities: [], nutrition: [],
      reminders: defaultReminderState() };
    await page.clock.setFixedTime(new Date(`${date}T10:00:00Z`));
    await page.goto('/');
    await page.evaluate(({ key, data }) => localStorage.setItem(key, JSON.stringify(data)), { key: storageKey, data });
    await page.reload();
    await page.getByRole('tab', { name: 'Train', exact: true }).click();
    await page.getByRole('button', { name: 'View workout', exact: true }).click();
    const preview = page.getByRole('dialog', { name: 'Workout preview', exact: true });
    if (revision === '9') await preview.getByRole('button', { name: 'Recommended today', exact: true }).click();
    await expect(preview.locator('.plan-preview__summary')).toContainText(`${exercises} exercises · ${sets} sets`);
    const rows = preview.getByRole('list', { name: 'Scheduled exercises' }).getByRole('listitem');
    await expect(rows).toHaveCount(exercises);
    const expectedNames = await rows.locator('.plan-preview__exercise-copy strong').allTextContents();
    const expectedDoses = await rows.locator('.plan-preview__dose').allTextContents();

    await preview.getByRole('button', { name: /^Start (?:recommended )?workout$/ }).click();
    const check = page.getByRole('dialog', { name: 'Ready to Train?', exact: true });
    await check.getByRole('button', { name: 'Yes — fit to train', exact: true }).click();
    if (phase !== 'normal') {
      await expect(check.getByRole('button', { name: 'Keep previewed workout' })).toHaveAttribute('aria-pressed', 'true');
      await expect(check.getByRole('status', { name: 'Starting prescription' })).toContainText(`${exercises} exercises · ${sets} working sets`);
    }
    await check.getByRole('button', { name: 'Yes — already warmed up', exact: true }).click();
    await check.getByRole('button', { name: 'Start workout', exact: true }).click();
    await expect(check).toHaveCount(0);
    await page.reload();

    const saved = await page.evaluate(key => JSON.parse(localStorage.getItem(key)!), storageKey);
    expect(saved.sessions).toHaveLength(1);
    const active = SessionSchema.parse(saved.sessions[0].session);
    expect(active.status).toBe('active');
    expect(active.date).toBe(date);
    expect(active.programRevision).toBe(revision);
    expect(active.exercises.map(exercise => exercise.name)).toEqual(expectedNames);
    expect(active.exercises.reduce((total, exercise) => total + exercise.logs.length, 0)).toBe(sets);
    expect(active.exercises.map(exercise => {
      const rest = exercise.restRange ? `${exercise.restRange} rest` : exercise.rest ? `${exercise.rest} sec rest` : 'No timed rest';
      return `${exercise.logs.length} × ${exercise.target}${exercise.perSide ? ' / side' : ''}${exercise.defaultKg != null ? ` · ${exercise.defaultKg} kg` : ''} · ${rest}${exercise.targetRir != null ? ` · RIR ${exercise.targetRir}` : ''}`;
    })).toEqual(expectedDoses);
    expect(saved.profile.plan).toEqual(profile.plan);
    expect(saved.profile.masterProgram.trainingPhases).toEqual(profile.masterProgram!.trainingPhases);
    expect(saved.profile.trainingGuidance).toEqual(profile.trainingGuidance);
  });
}
