import { config } from '../../constants/config';
import { request, mockResponse } from './client';
import type { LoginChannel } from '../../types';

export const authApi = {
  sendOtp(payload: { channel: LoginChannel; contact: string }) {
    if (config.USE_MOCKS) return mockResponse({ ok: true });
    if (payload.channel === 'email') {
      return request<{ ok: boolean }>('/auth/send-otp-email', {
        method: 'POST',
        body: { email: payload.contact },
        auth: false,
      });
    }
    return request<{ ok: boolean }>('/auth/send-otp', {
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
      return request<{ ok: boolean }>('/auth/resend-otp-email', {
        method: 'POST',
        body: { email: payload.contact },
        auth: false,
      });
    }
    return request<{ ok: boolean }>('/auth/resend-otp', {
      method: 'POST',
      body: { phone: payload.contact },
      auth: false,
    });
  },

  verifyOtp(payload: { channel: LoginChannel; contact: string; otp: string }) {
    if (config.USE_MOCKS) return mockResponse({ token: 'mock-jwt-token', onboardingComplete: false });
    if (payload.channel === 'email') {
      return request<{ token: string; onboardingComplete: boolean }>('/auth/verify-otp-email', {
        method: 'POST',
        body: { email: payload.contact, otp: payload.otp },
        auth: false,
      });
    }
    return request<{ token: string; onboardingComplete: boolean }>('/auth/verify-otp', {
      method: 'POST',
      body: { phone: payload.contact, otp: payload.otp },
      auth: false,
    });
  },

  onboardingState() {
    if (config.USE_MOCKS) return mockResponse({ state: 'ONBOARDING' as const });
    return request<{ state: 'ONBOARDING' | 'ACTIVE' | 'REJECTED' | 'BLOCKED' | 'SUSPENDED' }>('/onboarding/state');
  },
};
