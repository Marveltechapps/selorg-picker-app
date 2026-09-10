import { useCallback } from 'react';
import { useStore } from '../store/AppStore';
import { computeFieldError } from '../utils/validators';
import { navigate, resetTo } from '../navigation/navigationRef';
import { onboardingApi } from '../services/api/onboardingApi';
import { ApiError } from '../services/api/client';
import { toIsoDob } from '../services/api/mappers';
import type { ObFormSection } from '../store/actions';
import type { FieldValidationOpts, LocationType } from '../types';

const FIELD_SPECS: Record<ObFormSection, [string, FieldValidationOpts][]> = {
  obProfile: [['name', { req: true }], ['dob', { req: true }]],
  obKyc: [['aadhaar', { req: true, aadhaar: true }], ['pan', { req: true, pan: true }]],
  obBank: [['holder', { req: true }], ['bank', { req: true }], ['acc', { req: true }], ['ifsc', { req: true }]],
};
const SEC_KEY = { obProfile: 'profile', obKyc: 'kyc', obBank: 'bank' } as const;

export function useOnboarding() {
  const { state, dispatch } = useStore();
  const ob = state.onboarding;

  const toastErr = useCallback((e: unknown, fallback: string) => {
    dispatch({ type: 'ui/setToast', value: e instanceof ApiError ? e.message : fallback });
  }, [dispatch]);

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
    try {
      if (step === 1) {
        if (!gate('obProfile')) return;
        await onboardingApi.submitProfile({
          name: ob.profile.name,
          dob: toIsoDob(ob.profile.dob),
          gender: ob.profile.gender,
        });
      } else if (step === 2) {
        if (!ob.locType) return void dispatch({ type: 'ui/setToast', value: 'Choose a location type' });
        await onboardingApi.submitLocationType(ob.locType);
      } else if (step === 3) {
        if (!ob.location) return void dispatch({ type: 'ui/setToast', value: 'Select your work location' });
        await onboardingApi.setWorkLocation(ob.location);
        await onboardingApi.registerAtDarkStore({ hubId: ob.location }).catch(() => undefined);
      } else if (step === 4) {
        if (!ob.shift) return void dispatch({ type: 'ui/setToast', value: 'Select a shift' });
        await onboardingApi.selectShift(ob.shift);
      } else if (step === 5) {
        if (!ob.trainDone.every(Boolean)) {
          return void dispatch({ type: 'ui/setToast', value: 'Complete all training modules' });
        }
      } else if (step === 6) {
        if (!gate('obKyc')) return;
        await onboardingApi.submitKyc({
          aadhaar: ob.kyc.aadhaar.replace(/\s/g, ''),
          pan: ob.kyc.pan.toUpperCase(),
        });
      } else if (step === 7) {
        if (!ob.faceDone) return void dispatch({ type: 'ui/setToast', value: 'Complete face verification' });
        await onboardingApi.submitForReview({});
        dispatch({
          type: 'ob/statusFetched',
          dto: { state: 'ONBOARDING', submittedForReviewAt: new Date().toISOString() },
        });
        navigate('Onboarding', { screen: 'Status' });
        return;
      } else if (step === 8) {
        if (!gate('obBank')) return;
        await onboardingApi.complete({
          holder: ob.bank.holder,
          bank: ob.bank.bank,
          acc: ob.bank.acc,
          ifsc: ob.bank.ifsc,
        });
        dispatch({ type: 'ui/setToast', value: 'Onboarding complete · welcome aboard!' });
        resetTo('Main');
        return;
      }
      dispatch({ type: 'ob/setStep', step: (step + 1) as typeof step });
    } catch (e) {
      toastErr(e, 'Could not save this step');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ob, dispatch]);

  const back = useCallback(() => {
    const step = ob.step;
    if (step === 8) return navigate('Onboarding', { screen: 'Status' });
    if (step > 1) return dispatch({ type: 'ob/setStep', step: (step - 1) as typeof step });
    navigate('Auth', { screen: 'Otp' });
  }, [ob.step, dispatch]);

  const continueLabel = ob.step === 7 ? 'Submit for review' : ob.step === 8 ? 'Finish & enter app' : 'Continue';
  const backLabel = ob.step === 1 ? 'Back to OTP' : ob.step === 8 ? 'Back to status' : 'Back';
  const phase = ob.step <= 1 ? 1 : ob.step <= 4 ? 2 : ob.step <= 5 ? 3 : ob.step <= 7 ? 4 : 5;

  const refreshStatus = useCallback(async (opts?: { silent?: boolean }) => {
    if (!opts?.silent) {
      dispatch({ type: 'ob/statusLoading' });
    }
    try {
      const st = await onboardingApi.getState();
      dispatch({ type: 'ob/statusFetched', dto: st });
      return true;
    } catch (e) {
      const message = e instanceof ApiError ? e.message : 'Could not refresh status';
      dispatch({ type: 'ob/statusFailed', error: message });
      if (opts?.silent) toastErr(e, 'Could not refresh status');
      return false;
    }
  }, [dispatch, toastErr]);

  const requestMgrOtp = useCallback(async () => {
    try {
      await onboardingApi.requestManagerOtp();
      dispatch({ type: 'ob/setMgrSent', value: true });
      dispatch({ type: 'ui/setToast', value: 'OTP sent to your hub manager' });
    } catch (e) {
      toastErr(e, 'Failed to send manager OTP');
    }
  }, [dispatch, toastErr]);

  const confirmCollect = useCallback(async () => {
    if (!/^\d{4}$/.test(ob.mgrOtp)) return void dispatch({ type: 'ui/setToast', value: 'Enter the 4-digit manager OTP' });
    if (!ob.deviceAck) return void dispatch({ type: 'ui/setToast', value: 'Confirm device receipt' });
    try {
      const res = await onboardingApi.confirmDeviceCollection({ otp: ob.mgrOtp });
      dispatch({ type: 'ui/closeCollectSheet' });
      dispatch({ type: 'ob/setDeviceCollected', value: true });
      dispatch({
        type: 'ui/setToast',
        value: `Device collected · ${res.deviceId || 'HHD'} assigned`,
      });
      await refreshStatus({ silent: true });
      // Always land on Home after a successful handover — StatusGate used to stay put.
      resetTo('Main');
    } catch (e) {
      toastErr(e, 'Device collection failed');
    }
  }, [ob.mgrOtp, ob.deviceAck, dispatch, toastErr, refreshStatus]);

  const approvedContinue = useCallback(() => {
    const next = ob.application?.nextAction;
    if (next === 'collect_device') {
      dispatch({ type: 'ui/openCollectSheet' });
      return;
    }
    if (next === 'enter_app') {
      resetTo('Main');
      return;
    }
    dispatch({ type: 'ob/setStep', step: 8 });
    navigate('Onboarding', { screen: 'Wizard' });
  }, [dispatch, ob.application?.nextAction]);

  const markLocalApproved = useCallback(() => {
    dispatch({ type: 'ob/setGate', value: 'approved' });
  }, [dispatch]);

  const reapply = useCallback(() => {
    dispatch({ type: 'ob/setStep', step: 6 });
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
    setMgrOtp: (value: string) => dispatch({ type: 'ob/setMgrOtp', value }),
    toggleDeviceAck: () => dispatch({ type: 'ob/toggleDeviceAck' }),
    next,
    back,
    requestMgrOtp,
    confirmCollect,
    approvedContinue,
    refreshStatus,
    reapply,
    markLocalApproved,
    upload: () => dispatch({ type: 'ui/setToast', value: 'Use the KYC form fields to submit document numbers' }),
  };
}
