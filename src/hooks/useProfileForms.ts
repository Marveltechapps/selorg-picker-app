import { useCallback } from 'react';
import { useStore } from '../store/AppStore';
import { computeFieldError } from '../utils/validators';
import { goBack, navigate } from '../navigation/navigationRef';
import { profileApi } from '../services/api/profileApi';
import type { ProfileFormSection } from '../store/actions';
import type { FieldValidationOpts } from '../types';

const SPECS: Record<ProfileFormSection, [string, FieldValidationOpts][]> = {
  edit: [['name', { req: true }], ['dob', {}], ['email', { email: true }]],
  personal: [
    ['altPhone', { phone: true }],
    ['address', { req: true, multiline: true }],
    ['city', { req: true }],
    ['pincode', { pin: true }],
    ['emgName', { req: true }],
    ['emgPhone', { req: true, phone: true }],
  ],
  bank: [['holder', { req: true }], ['bank', { req: true }], ['acc', { req: true }], ['ifsc', { req: true }]],
};

export function useProfileForms() {
  const { state, dispatch } = useStore();
  const { profile } = state;

  const errorsFor = (section: ProfileFormSection) => {
    const attempted = profile.attempts[section];
    const data = profile[section] as unknown as Record<string, string>;
    const out: Record<string, string> = {};
    for (const [k, opts] of SPECS[section]) out[k] = attempted ? computeFieldError(data[k], opts) : '';
    return out;
  };

  const setField = (section: ProfileFormSection, key: string, value: string) =>
    dispatch({ type: 'profile/setField', section, key, value });

  const save = useCallback(
    async (section: ProfileFormSection, back: 'profile' | 'payouts') => {
      dispatch({ type: 'profile/setAttempt', section, value: true });
      const data = state.profile[section] as unknown as Record<string, string>;
      const ok = SPECS[section].every(([k, opts]) => !computeFieldError(data[k], opts));
      if (!ok) {
        dispatch({ type: 'ui/setToast', value: 'Please fix the highlighted fields' });
        return;
      }
      dispatch({ type: 'profile/setAttempt', section, value: false });
      await profileApi.save(section, data);
      dispatch({ type: 'ui/setToast', value: 'Changes saved' });
      if (back === 'payouts') navigate('Main', { screen: 'Payouts' });
      else goBack();
    },
    [state.profile, dispatch],
  );

  return { ...profile, errorsFor, setField, save };
}
