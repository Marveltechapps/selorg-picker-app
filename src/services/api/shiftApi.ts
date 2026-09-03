import { config } from '../../constants/config';
import { request, mockResponse } from './client';

export const shiftApi = {
  readiness() {
    if (config.USE_MOCKS) return mockResponse({ ready: true, accuracyM: 8, onSite: true });
    return request<{ ready: boolean; accuracyM: number; onSite: boolean }>('/shifts/readiness');
  },
  start() {
    if (config.USE_MOCKS) return mockResponse({ ok: true, startedAt: Date.now() });
    return request('/shifts/start', { method: 'POST' });
  },
  end() {
    if (config.USE_MOCKS) return mockResponse({ ok: true });
    return request('/shifts/end', { method: 'POST' });
  },
  ping() {
    if (config.USE_MOCKS) return mockResponse({ ok: true });
    return request('/presence/ping', { method: 'POST' });
  },
};
