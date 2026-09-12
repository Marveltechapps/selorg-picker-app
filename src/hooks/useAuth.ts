import { useCallback, useState } from 'react';
import { useStore } from '../store/AppStore';
import { authApi } from '../services/api/authApi';
import { registerDevicePushToken } from '../services/api/notificationApi';
import { ApiError } from '../services/api/client';
import { resolvePostAuthDestination } from '../services/api/mappers';
import { resolvePushToken } from '../services/push/pushTokenProvider';
import { storageService } from '../services/storage/storageService';
import { isEmail, isPhone10, isOtp4 } from '../utils/validators';
import { resetTo, navigate, resetToNested } from '../navigation/navigationRef';
import type { AuthIntent, LoginChannel } from '../types';

/** Best-effort push registration — skipped when no FCM/APNs provider is configured. */
async function tryRegisterPush(): Promise<void> {
  try {
    const token = await resolvePushToken();
    await registerDevicePushToken(token);
  } catch {
    // Non-blocking: login must succeed even if push registration fails.
  }
}

function goToDestination(dest: 'Main' | 'Onboarding' | 'Status') {
  if (dest === 'Main') {
    resetTo('Main');
    return;
  }
  if (dest === 'Status') {
    resetToNested('Onboarding', 'Status');
    return;
  }
  resetTo('Onboarding');
}

export function useAuth() {
  const { state, dispatch } = useStore();
  const { auth } = state;
  const [resending, setResending] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const contactOk = auth.channel === 'email' ? isEmail(auth.loginEmail) : isPhone10(auth.loginPhone);
  const canSend = contactOk && auth.agree && !auth.busy;
  const canVerify = isOtp4(auth.otp) && !auth.busy;

  const contact = auth.channel === 'email' ? auth.loginEmail : auth.loginPhone;

  const otpDest =
    auth.channel === 'email' ? auth.loginEmail || 'your email' : `+91 ${auth.loginPhone || ''}`;
  const otpChannelLabel =
    auth.channel === 'email' ? 'Email' : auth.channel === 'whatsapp' ? 'WhatsApp' : 'SMS';

  const sendOtp = useCallback(async () => {
    if (auth.busy) return;
    if (auth.channel === 'email' && !isEmail(auth.loginEmail)) {
      dispatch({ type: 'ui/setToast', value: 'Enter a valid email address' });
      return;
    }
    if (auth.channel !== 'email' && !isPhone10(auth.loginPhone)) {
      dispatch({ type: 'ui/setToast', value: 'Enter a 10-digit mobile number' });
      return;
    }
    if (!auth.agree) {
      dispatch({ type: 'ui/setToast', value: 'Please accept the Terms to continue' });
      return;
    }
    dispatch({ type: 'auth/setBusy', value: true });
    try {
      await authApi.sendOtp({
        channel: auth.channel,
        contact: auth.channel === 'email' ? auth.loginEmail : auth.loginPhone,
      });
      dispatch({ type: 'auth/startResend' });
      navigate('Auth', { screen: 'Otp' });
    } catch (e) {
      const message =
        e instanceof ApiError
          ? e.message
          : 'Network unavailable.';
      dispatch({ type: 'ui/setToast', value: message });
    } finally {
      dispatch({ type: 'auth/setBusy', value: false });
    }
  }, [auth, dispatch]);

  const verifyOtp = useCallback(async () => {
    if (auth.busy) return;
    if (!isOtp4(auth.otp)) {
      dispatch({ type: 'ui/setToast', value: 'Enter the 4-digit OTP' });
      return;
    }
    dispatch({ type: 'auth/setBusy', value: true });
    try {
      const res = await authApi.verifyOtp({
        channel: auth.channel,
        contact: auth.channel === 'email' ? auth.loginEmail : auth.loginPhone,
        otp: auth.otp,
        intent: auth.intent,
      });
      if (!res?.token) {
        dispatch({ type: 'ui/setToast', value: 'Login failed — no token returned' });
        return;
      }
      await storageService.set('token', res.token);
      dispatch({ type: 'auth/loginSuccess', token: res.token });

      const workforceRole = res.user?.workforceRole;
      const displayRole = String(res.user?.role || '').trim();
      if (workforceRole === 'rider' || displayRole === 'Rider') {
        await storageService.remove('token');
        dispatch({ type: 'auth/logout' });
        dispatch({
          type: 'ui/setToast',
          value: 'This account is registered as a Rider. Please use the Rider app.',
        });
        return;
      }

      tryRegisterPush().catch(() => undefined);

      let obState = null;
      try {
        obState = await authApi.onboardingState();
      } catch {
        obState = null;
      }

      if (obState?.state) {
        dispatch({ type: 'ob/statusFetched', dto: obState });
      }

      const dest = resolvePostAuthDestination({
        dto: obState,
        nextScreen: res.nextScreen,
        isNewUser: res.isNewUser,
        intent: auth.intent,
      });

      if (dest === 'Onboarding' && obState?.step && obState.step >= 1 && obState.step <= 8) {
        dispatch({ type: 'ob/setStep', step: obState.step as 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 });
      }

      goToDestination(dest);
    } catch (e) {
      if (e instanceof ApiError && e.appCode === 'ACCOUNT_NOT_FOUND') {
        dispatch({ type: 'auth/setLoginNotFound', value: true });
        dispatch({ type: 'ui/setToast', value: e.message });
        // Reset Auth stack so back from Login cannot return to a stale OTP screen
        resetToNested('Auth', 'Login');
        return;
      }
      dispatch({ type: 'ui/setToast', value: e instanceof ApiError ? e.message : 'OTP verification failed' });
    } finally {
      dispatch({ type: 'auth/setBusy', value: false });
    }
  }, [auth, dispatch]);

  const resendOtp = useCallback(async () => {
    if (auth.resendIn > 0 || auth.busy || resending) return;
    setResending(true);
    try {
      await authApi.resendOtp({
        channel: auth.channel,
        contact: auth.channel === 'email' ? auth.loginEmail : auth.loginPhone,
      });
      dispatch({ type: 'auth/startResend' });
      dispatch({ type: 'ui/setToast', value: 'OTP resent' });
    } catch (e) {
      dispatch({ type: 'ui/setToast', value: e instanceof ApiError ? e.message : 'Failed to resend OTP' });
    } finally {
      setResending(false);
    }
  }, [auth, dispatch, resending]);

  const logout = useCallback(async () => {
    if (loggingOut) return;
    setLoggingOut(true);
    try {
      await authApi.logout();
    } catch {
      // Always clear local session even if the network call fails
    }
    await storageService.remove('token');
    dispatch({ type: 'auth/logout' });
    dispatch({ type: 'ui/setConfirmLogout', value: false });
    setLoggingOut(false);
    resetTo('Auth');
  }, [dispatch, loggingOut]);

  return {
    ...auth,
    contact,
    contactOk,
    canSend,
    canVerify,
    otpDest,
    otpChannelLabel,
    resending,
    loggingOut,
    setChannel: (channel: LoginChannel) => dispatch({ type: 'auth/setChannel', channel }),
    setIntent: (value: AuthIntent) => dispatch({ type: 'auth/setIntent', value }),
    toggleIntent: () => dispatch({ type: 'auth/toggleIntent' }),
    setLoginPhone: (value: string) => dispatch({ type: 'auth/setLoginPhone', value }),
    setLoginEmail: (value: string) => dispatch({ type: 'auth/setLoginEmail', value }),
    toggleAgree: () => dispatch({ type: 'auth/toggleAgree' }),
    setOtp: (value: string) => dispatch({ type: 'auth/setOtp', value }),
    sendOtp,
    verifyOtp,
    resendOtp,
    logout,
  };
}
