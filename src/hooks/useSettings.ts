import { useCallback, useEffect, useRef, useState } from 'react';
import { useStore } from '../store/AppStore';
import { supportApi } from '../services/api/supportApi';
import { ApiError } from '../services/api/client';
import type { SettingsState } from '../types';

type ToggleKey = keyof Omit<SettingsState, 'lang'>;

export function useSettings() {
  const { state, dispatch } = useStore();
  const toggleBusyRef = useRef<Partial<Record<ToggleKey, boolean>>>({});
  const [toggleBusy, setToggleBusy] = useState<Partial<Record<ToggleKey, boolean>>>({});
  const [hydrating, setHydrating] = useState(true);
  const [hydrateError, setHydrateError] = useState<string | null>(null);

  const loadPreferences = useCallback(async () => {
    setHydrating(true);
    setHydrateError(null);
    try {
      const prefs = await supportApi.getPreferences();
      dispatch({
        type: 'settings/hydrate',
        value: {
          push: prefs.push ?? prefs.pushNotifications,
          shiftRem: prefs.shiftRem ?? prefs.shiftReminders ?? true,
          payout: prefs.payout ?? prefs.payoutAlerts ?? true,
          incentive: prefs.incentive ?? prefs.incentiveUpdates ?? false,
          sound: prefs.sound ?? prefs.orderSoundAlerts,
          lang: 'en',
        },
      });
    } catch (e) {
      setHydrateError(e instanceof ApiError ? e.message : 'Could not load settings');
    } finally {
      setHydrating(false);
    }
  }, [dispatch]);

  useEffect(() => {
    loadPreferences().catch(() => undefined);
  }, [loadPreferences]);

  const toggle = useCallback(
    async (key: ToggleKey) => {
      if (toggleBusyRef.current[key]) return;
      toggleBusyRef.current[key] = true;
      setToggleBusy(prev => ({ ...prev, [key]: true }));
      const nextValue = !state.settings[key];
      dispatch({ type: 'settings/toggle', key });
      try {
        await supportApi.updatePreferences({ [key]: nextValue });
      } catch (e) {
        dispatch({ type: 'settings/toggle', key });
        dispatch({
          type: 'ui/setToast',
          value: e instanceof ApiError ? e.message : 'Could not save setting',
        });
      } finally {
        toggleBusyRef.current[key] = false;
        setToggleBusy(prev => ({ ...prev, [key]: false }));
      }
    },
    [dispatch, state.settings],
  );

  return {
    ...state.settings,
    hydrating,
    hydrateError,
    reload: loadPreferences,
    toggle,
    toggleBusy,
  };
}
