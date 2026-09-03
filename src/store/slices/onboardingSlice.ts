import type { AppState } from '../state';
import type { Action } from '../actions';
import type { ObStep } from '../../types';
import { digitsOnly } from '../../utils/validators';

const OB_KEY = { obProfile: 'profile', obKyc: 'kyc', obBank: 'bank' } as const;

export function onboardingSlice(state: AppState, action: Action): AppState | null {
  const ob = state.onboarding;
  switch (action.type) {
    case 'ob/setStep':
      return { ...state, onboarding: { ...ob, step: Math.max(1, Math.min(8, action.step)) as ObStep } };
    case 'ob/setField': {
      const target = OB_KEY[action.section];
      let value = action.value;
      if (action.section === 'obKyc' && action.key === 'aadhaar') value = digitsOnly(value, 12);
      if (action.section === 'obKyc' && action.key === 'pan') value = value.toUpperCase().slice(0, 10);
      return {
        ...state,
        onboarding: { ...ob, [target]: { ...(ob[target] as object), [action.key]: value } },
      };
    }
    case 'ob/setLocType':
      return { ...state, onboarding: { ...ob, locType: action.value } };
    case 'ob/setLocation':
      return { ...state, onboarding: { ...ob, location: action.value } };
    case 'ob/setShift':
      return { ...state, onboarding: { ...ob, shift: action.value } };
    case 'ob/toggleTrain': {
      const trainDone = ob.trainDone.slice();
      trainDone[action.index] = !trainDone[action.index];
      return { ...state, onboarding: { ...ob, trainDone } };
    }
    case 'ob/setFaceDone':
      return { ...state, onboarding: { ...ob, faceDone: action.value } };
    case 'ob/setGate':
      return { ...state, onboarding: { ...ob, gate: action.value } };
    case 'ob/setMgrOtp':
      return { ...state, onboarding: { ...ob, mgrOtp: digitsOnly(action.value, 4) } };
    case 'ob/setMgrSent':
      return { ...state, onboarding: { ...ob, mgrSent: action.value } };
    case 'ob/toggleDeviceAck':
      return { ...state, onboarding: { ...ob, deviceAck: !ob.deviceAck } };
    case 'ob/setDeviceCollected':
      return { ...state, onboarding: { ...ob, deviceCollected: action.value } };
    default:
      return null;
  }
}
