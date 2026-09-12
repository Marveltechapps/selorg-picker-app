import { config } from '../../constants/config';
import { request, mockResponse } from './client';
import type { LoginChannel } from '../../types';
import type { OnboardingStateDto, VerifyOtpResult } from '../../types/api';

export const authApi = {
  sendOtp(payload: { channel: LoginChannel; contact: string }) {
    if (config.USE_MOCKS) return mockResponse({ ok: true });
    if (payload.channel === 'email') {
      return request<{ ok?: boolean }>('/auth/send-otp-email', {
        method: 'POST',
        body: { email: payload.contact },
        auth: false,
      });
    }
    return request<{ ok?: boolean }>('/auth/send-otp', {
      method: 'POST',
      body: {
        phone: payload.contact,
        preferredChannel: payload.channel === 'whatsapp' ? 'whatsapp' : 'sms',
      },
      auth: false,
    });
  },

  resendOtp(payload: { channel: LoginChannel; contact: string }) {
    if (config.USE_MOCKS) return mockResponse({ ok: true });
    if (payload.channel === 'email') {
      return request<{ ok?: boolean }>('/auth/resend-otp-email', {
        method: 'POST',
        body: { email: payload.contact },
        auth: false,
      });
    }
    return request<{ ok?: boolean }>('/auth/resend-otp', {
      method: 'POST',
      body: { phone: payload.contact },
      auth: false,
    });
  },

  verifyOtp(payload: { channel: LoginChannel; contact: string; otp: string; intent?: 'login' | 'signup' }) {
    if (config.USE_MOCKS) {
      return mockResponse<VerifyOtpResult>({
        token: 'mock-jwt-token',
        isNewUser: payload.intent !== 'login',
        nextScreen: payload.intent === 'login' ? 'main' : 'onboarding',
      });
    }
    const intent = payload.intent || 'signup';
    if (payload.channel === 'email') {
      return request<VerifyOtpResult>('/auth/verify-otp-email', {
        method: 'POST',
        body: { email: payload.contact, otp: payload.otp, intent, workforceRole: 'picker' },
        auth: false,
      });
    }
    return request<VerifyOtpResult>('/auth/verify-otp', {
      method: 'POST',
      body: {
        phone: payload.contact,
        otp: payload.otp,
        intent,
        workforceRole: 'picker',
      },
      auth: false,
    });
  },

  onboardingState() {
    if (config.USE_MOCKS) return mockResponse<OnboardingStateDto>({ state: 'ONBOARDING' });
    return request<OnboardingStateDto>('/onboarding/state');
  },

  logout() {
    if (config.USE_MOCKS) return mockResponse({ ok: true });
    return request<{ ok?: boolean }>('/auth/logout', { method: 'POST' }).catch(() => ({ ok: true }));
  },

  refresh() {
    if (config.USE_MOCKS) return mockResponse<VerifyOtpResult>({ token: 'mock-jwt-token', isNewUser: false });
    // skipAuthRecovery: refresh itself must not recurse into another refresh on 401
    return request<VerifyOtpResult>('/auth/refresh', { method: 'POST', skipAuthRecovery: true });
  },
};
