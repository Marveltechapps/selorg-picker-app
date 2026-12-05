import { request } from './client';
import type { LoginChannel } from '../../types';
import type { OnboardingStateDto, VerifyOtpResult } from '../../types/api';

export const authApi = {
  sendOtp(payload: { channel: LoginChannel; contact: string; intent: 'login' | 'signup' }) {
    if (payload.channel === 'email') {
      return request<{
        ok?: boolean;
        smsDelivered?: boolean;
        deliveryStatus?: 'sent' | 'failed' | 'pending';
        message?: string;
      }>('/auth/send-otp-email', {
        method: 'POST',
        body: { email: payload.contact.trim().toLowerCase(), intent: payload.intent },
        auth: false,
        timeoutMs: 15000,
      });
    }
    return request<{
      ok?: boolean;
      smsDelivered?: boolean;
      deliveryStatus?: 'sent' | 'failed' | 'pending';
    }>('/auth/send-otp', {
      method: 'POST',
      body: {
        phone: payload.contact,
        preferredChannel: payload.channel === 'whatsapp' ? 'whatsapp' : 'sms',
        intent: payload.intent,
      },
      auth: false,
      timeoutMs: 20000,
    });
  },

  resendOtp(payload: { channel: LoginChannel; contact: string; intent: 'login' | 'signup' }) {
    if (payload.channel === 'email') {
      return request<{
        ok?: boolean;
        smsDelivered?: boolean;
        deliveryStatus?: 'sent' | 'failed' | 'pending';
        message?: string;
      }>('/auth/resend-otp-email', {
        method: 'POST',
        body: { email: payload.contact.trim().toLowerCase(), intent: payload.intent },
        auth: false,
        timeoutMs: 15000,
      });
    }
    return request<{
      ok?: boolean;
      smsDelivered?: boolean;
      deliveryStatus?: 'sent' | 'failed' | 'pending';
    }>('/auth/resend-otp', {
      method: 'POST',
      body: { phone: payload.contact, intent: payload.intent },
      auth: false,
      timeoutMs: 20000,
    });
  },

  verifyOtp(payload: { channel: LoginChannel; contact: string; otp: string; intent: 'login' | 'signup' }) {
    if (payload.channel === 'email') {
      return request<VerifyOtpResult>('/auth/verify-otp-email', {
        method: 'POST',
        body: { email: payload.contact, otp: payload.otp, intent: payload.intent, workforceRole: 'picker' },
        auth: false,
        timeoutMs: 15000,
      });
    }
    return request<VerifyOtpResult>('/auth/verify-otp', {
      method: 'POST',
      body: {
        phone: payload.contact,
        otp: payload.otp,
        intent: payload.intent,
        preferredChannel: payload.channel === 'whatsapp' ? 'whatsapp' : 'sms',
        workforceRole: 'picker',
      },
      auth: false,
      timeoutMs: 15000,
    });
  },

  onboardingState() {
    return request<OnboardingStateDto>('/onboarding/state');
  },

  logout() {
    return request<{ ok?: boolean }>('/auth/logout', { method: 'POST', skipAuthRecovery: true });
  },

  refresh() {
    // skipAuthRecovery: refresh itself must not recurse into another refresh on 401
    return request<VerifyOtpResult>('/auth/refresh', { method: 'POST', skipAuthRecovery: true });
  },
};
