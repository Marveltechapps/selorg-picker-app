import { useCallback, useEffect, useRef, useState } from 'react';
import { useStore } from '../store/AppStore';
import { computeFieldError, last10Digits } from '../utils/validators';
import { normalizePickerGender } from '../utils/gender';
import { goBack, goBackOrToMain } from '../navigation/navigationRef';
import { profileApi } from '../services/api/profileApi';
import { ApiError } from '../services/api/client';
import type { ProfileFormSection } from '../store/actions';
import type { BankForm, EditProfileForm, FieldValidationOpts, PersonalInfoForm } from '../types';

const SPECS: Record<ProfileFormSection, [string, FieldValidationOpts][]> = {
  edit: [
    ['name', { req: true, maxLen: 100 }],
    ['dob', { dob: true }],
    ['email', { email: true }],
  ],
  personal: [
    ['altPhone', { phone: true }],
    ['address', { req: true, multiline: true, maxLen: 250 }],
    ['city', { req: true, maxLen: 100 }],
    ['pincode', { pin: true }],
    ['emgName', { req: true, maxLen: 100 }],
    ['emgPhone', { req: true, phone: true }],
  ],
  bank: [
    ['holder', { req: true, maxLen: 100 }],
    ['bank', { maxLen: 100 }],
    ['acc', { req: true, bankAcc: true }],
    ['ifsc', { req: true, ifsc: true }],
  ],
};

export function isoToDisplayDob(iso?: string | null): string {
  if (!iso) return '';
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!m) return iso;
  return `${m[3]} / ${m[2]} / ${m[1]}`;
}

function mapEdit(p: {
  name?: string | null;
  dob?: string | null;
  gender?: string | null;
  email?: string | null;
}): EditProfileForm {
  return {
    name: p.name || '',
    dob: isoToDisplayDob(p.dob),
    gender: normalizePickerGender(p.gender) || 'male',
    email: p.email || '',
  };
}

function mapPersonal(p: {
  altPhone?: string | null;
  address?: string | null;
  city?: string | null;
  pincode?: string | null;
  emergencyContact?: { name?: string | null; phone?: string | null; relation?: string | null } | null;
}): PersonalInfoForm {
  return {
    altPhone: p.altPhone || '',
    address: p.address || '',
    city: p.city || '',
    pincode: p.pincode || '',
    emgName: p.emergencyContact?.name || '',
    emgPhone: p.emergencyContact?.phone || '',
    emgRel: (p.emergencyContact?.relation as PersonalInfoForm['emgRel']) || 'Parent',
  };
}

export function useProfileForms() {
  const { state, dispatch } = useStore();
  const { profile } = state;
  const primaryPhoneRef = useRef('');
  const [primaryPhone, setPrimaryPhone] = useState('');
  const [photoUri, setPhotoUri] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const applyProfile = useCallback(
    (p: Awaited<ReturnType<typeof profileApi.getProfile>>) => {
      if (!p) return;
      const phone = last10Digits(p.phone || '');
      primaryPhoneRef.current = phone;
      setPrimaryPhone(phone);
      setPhotoUri(p.photoUri || null);
      dispatch({ type: 'profile/replaceEdit', value: mapEdit(p) });
      dispatch({ type: 'profile/replacePersonal', value: mapPersonal(p) });
    },
    [dispatch],
  );

  const reload = useCallback(async (opts?: { silent?: boolean }) => {
    if (!opts?.silent) {
      setLoadError(null);
      setLoading(true);
    }
    try {
      const p = await profileApi.getProfile();
      applyProfile(p);
      return p;
    } catch (e) {
      if (!opts?.silent) {
        setLoadError(e instanceof ApiError ? e.message : 'Could not load profile');
      }
      return null;
    } finally {
      if (!opts?.silent) setLoading(false);
    }
  }, [applyProfile]);

  useEffect(() => {
    let cancelled = false;
    reload()
      .then(() => {
        if (cancelled) return;
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [reload]);

  const fieldError = useCallback(
    (section: ProfileFormSection, key: string, value: string, opts: FieldValidationOpts) => {
      let err = computeFieldError(value, opts);
      if (
        !err &&
        section === 'personal' &&
        key === 'altPhone' &&
        value.trim() &&
        primaryPhoneRef.current &&
        last10Digits(value) === primaryPhoneRef.current
      ) {
        err = 'Must differ from your login phone';
      }
      return err;
    },
    [],
  );

  const errorsFor = (section: ProfileFormSection) => {
    const attempted = profile.attempts[section];
    const data = profile[section] as unknown as Record<string, string>;
    const out: Record<string, string> = {};
    for (const [k, opts] of SPECS[section]) {
      out[k] = attempted ? fieldError(section, k, data[k], opts) : '';
    }
    return out;
  };

  const setField = (section: ProfileFormSection, key: string, value: string) =>
    dispatch({ type: 'profile/setField', section, key, value });

  const restoreEdit = useCallback(
    (snapshot: EditProfileForm) => {
      dispatch({ type: 'profile/replaceEdit', value: snapshot });
      dispatch({ type: 'profile/setAttempt', section: 'edit', value: false });
    },
    [dispatch],
  );

  const restorePersonal = useCallback(
    (snapshot: PersonalInfoForm) => {
      dispatch({ type: 'profile/replacePersonal', value: snapshot });
      dispatch({ type: 'profile/setAttempt', section: 'personal', value: false });
    },
    [dispatch],
  );

  const restoreBank = useCallback(
    (snapshot: BankForm) => {
      dispatch({ type: 'profile/replaceBank', value: snapshot });
      dispatch({ type: 'profile/setAttempt', section: 'bank', value: false });
    },
    [dispatch],
  );

  /**
   * Validate + API save.
   * `navigateOnSuccess: false` keeps the user on-screen for SUCCESS → Edit flow.
   */
  const save = useCallback(
    async (
      section: ProfileFormSection,
      options?: { navigateOnSuccess?: 'profile' | 'payouts' | false },
    ) => {
      if (saving) return false;
      const navigateOnSuccess = options?.navigateOnSuccess ?? 'profile';
      dispatch({ type: 'profile/setAttempt', section, value: true });
      const data = state.profile[section] as unknown as Record<string, string>;
      const ok = SPECS[section].every(([k, opts]) => !fieldError(section, k, data[k], opts));
      if (!ok) {
        dispatch({ type: 'ui/setToast', value: 'Please fix the highlighted fields' });
        return false;
      }
      setSaving(true);
      try {
        await profileApi.save(section, data);
        dispatch({ type: 'profile/setAttempt', section, value: false });
        // Refresh from backend so SUCCESS shows server truth.
        await reload({ silent: true });
        dispatch({ type: 'ui/setToast', value: 'Changes saved' });
        if (navigateOnSuccess === 'payouts') goBackOrToMain('Payouts');
        else if (navigateOnSuccess === 'profile') goBack();
        return true;
      } catch (e: unknown) {
        dispatch({
          type: 'ui/setToast',
          value: e instanceof ApiError ? e.message : 'Could not save changes',
        });
        return false;
      } finally {
        setSaving(false);
      }
    },
    [state.profile, dispatch, fieldError, saving, reload],
  );

  const hasEditData = Boolean(profile.edit.name.trim());
  const hasPersonalData = Boolean(
    profile.personal.address.trim() ||
      profile.personal.city.trim() ||
      profile.personal.emgName.trim() ||
      profile.personal.emgPhone.trim(),
  );

  return {
    ...profile,
    errorsFor,
    setField,
    save,
    saving,
    loading,
    loadError,
    reload,
    primaryPhone,
    photoUri,
    setPhotoUri,
    restoreEdit,
    restorePersonal,
    restoreBank,
    hasEditData,
    hasPersonalData,
  };
}
