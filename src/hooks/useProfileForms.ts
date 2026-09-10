import { useCallback, useEffect } from 'react';
import { useStore } from '../store/AppStore';
import { computeFieldError } from '../utils/validators';
import { goBack, navigate } from '../navigation/navigationRef';
import { profileApi } from '../services/api/profileApi';
import { ApiError } from '../services/api/client';
import type { ProfileFormSection } from '../store/actions';
import type { EditProfileForm, FieldValidationOpts, PersonalInfoForm } from '../types';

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

function isoToDisplayDob(iso?: string | null): string {
  if (!iso) return '';
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!m) return iso;
  return `${m[3]} / ${m[2]} / ${m[1]}`;
}

export function useProfileForms() {
  const { state, dispatch } = useStore();
  const { profile } = state;

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const p = await profileApi.getProfile();
        if (cancelled || !p) return;
        const edit: EditProfileForm = {
          name: p.name || '',
          dob: isoToDisplayDob(p.dob),
          gender: (p.gender as EditProfileForm['gender']) || 'Male',
          email: p.email || '',
        };
        dispatch({ type: 'profile/replaceEdit', value: edit });
        const personal: PersonalInfoForm = {
          altPhone: p.altPhone || '',
          address: p.address || '',
          city: p.city || '',
          pincode: p.pincode || '',
          emgName: p.emergencyContact?.name || '',
          emgPhone: p.emergencyContact?.phone || '',
          emgRel: (p.emergencyContact?.relation as PersonalInfoForm['emgRel']) || 'Parent',
        };
        for (const [key, value] of Object.entries(personal)) {
          dispatch({ type: 'profile/setField', section: 'personal', key, value });
        }
      } catch {
        // Form screens still work with empty defaults
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [dispatch]);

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
      try {
        dispatch({ type: 'profile/setAttempt', section, value: false });
        await profileApi.save(section, data);
        dispatch({ type: 'ui/setToast', value: 'Changes saved' });
        if (back === 'payouts') navigate('Main', { screen: 'Payouts' });
        else goBack();
      } catch (e: unknown) {
        dispatch({
          type: 'ui/setToast',
          value: e instanceof ApiError ? e.message : 'Could not save changes',
        });
      }
    },
    [state.profile, dispatch],
  );

  return { ...profile, errorsFor, setField, save };
}
