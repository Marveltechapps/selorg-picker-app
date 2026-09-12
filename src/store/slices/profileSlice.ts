import type { AppState } from '../state';
import type { Action } from '../actions';

export function profileSlice(state: AppState, action: Action): AppState | null {
  switch (action.type) {
    case 'profile/setField': {
      const sec = state.profile[action.section];
      return {
        ...state,
        profile: { ...state.profile, [action.section]: { ...sec, [action.key]: action.value } },
      };
    }
    case 'profile/replaceEdit':
      return { ...state, profile: { ...state.profile, edit: action.value } };
    case 'profile/replacePersonal':
      return { ...state, profile: { ...state.profile, personal: action.value } };
    case 'profile/replaceBank':
      return { ...state, profile: { ...state.profile, bank: action.value } };
    case 'profile/setAttempt':
      return {
        ...state,
        profile: { ...state.profile, attempts: { ...state.profile.attempts, [action.section]: action.value } },
      };
    default:
      return null;
  }
}
