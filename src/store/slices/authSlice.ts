import type { AppState } from '../state';
import { initialState } from '../state';
import type { Action } from '../actions';
import { digitsOnly } from '../../utils/validators';
import { config } from '../../constants/config';

export function authSlice(state: AppState, action: Action): AppState | null {
  switch (action.type) {
    case 'auth/setChannel':
      return { ...state, auth: { ...state.auth, channel: action.channel } };
    case 'auth/setLoginPhone':
      return { ...state, auth: { ...state.auth, loginPhone: digitsOnly(action.value, 10) } };
    case 'auth/setLoginEmail':
      return { ...state, auth: { ...state.auth, loginEmail: action.value } };
    case 'auth/toggleAgree':
      return { ...state, auth: { ...state.auth, agree: !state.auth.agree } };
    case 'auth/setOtp':
      return { ...state, auth: { ...state.auth, otp: digitsOnly(action.value, config.otpLength) } };
    case 'auth/startResend':
      return { ...state, auth: { ...state.auth, otp: '', resendIn: config.resendCooldownSec }, shift: { ...state.shift, resendIn: config.resendCooldownSec } };
    case 'auth/loginSuccess':
      return { ...state, auth: { ...state.auth, token: action.token, isAuthenticated: true } };
    case 'auth/logout':
      return {
        ...initialState,
        // keep the demo profile / settings data seeded, only wipe session + progress
        profile: state.profile,
        settings: state.settings,
      };
    default:
      return null;
  }
}
