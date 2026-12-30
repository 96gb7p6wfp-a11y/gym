import { expect, test } from '@playwright/test';
import { DEFAULT_PROFILE, SessionSchema, createSession } from '../src/domain.js';
import { findLibraryExercise, toPlanExercise } from '../src/exercise-library';
import { DEFAULT_TRAINING_PREFERENCES } from '../src/onboarding';
import { openSection } from './helpers/navigation';

const store = 'setline.gym.v1';
test('mobile replacement keeps the reduced prescription through reload and ignores old equipment loads', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-11-04T10:00:00Z') });
  const workout = { ...DEFAULT_PROFILE.plan[2], warmup: [], exercises: [{
    ...toPlanExercise(findLibraryExercise('hip-thrust-machine')!), defaultKg: 80, target: '6–8 reps', sets: 2, targetRir: 3, rest: 180,
  }] };
  const session = SessionSchema.parse({ ...createSession(workout, 2, '2026-11-04', DEFAULT_PROFILE, []),
    warmupStatus: 'elsewhere', coaching: { dose: 'lighter', eliteWeek: 3, flags: ['practice', 'short'] } });
  await page.goto('/');
  await page.evaluate(({ session, store, preferences }) => {
    const data = JSON.parse(localStorage.getItem(store)!);
    data.profile.trainingPreferences = preferences;
    data.sessions = [{ session, version: 1 }];
    localStorage.setItem(store, JSON.stringify(data));
  }, { session, store, preferences: DEFAULT_TRAINING_PREFERENCES });
  await page.reload();
  await openSection(page, 'Train');
  await page.getByRole('button', { name: 'Options for Hip Thrust Machine' }).tap();
  const replace = page.getByRole('button', { name: 'Replace exercise', exact: true });
  await replace.tap();
  const dialog = page.locator('.exercise-library-sheet');
  await expect(dialog.getByRole('button', { name: 'Select Barbell Hip Thrust', exact: true })).toContainText('Check availability');
  await dialog.getByRole('button', { name: 'Select Barbell Hip Thrust', exact: true }).tap();
  const review = dialog.getByRole('region', { name: 'Review replacement' });
  await expect(review).toContainText('Recovery limits kept');
  await expect(review.locator('strong')).toHaveText('2 × 6–8 reps · RIR 3 · 180s rest');
  await expect(review).toBeInViewport();
  await expect(replace).toBeInViewport();
  if (process.env.SWAP_EVIDENCE) await page.screenshot({path: process.env.SWAP_EVIDENCE + '/swap-review.png', scale:'css'});
  await replace.tap();
  await expect(dialog).toBeHidden();
  const saved = () => page.evaluate(key => JSON.parse(localStorage.getItem(key)!).sessions[0].session, store);
  await expect.poll(async () => (await saved()).exercises[0].name).toBe('Barbell Hip Thrust');
  await page.reload();
  expect((await saved()).exercises[0]).toMatchObject({ sets: 2, rest: 180, target: '6–8 reps', targetRir: 3,
    logs: [{ kg: null, done: false }, { kg: null, done: false }] });
});

test('batch selection, shorthand, custom identity, linked rest and effort editing on mobile', async ({ page }) => {
  await page.goto('/');
  await openSection(page, 'More');
  await page.getByRole('button', {name:'My workouts', exact:true}).tap();
  await page.getByRole('button', {name:'Create workout', exact:true}).tap();
  const builder = page.getByRole('dialog',{name:'Create workout', exact:true});
  await builder.getByLabel('Workout name', {exact:true}).fill('QA session');
  const library = page.locator('.exercise-library-sheet');
  await builder.getByRole('button',{name:'Add exercise', exact:true}).tap();
  await library.getByRole('button',{name:'Select multiple'}).tap();
  const search = library.getByRole('searchbox');
  await search.fill('db bench');
  await expect(library.locator('.exercise-library__select').first()).toHaveAccessibleName('Select Dumbbell Bench Press');
  await library.getByRole('button',{name:'Add Dumbbell Bench Press',exact:true}).tap();
  await search.fill('bb row');
  await library.getByRole('button',{name:'Add Barbell Row',exact:true}).tap();
  await library.getByRole('button',{name:'Add 2 exercises'}).tap();
  await builder.getByRole('button',{name:'Edit Dumbbell Bench Press'}).tap();
  await expect(builder.getByText('Starting weight · kg per hand')).toBeVisible();
  await builder.getByText('More options', {exact:true}).tap();
  await builder.getByLabel('Target RPE',{exact:true}).fill('10');
  await builder.getByLabel('Target RIR',{exact:true}).fill('4');
  await expect(builder.getByLabel('Target RPE',{exact:true})).toHaveValue('');
  await builder.getByRole('button',{name:/Pair with Barbell Row/}).tap();
  await builder.getByLabel('Rest after both · sec').fill('135');
  await builder.getByRole('button',{name:'Add exercise',exact:true}).tap();
  await search.fill('Zercher');
  await library.getByRole('button',{name:'Create “Zercher”'}).tap();
  await builder.getByRole('button',{name:'Save template',exact:true}).tap();
  await expect(builder).toBeHidden();
  const workout = await page.evaluate(key => JSON.parse(localStorage.getItem(key)!).profile.customWorkouts[0],store);
  expect(workout.minutes).toBeLessThan(45);
  expect(workout.exercises[0].targetRpe).toBeUndefined();
  expect(workout.exercises[0].targetRir).toBe(4);
  expect(workout.exercises[1].superset.restAfterRound).toBe(135);
  expect(workout.exercises[2].exerciseId).toMatch(/^custom-/);
});

test('builder splits top and back-off without adding volume or copying the top weight', async ({page}) => {
  await page.goto('/');
  await openSection(page, 'More');
  await page.getByRole('button', {name:'My workouts', exact:true}).tap();
  await page.getByRole('button', {name:'Create workout', exact:true}).tap();
  const builder = page.getByRole('dialog',{name:'Create workout', exact:true});
  await builder.getByLabel('Workout name', {exact:true}).fill('Strength');
  await builder.getByRole('button',{name:'Add exercise', exact:true}).tap();
  const library = page.locator('.exercise-library-sheet');
  await library.getByRole('searchbox').fill('db bench');
  await library.getByRole('button',{name:'Select Dumbbell Bench Press',exact:true}).tap();
  await page.getByRole('button',{name:'Add exercise',exact:true}).last().tap();
  const weight = builder.getByRole('textbox',{name:/starting weight/});
  await builder.getByLabel('Sets',{exact:true}).fill('4');
  await weight.fill('25');
  await builder.getByRole('button',{name:/Split into 1 top/}).tap();
  await expect(weight).toHaveValue('');
  await weight.fill('20');
  await builder.getByRole('button',{name:'Save template',exact:true}).tap();
  await expect(builder).toBeHidden();
  const workout = await page.evaluate(key => JSON.parse(localStorage.getItem(key)!).profile.customWorkouts[0],store);
  expect(workout.exercises).toMatchObject([{sets:1,seriesRole:'top',defaultKg:25},{sets:3,seriesRole:'back-off',defaultKg:20}]);
});
