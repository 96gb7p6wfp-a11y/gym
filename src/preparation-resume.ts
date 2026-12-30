import { scoped } from './pilot.ts';
import { z } from 'zod';
import { ProfileSchema, SessionSchema } from './domain.js';

const key = scoped('setline.preparing.v1');
const pending = z.object({
  version: z.number().int().nonnegative(),
  draft: ProfileSchema.shape.sessionDrafts.unwrap().innerType().element,
  context: z.object({
    date: z.string(), slot: z.enum(['main', 'extra']), day: z.number().int().min(0).max(6),
    scheduleKey: z.string().optional(), coaching: SessionSchema.innerType().shape.coaching,
    guidanceAtPreparation: ProfileSchema.shape.trainingGuidance, transient: z.literal(true),
    protectedDraft: z.boolean().optional(),
  }),
}).refine(({ draft, context }) => context.date === draft.date && context.slot === draft.slot);
type Preparation = z.infer<typeof pending>;

/** A transient choice belongs to this tab, never to the saved programme.
 * The application checks profile version, schedule, symptoms & guidance again. */
export function readPreparation(): Preparation | null {
  try { return pending.parse(JSON.parse(sessionStorage.getItem(key) ?? 'null')); }
  catch { return null; }
}
export function rememberPreparation(value: Preparation | null) {
  try {
    if (value) sessionStorage.setItem(key, JSON.stringify(pending.parse(value)));
    else sessionStorage.removeItem(key);
    return true;
  } catch { return false; }
}
