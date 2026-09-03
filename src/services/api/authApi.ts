import { config } from '../../constants/config';
import { request, mockResponse } from './client';
import type { LoginChannel } from '../../types';

export const authApi = {
  sendOtp(payload: { channel: LoginChannel; contact: string }) {
    if (config.USE_MOCKS) return mockResponse({ ok: true });
    return request<{ ok: boolean }>('/auth/send-otp', { method: 'POST', body: payload, auth: false });
  },
  verifyOtp(payload: { otp: string }) {
    if (config.USE_MOCKS) return mockResponse({ token: 'mock-jwt-token', onboardingComplete: false });
    return request<{ token: string; onboardingComplete: boolean }>('/auth/verify-otp', {
      method: 'POST',
      body: payload,
      auth: false,
    });
  },
  resendOtp() {
    if (config.USE_MOCKS) return mockResponse({ ok: true });
    return request<{ ok: boolean }>('/auth/resend-otp', { method: 'POST', auth: false });
  },
  onboardingState() {
    if (config.USE_MOCKS) return mockResponse({ state: 'ONBOARDING' as const });
    return request<{ state: 'ONBOARDING' | 'ACTIVE' | 'REJECTED' | 'BLOCKED' | 'SUSPENDED' }>('/onboarding/state');
  },
};
