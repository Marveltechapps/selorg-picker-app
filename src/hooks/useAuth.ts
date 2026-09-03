import { useCallback } from 'react';
import { useStore } from '../store/AppStore';
import { authApi } from '../services/api/authApi';
import { storageService } from '../services/storage/storageService';
import { isEmail, isPhone10, isOtp4 } from '../utils/validators';
import { resetTo, navigate } from '../navigation/navigationRef';
import type { LoginChannel } from '../types';

export function useAuth() {
  const { state, dispatch } = useStore();
  const { auth } = state;

  const contactOk = auth.channel === 'email' ? isEmail(auth.loginEmail) : isPhone10(auth.loginPhone);
  const canSend = contactOk && auth.agree;
  const canVerify = isOtp4(auth.otp);

  const contact = auth.channel === 'email' ? auth.loginEmail : auth.loginPhone;

  const otpDest =
    auth.channel === 'email' ? auth.loginEmail || 'your email' : `+91 ${auth.loginPhone || ''}`;
  const otpChannelLabel =
    auth.channel === 'email' ? 'Email' : auth.channel === 'whatsapp' ? 'WhatsApp' : 'SMS';

  const sendOtp = useCallback(async () => {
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
    await authApi.sendOtp({
      channel: auth.channel,
      contact: auth.channel === 'email' ? auth.loginEmail : auth.loginPhone,
    });
    dispatch({ type: 'auth/startResend' });
    navigate('Auth', { screen: 'Otp' });
  }, [auth, dispatch]);

  const verifyOtp = useCallback(async () => {
    if (!isOtp4(auth.otp)) {
      dispatch({ type: 'ui/setToast', value: 'Enter the 4-digit OTP' });
      return;
    }
    const res = await authApi.verifyOtp({
      channel: auth.channel,
      contact: auth.channel === 'email' ? auth.loginEmail : auth.loginPhone,
      otp: auth.otp,
    });
    // Persist token to storage so authenticated requests work immediately
    await storageService.set('token', res.token);
    dispatch({ type: 'auth/loginSuccess', token: res.token });

    // Check onboarding state to decide navigation target
    try {
      const { state: obState } = await authApi.onboardingState();
      if (obState === 'ACTIVE') {
        resetTo('Main');
      } else {
        dispatch({ type: 'ob/setStep', step: 1 });
        resetTo('Onboarding');
      }
    } catch {
      dispatch({ type: 'ob/setStep', step: 1 });
      resetTo('Onboarding');
    }
  }, [auth, dispatch]);

  const resendOtp = useCallback(async () => {
    if (auth.resendIn > 0) return;
    await authApi.resendOtp({
      channel: auth.channel,
      contact: auth.channel === 'email' ? auth.loginEmail : auth.loginPhone,
    });
    dispatch({ type: 'auth/startResend' });
    dispatch({ type: 'ui/setToast', value: 'OTP resent' });
  }, [auth, dispatch]);

  const logout = useCallback(async () => {
    dispatch({ type: 'ui/setConfirmLogout', value: false });
    await storageService.remove('token');
    dispatch({ type: 'auth/logout' });
    resetTo('Auth');
  }, [dispatch]);

  return {
    ...auth,
    contact,
    contactOk,
    canSend,
    canVerify,
    otpDest,
    otpChannelLabel,
    setChannel: (channel: LoginChannel) => dispatch({ type: 'auth/setChannel', channel }),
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
