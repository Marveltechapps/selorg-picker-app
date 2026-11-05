import { firstSubmitGap } from '../src/utils/onboardingSubmit';
import { ApiError } from '../src/services/api/client';

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

const incomplete = (details: unknown, message = 'Complete face verification.') =>
  new ApiError(400, message, { success: false, error: { appCode: 'ONBOARDING_INCOMPLETE', message, details } }, 'ONBOARDING_INCOMPLETE');

describe('firstSubmitGap', () => {
  it('maps backend sections to wizard steps', () => {
    expect(firstSubmitGap(incomplete([{ step: 'face', wizardStep: 7, reason: 'Complete face verification.' }])))
      .toEqual({ step: 'face', wizardStep: 7, reason: 'Complete face verification.' });
    expect(firstSubmitGap(incomplete([{ step: 'kyc', reason: 'Upload your PAN card.' }]))?.wizardStep).toBe(6);
    expect(firstSubmitGap(incomplete([{ step: 'work', reason: 'Select your work location.' }]))?.wizardStep).toBe(3);
    expect(firstSubmitGap(incomplete([{ step: 'work', wizardStep: 2, reason: 'Choose a location type.' }])))
      .toEqual({ step: 'work', wizardStep: 2, reason: 'Choose a location type.' });
    expect(firstSubmitGap(incomplete([{ step: 'profile', reason: 'Complete your profile details.' }]))?.wizardStep).toBe(1);
    expect(firstSubmitGap(incomplete([{ step: 'bank', reason: 'Add your bank account details.' }])))
      .toEqual({ step: 'bank', wizardStep: 8, reason: 'Add your bank account details.' });
  });

  it('uses the first gap only', () => {
    const gap = firstSubmitGap(incomplete([
      { step: 'kyc', reason: 'Upload your Aadhaar card.' },
      { step: 'face', reason: 'Complete face verification.' },
    ]));
    expect(gap).toMatchObject({ step: 'kyc', reason: 'Upload your Aadhaar card.' });
  });

  it('ignores unknown (rider) sections and malformed details', () => {
    expect(firstSubmitGap(incomplete([{ step: 'vehicle', reason: 'x' }]))).toBeNull();
    expect(firstSubmitGap(incomplete(null))).toBeNull();
    expect(firstSubmitGap(new ApiError(400, 'x', undefined, 'ONBOARDING_INCOMPLETE'))).toBeNull();
  });
});
