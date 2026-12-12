import { useCallback, useState } from 'react';
import { useStore } from '../store/AppStore';
import { authApi } from '../services/api/authApi';
import { registerDevicePushToken, unregisterDevicePushToken } from '../services/api/notificationApi';
import { type ApiError, isApiError } from '../services/api/client';
import { config, ensureReachableApiHost } from '../constants/config';
import { routeFromOnboardingState } from '../navigation/postAuthRoute';
import { deleteDevicePushToken } from '../services/push/firebasePush';
import { resolvePushToken } from '../services/push/pushTokenProvider';
import { storageService } from '../services/storage/storageService';
import { isEmail, isPhone10, isLoginOtp } from '../utils/validators';
import { resetTo, resetToNested } from '../navigation/navigationRef';
import type { AuthIntent, LoginChannel } from '../types';

const ACCOUNT_NOT_FOUND_CODES = new Set(['USER_NOT_FOUND', 'ACCOUNT_NOT_FOUND']);
const ACCOUNT_EXISTS_CODES = new Set(['PHONE_EXISTS', 'EMAIL_EXISTS', 'USER_EXISTS']);

function isAccountNotFound(error: ApiError): boolean {
  return ACCOUNT_NOT_FOUND_CODES.has(String(error.appCode || ''));
}

function isAccountExists(error: ApiError): boolean {
  return ACCOUNT_EXISTS_CODES.has(String(error.appCode || ''));
}

/** Best-effort push registration — skipped when no FCM/APNs provider is configured. */
async function tryRegisterPush(): Promise<void> {
  try {
    const token = await resolvePushToken();
    await registerDevicePushToken(token);
  } catch {
    // Non-blocking: login must succeed even if push registration fails.
  }
}

export function useAuth() {
  const { state, dispatch } = useStore();
  const { auth } = state;
  const [resending, setResending] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const contactOk = auth.channel === 'email' ? isEmail(auth.loginEmail) : isPhone10(auth.loginPhone);
  const canSend = contactOk && auth.agree && !auth.busy;
  const canVerify = isLoginOtp(auth.otp) && !auth.busy;

  const contact = auth.channel === 'email' ? auth.loginEmail : auth.loginPhone;

  const otpDest =
    auth.channel === 'email' ? auth.loginEmail || 'your email' : `+91 ${auth.loginPhone || ''}`;
  const otpChannelLabel =
    auth.channel === 'email' ? 'Email' : auth.channel === 'whatsapp' ? 'WhatsApp' : 'SMS';

  const sendOtp = useCallback(async (intentOverride?: AuthIntent) => {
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
    const intent = intentOverride ?? auth.intent;
    dispatch({ type: 'auth/setBusy', value: true });
    try {
      await ensureReachableApiHost();
      const sendResult = await authApi.sendOtp({
        channel: auth.channel,
        contact: auth.channel === 'email' ? auth.loginEmail : auth.loginPhone,
        intent,
      });
      if (intentOverride && intentOverride !== auth.intent) {
        dispatch({ type: 'auth/setIntent', value: intentOverride });
      }
      dispatch({ type: 'auth/startResend' });
      dispatch({ type: 'auth/setOtp', value: '' });
      const emailDeliveryFailed =
        auth.channel === 'email' &&
        !!sendResult &&
        typeof sendResult === 'object' &&
        (sendResult as { deliveryStatus?: string }).deliveryStatus === 'failed';
      dispatch({
        type: 'ui/setToast',
        value: emailDeliveryFailed
          ? 'Email delivery failed. If testing locally, use the OTP from the server log.'
          : auth.channel === 'email'
            ? 'OTP sent to your email'
            : `OTP sent via ${otpChannelLabel}`,
      });
      // Reset onto Login → OTP. navigate() while already inside Auth does not open OTP.
      resetToNested('Auth', 'Otp');
    } catch (e) {
      const err = isApiError(e) ? e : null;
      if (err && isAccountNotFound(err)) {
        dispatch({ type: 'auth/setLoginNotFound', value: true });
        dispatch({ type: 'ui/setToast', value: err.message });
        return;
      }
      if (err && isAccountExists(err)) {
        dispatch({ type: 'auth/setAccountExists', value: true });
        dispatch({ type: 'ui/setToast', value: err.message });
        return;
      }
      dispatch({ type: 'ui/setToast', value: err?.message || 'Network unavailable.' });
    } finally {
      dispatch({ type: 'auth/setBusy', value: false });
    }
  }, [auth, dispatch, otpChannelLabel]);

  const verifyOtp = useCallback(async (code?: string) => {
    const otp = String(code ?? auth.otp ?? '').replace(/\D/g, '').slice(0, config.otpLength);
    if (auth.busy) return;
    if (!isLoginOtp(otp)) {
      dispatch({ type: 'ui/setToast', value: `Enter the ${config.otpLength}-digit OTP` });
      return;
    }
    dispatch({ type: 'auth/setBusy', value: true });
    dispatch({ type: 'auth/setOtp', value: otp });
    try {
      await ensureReachableApiHost();
      const res = await authApi.verifyOtp({
        channel: auth.channel,
        contact: auth.channel === 'email' ? auth.loginEmail : auth.loginPhone,
        otp,
        intent: auth.intent,
      });
      if (!res?.token) {
        dispatch({ type: 'ui/setToast', value: 'Login failed — no token returned' });
        return;
      }
      await storageService.set('token', res.token);
      dispatch({ type: 'auth/loginSuccess', token: res.token });

      const workforceRole = res.user?.workforceRole;
      // Job title text is not the account type. "Rider" as a display role was
      // logging real pickers out immediately after a correct OTP.
      if (workforceRole === 'rider') {
        await storageService.remove('token');
        dispatch({ type: 'auth/logout' });
        dispatch({
          type: 'ui/setToast',
          value: 'This account is registered as a Rider. Please use the Rider app.',
        });
        return;
      }

      tryRegisterPush().catch(() => undefined);

      // Home is decided only by GET /onboarding/state. A new PENDING account
      // stays on the wizard; an approved account opens Main. A failed read
      // opens Status, which retries — it never opens Home.
      let obState = null;
      try {
        obState = await authApi.onboardingState();
      } catch (e) {
        if (isApiError(e) && e.status === 401) {
          await storageService.remove('token');
          dispatch({ type: 'auth/logout' });
          dispatch({ type: 'ui/setToast', value: 'Session could not be started. Please sign in again.' });
          resetTo('Auth');
          return;
        }
        obState = null;
      }
      routeFromOnboardingState(obState, dispatch);
    } catch (e) {
      const err = isApiError(e) ? e : null;
      if (err && isAccountNotFound(err)) {
        dispatch({ type: 'auth/setLoginNotFound', value: true });
        dispatch({ type: 'ui/setToast', value: err.message });
        resetToNested('Auth', 'Login');
        return;
      }
      if (err && isAccountExists(err)) {
        dispatch({ type: 'auth/setAccountExists', value: true });
        dispatch({ type: 'ui/setToast', value: err.message });
        resetToNested('Auth', 'Login');
        return;
      }
      dispatch({ type: 'ui/setToast', value: err?.message || 'OTP verification failed' });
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
        intent: auth.intent,
      });
      dispatch({ type: 'auth/startResend' });
      dispatch({ type: 'auth/setOtp', value: '' });
      dispatch({
        type: 'ui/setToast',
        value: auth.channel === 'email' ? 'OTP resent to your email' : `OTP resent via ${otpChannelLabel}`,
      });
    } catch (e) {
      dispatch({ type: 'ui/setToast', value: isApiError(e) ? e.message : 'Failed to resend OTP' });
    } finally {
      setResending(false);
    }
  }, [auth, dispatch, resending, otpChannelLabel]);

  const logout = useCallback(async () => {
    if (loggingOut) return;
    setLoggingOut(true);
    try {
      await unregisterDevicePushToken();
      await deleteDevicePushToken();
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
    continueAsSignup: () => sendOtp('signup'),
    continueAsLogin: () => sendOtp('login'),
    verifyOtp,
    resendOtp,
    logout,
  };
}
