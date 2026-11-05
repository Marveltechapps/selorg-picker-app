import { resolvePostAuthDestination } from '../src/services/api/mappers';

describe('resolvePostAuthDestination', () => {
  it('sends approved users with complete setup to Home', () => {
    expect(resolvePostAuthDestination({ dto: { state: 'ACTIVE', nextAction: 'enter_app' } })).toBe('Main');
  });

  it('treats lowercase active with complete setup as Home', () => {
    expect(resolvePostAuthDestination({ dto: { state: 'active' as never, nextAction: 'enter_app' } })).toBe('Main');
  });

  it('sends an approved account to Home even when bank details are still missing', () => {
    expect(
      resolvePostAuthDestination({ dto: { state: 'ACTIVE', nextAction: 'bank_details', bankDetailsComplete: false } }),
    ).toBe('Main');
  });

  it('sends ACTIVE accounts to Home when the backend gives no nextAction', () => {
    expect(resolvePostAuthDestination({ dto: { state: 'ACTIVE' } })).toBe('Main');
  });

  it('sends new users to onboarding', () => {
    expect(resolvePostAuthDestination({ dto: { state: 'ONBOARDING' } })).toBe('Onboarding');
  });

  it('resumes incomplete onboarding (e.g. bank missing) instead of Status', () => {
    expect(
      resolvePostAuthDestination({
        dto: { state: 'ONBOARDING', step: 8, submittedForReviewAt: null, onboardingComplete: false },
      }),
    ).toBe('Onboarding');
  });

  it('sends complete, submitted applications to the pending Status screen', () => {
    expect(
      resolvePostAuthDestination({ dto: { state: 'ONBOARDING', submittedForReviewAt: '2026-09-15T00:00:00.000Z', onboardingComplete: true } }),
    ).toBe('Status');
  });

  it('resumes the wizard when the backend says registration is not complete', () => {
    expect(
      resolvePostAuthDestination({
        dto: {
          state: 'ONBOARDING',
          step: 7,
          submittedForReviewAt: '2026-09-15T00:00:00.000Z',
          onboardingComplete: false,
        },
      }),
    ).toBe('Onboarding');
  });

  it('never fail-opens to Home when the onboarding state cannot be loaded', () => {
    expect(resolvePostAuthDestination({ dto: null })).toBe('Status');
  });

  it('routes restricted accounts to Status', () => {
    expect(resolvePostAuthDestination({ dto: { state: 'SUSPENDED' } })).toBe('Status');
    expect(resolvePostAuthDestination({ dto: { state: 'DOCS_REQUIRED' as never } })).toBe('Status');
  });
});
