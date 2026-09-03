import { useCallback } from 'react';
import { useStore } from '../store/AppStore';
import { computeFieldError } from '../utils/validators';
import { navigate, resetTo } from '../navigation/navigationRef';
import { onboardingApi } from '../services/api/onboardingApi';
import type { ObFormSection } from '../store/actions';
import type { FieldValidationOpts, LocationType, StatusGate } from '../types';

const FIELD_SPECS: Record<ObFormSection, [string, FieldValidationOpts][]> = {
  obProfile: [['name', { req: true }], ['dob', { req: true }]],
  obKyc: [['aadhaar', { req: true, aadhaar: true }], ['pan', { req: true, pan: true }]],
  obBank: [['holder', { req: true }], ['bank', { req: true }], ['acc', { req: true }], ['ifsc', { req: true }]],
};
const SEC_KEY = { obProfile: 'profile', obKyc: 'kyc', obBank: 'bank' } as const;

export function useOnboarding() {
  const { state, dispatch } = useStore();
  const ob = state.onboarding;

  const errorsFor = (section: ObFormSection) => {
    const attempted = state.profile.attempts[section];
    const data = ob[SEC_KEY[section]] as unknown as Record<string, string>;
    const out: Record<string, string> = {};
    for (const [k, opts] of FIELD_SPECS[section]) {
      out[k] = attempted ? computeFieldError(data[k], opts) : '';
    }
    return out;
  };

  const gate = (section: ObFormSection): boolean => {
    const data = ob[SEC_KEY[section]] as unknown as Record<string, string>;
    const ok = FIELD_SPECS[section].every(([k, opts]) => !computeFieldError(data[k], opts));
    if (!ok) {
      dispatch({ type: 'profile/setAttempt', section, value: true });
      dispatch({ type: 'ui/setToast', value: 'Please fix the highlighted fields' });
    }
    return ok;
  };

  const next = useCallback(async () => {
    const step = ob.step;
    if (step === 1 && !gate('obProfile')) return;
    if (step === 2 && !ob.locType) return void dispatch({ type: 'ui/setToast', value: 'Choose a location type' });
    if (step === 3 && !ob.location) return void dispatch({ type: 'ui/setToast', value: 'Select your work location' });
    if (step === 4 && !ob.shift) return void dispatch({ type: 'ui/setToast', value: 'Select a shift' });
    if (step === 5 && !ob.trainDone.every(Boolean))
      return void dispatch({ type: 'ui/setToast', value: 'Complete all training modules' });
    if (step === 6 && !gate('obKyc')) return;
    if (step === 7) {
      if (!ob.faceDone) return void dispatch({ type: 'ui/setToast', value: 'Complete face verification' });
      await onboardingApi.submitForReview();
      navigate('Onboarding', { screen: 'Status' });
      return;
    }
    if (step === 8) {
      if (!gate('obBank')) return;
      await onboardingApi.complete();
      dispatch({ type: 'ui/setToast', value: 'Onboarding complete · welcome aboard!' });
      resetTo('Main');
      return;
    }
    dispatch({ type: 'ob/setStep', step: step + 1 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ob, dispatch]);

  const back = useCallback(() => {
    const step = ob.step;
    if (step === 8) return navigate('Onboarding', { screen: 'Status' });
    if (step > 1) return dispatch({ type: 'ob/setStep', step: step - 1 });
    navigate('Auth', { screen: 'Otp' });
  }, [ob.step, dispatch]);

  const continueLabel = ob.step === 7 ? 'Submit for review' : ob.step === 8 ? 'Finish & enter app' : 'Continue';
  const backLabel = ob.step === 1 ? 'Back to OTP' : ob.step === 8 ? 'Back to status' : 'Back';

  // 5-node tracker phase
  const phase = ob.step <= 1 ? 1 : ob.step <= 4 ? 2 : ob.step <= 5 ? 3 : ob.step <= 7 ? 4 : 5;

  const requestMgrOtp = useCallback(async () => {
    await onboardingApi.requestManagerOtp();
    dispatch({ type: 'ob/setMgrSent', value: true });
    dispatch({ type: 'ui/setToast', value: 'OTP sent to your hub manager' });
  }, [dispatch]);

  const confirmCollect = useCallback(async () => {
    if (!/^\d{4}$/.test(ob.mgrOtp)) return void dispatch({ type: 'ui/setToast', value: 'Enter the 4-digit manager OTP' });
    if (!ob.deviceAck) return void dispatch({ type: 'ui/setToast', value: 'Confirm device receipt' });
    await onboardingApi.confirmDeviceCollection({ otp: ob.mgrOtp });
    dispatch({ type: 'ui/closeCollectSheet' });
    dispatch({ type: 'ob/setDeviceCollected', value: true });
    dispatch({ type: 'ui/setToast', value: 'Device collected · HHD-2231 assigned' });
  }, [ob.mgrOtp, ob.deviceAck, dispatch]);

  const approvedContinue = useCallback(() => {
    dispatch({ type: 'ob/setStep', step: 8 });
    dispatch({ type: 'ob/setGate', value: 'review' });
    navigate('Onboarding', { screen: 'Wizard' });
  }, [dispatch]);

  return {
    ...ob,
    phase,
    continueLabel,
    backLabel,
    errorsFor,
    setField: (section: ObFormSection, key: string, value: string) =>
      dispatch({ type: 'ob/setField', section, key, value }),
    setLocType: (value: LocationType) => dispatch({ type: 'ob/setLocType', value }),
    setLocation: (value: string) => dispatch({ type: 'ob/setLocation', value }),
    setShift: (value: string) => dispatch({ type: 'ob/setShift', value }),
    trainToggle: (index: number) => dispatch({ type: 'ob/toggleTrain', index }),
    setFaceDone: (value: boolean) => dispatch({ type: 'ob/setFaceDone', value }),
    setGate: (value: StatusGate) => dispatch({ type: 'ob/setGate', value }),
    setMgrOtp: (value: string) => dispatch({ type: 'ob/setMgrOtp', value }),
    toggleDeviceAck: () => dispatch({ type: 'ob/toggleDeviceAck' }),
    next,
    back,
    requestMgrOtp,
    confirmCollect,
    approvedContinue,
    upload: () => dispatch({ type: 'ui/setToast', value: 'Document uploaded (demo)' }),
  };
}
