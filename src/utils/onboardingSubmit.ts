import type { ApiError } from '../services/api/client';

/** Picker wizard section the backend reports as incomplete on `POST /onboarding/submit`. */
export type SubmitGap = { step: 'profile' | 'work' | 'kyc' | 'face' | 'bank'; wizardStep: 1 | 2 | 3 | 6 | 7 | 8; reason: string };

const GAP_STEPS: Record<SubmitGap['step'], SubmitGap['wizardStep']> = { profile: 1, work: 3, kyc: 6, face: 7, bank: 8 };
const WIZARD_STEPS = new Set<SubmitGap['wizardStep']>([1, 2, 3, 6, 7, 8]);

/** First incomplete section from an ONBOARDING_INCOMPLETE response, or null when it isn't a Picker section. */
export function firstSubmitGap(error: ApiError): SubmitGap | null {
  const details = (error.body as { error?: { details?: unknown } } | undefined)?.error?.details;
  const first = Array.isArray(details) ? details[0] : null;
  const step = first && typeof first === 'object' ? (first as { step?: unknown }).step : null;
  if (typeof step !== 'string' || !(step in GAP_STEPS)) return null;
  const key = step as SubmitGap['step'];
  const reported = Number(first && typeof first === 'object' ? (first as { wizardStep?: unknown }).wizardStep : NaN);
  const wizardStep = WIZARD_STEPS.has(reported as SubmitGap['wizardStep'])
    ? (reported as SubmitGap['wizardStep'])
    : GAP_STEPS[key];
  const reason = String((first as { reason?: unknown }).reason || error.message || '');
  return { step: key, wizardStep, reason };
}
