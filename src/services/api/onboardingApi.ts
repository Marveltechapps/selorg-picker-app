import { config } from '../../constants/config';
import { request, mockResponse } from './client';
import { mockWorkLocations, mockShiftOptions, mockOnboardingTraining } from '../../mock/onboarding';

export const onboardingApi = {
  getLocations() {
    if (config.USE_MOCKS) return mockResponse(mockWorkLocations);
    return request<typeof mockWorkLocations>('/locations');
  },
  getShifts() {
    if (config.USE_MOCKS) return mockResponse(mockShiftOptions);
    return request<typeof mockShiftOptions>('/shifts/available');
  },
  getTraining() {
    if (config.USE_MOCKS) return mockResponse(mockOnboardingTraining);
    return request<typeof mockOnboardingTraining>('/training/modules');
  },
  submitForReview() {
    if (config.USE_MOCKS) return mockResponse({ ok: true });
    return request('/verify/face', { method: 'POST' });
  },
  complete() {
    if (config.USE_MOCKS) return mockResponse({ ok: true });
    return request('/bank/accounts', { method: 'POST' });
  },
  requestManagerOtp() {
    if (config.USE_MOCKS) return mockResponse({ ok: true });
    return request('/manager/request-otp', { method: 'POST' });
  },
  confirmDeviceCollection(payload: { otp: string }) {
    if (config.USE_MOCKS) return mockResponse({ ok: true });
    return request('/manager/verify-otp', { method: 'POST', body: payload });
  },
};
