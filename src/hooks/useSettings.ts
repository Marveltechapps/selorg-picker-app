import { useStore } from '../store/AppStore';
import type { Language, SettingsState } from '../types';

export function useSettings() {
  const { state, dispatch } = useStore();
  return {
    ...state.settings,
    toggle: (key: keyof SettingsState) => dispatch({ type: 'settings/toggle', key }),
    setLang: (value: Language) => dispatch({ type: 'settings/setLang', value }),
  };
}
