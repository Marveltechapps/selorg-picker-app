import { config } from '../../constants/config';
import { request, mockResponse } from './client';
import { mockWorkLocations, mockShiftOptions, mockOnboardingTraining } from '../../mock/onboarding';

export const onboardingApi = {
  getLocations() {
    if (config.USE_MOCKS) return mockResponse(mockWorkLocations);
    // public endpoint — no auth needed
    return request<typeof mockWorkLocations>('/work-locations', { auth: false });
  },
  getShifts() {
    if (config.USE_MOCKS) return mockResponse(mockShiftOptions);
    return request<typeof mockShiftOptions>('/shifts/available');
  },
  getTraining() {
    if (config.USE_MOCKS) return mockResponse(mockOnboardingTraining);
    return request<typeof mockOnboardingTraining>('/training/videos');
  },
  getState() {
    if (config.USE_MOCKS) return mockResponse({ state: 'ONBOARDING' as const });
    return request<{ state: 'ONBOARDING' | 'ACTIVE' | 'REJECTED' | 'BLOCKED' | 'SUSPENDED' }>('/onboarding/state');
  },
  submitProfile(data: Record<string, unknown>) {
    if (config.USE_MOCKS) return mockResponse({ ok: true });
    return request<{ ok: boolean }>('/user/profile', { method: 'PUT', body: data });
  },
  submitLocationType(locationType: string) {
    if (config.USE_MOCKS) return mockResponse({ ok: true });
    return request<{ ok: boolean }>('/user/location-type', { method: 'PUT', body: { locationType } });
  },
  setDarkstoreFromCurrent() {
    if (config.USE_MOCKS) return mockResponse({ ok: true });
    return request('/locations/set-darkstore-from-current', { method: 'POST' });
  },
  completeTrainingVideo(videoId: string) {
    if (config.USE_MOCKS) return mockResponse({ ok: true });
    return request(`/training/complete/${videoId}`, { method: 'POST' });
  },
  submitKyc(data: Record<string, unknown>) {
    if (config.USE_MOCKS) return mockResponse({ ok: true });
    return request<{ ok: boolean }>('/documents/upload', { method: 'POST', body: data });
  },
  verifyFace(data: Record<string, unknown>) {
    if (config.USE_MOCKS) return mockResponse({ ok: true });
    return request('/verify/face', { method: 'POST', body: data });
  },
  addBankAccount(data: { accountNumber: string; ifsc: string; holderName: string }) {
    if (config.USE_MOCKS) return mockResponse({ ok: true });
    return request('/bank/accounts', { method: 'POST', body: data });
  },
  requestManagerOtp() {
    if (config.USE_MOCKS) return mockResponse({ ok: true });
    return request('/manager/request-otp', { method: 'POST' });
  },
  verifyManagerOtp(payload: { otp: string }) {
    if (config.USE_MOCKS) return mockResponse({ ok: true });
    return request('/manager/verify-otp', { method: 'POST', body: payload });
  },
  registerAtDarkStore(payload: { storeId?: string }) {
    if (config.USE_MOCKS) return mockResponse({ ok: true });
    return request('/dark-store-login', { method: 'POST', body: payload });
  },
  /** Step 7: submit face verification and trigger review */
  submitForReview(data?: Record<string, unknown>) {
    if (config.USE_MOCKS) return mockResponse({ ok: true });
    return request('/verify/face', { method: 'POST', body: data ?? {} });
  },
  /** Step 8: add bank account as the final onboarding action */
  complete(data?: Record<string, unknown>) {
    if (config.USE_MOCKS) return mockResponse({ ok: true });
    return request('/bank/accounts', { method: 'POST', body: data ?? {} });
  },
};
