import type { Dispatch } from 'react';
import type { Action } from '../store/actions';
import type { ObStep } from '../types';
import type { OnboardingStateDto } from '../types/api';
import { resolvePostAuthDestination, type PostAuthDestination } from '../services/api/mappers';
import { resetTo, resetToNested } from './navigationRef';

/**
 * Single post-auth router for OTP login and cold-start restore. The backend
 * onboarding state is the only input — stored tokens or local flags never grant Main.
 */
export function routeFromOnboardingState(
  dto: OnboardingStateDto | null | undefined,
  dispatch: Dispatch<Action>,
): PostAuthDestination {
  if (dto?.state) dispatch({ type: 'ob/statusFetched', dto });
  const dest = resolvePostAuthDestination({ dto });

  if (dest === 'Main') {
    resetTo('Main');
  } else if (dest === 'Bank') {
    dispatch({ type: 'ob/setStep', step: 8 });
    resetToNested('Onboarding', 'Wizard');
  } else if (dest === 'Onboarding') {
    const step = dto?.step;
    if (step && step >= 1 && step <= 8) dispatch({ type: 'ob/setStep', step: step as ObStep });
    resetToNested('Onboarding', 'Wizard');
  } else {
    resetToNested('Onboarding', 'Status');
  }
  return dest;
}
