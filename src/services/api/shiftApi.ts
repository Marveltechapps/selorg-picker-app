import { config } from '../../constants/config';
import { request, mockResponse } from './client';

export const shiftApi = {
  listAvailable() {
    if (config.USE_MOCKS) return mockResponse([]);
    return request<unknown[]>('/shifts/available');
  },
  listMy() {
    if (config.USE_MOCKS) return mockResponse([]);
    return request<unknown[]>('/shifts/my');
  },
  readiness() {
    if (config.USE_MOCKS) return mockResponse({ ready: true, accuracyM: 8, onSite: true });
    return request<{ ready: boolean; accuracyM: number; onSite: boolean }>('/shifts/readiness');
  },
  select(shiftId: string) {
    if (config.USE_MOCKS) return mockResponse({ ok: true });
    return request('/shifts/select', { method: 'POST', body: { shiftId } });
  },
  start(shiftId?: string) {
    if (config.USE_MOCKS) return mockResponse({ ok: true, startedAt: Date.now() });
    const path = shiftId ? `/shifts/${shiftId}/start` : '/shifts/start';
    return request(path, { method: 'POST' });
  },
  end(shiftId?: string) {
    if (config.USE_MOCKS) return mockResponse({ ok: true });
    const path = shiftId ? `/shifts/${shiftId}/end` : '/shifts/end';
    return request(path, { method: 'POST' });
  },
  startBreak() {
    if (config.USE_MOCKS) return mockResponse({ ok: true });
    return request('/shifts/break/start', { method: 'POST' });
  },
  endBreak() {
    if (config.USE_MOCKS) return mockResponse({ ok: true });
    return request('/shifts/break/end', { method: 'POST' });
  },
  ping() {
    if (config.USE_MOCKS) return mockResponse({ ok: true });
    return request('/presence/ping', { method: 'POST' });
  },
  heartbeat() {
    if (config.USE_MOCKS) return mockResponse({ ok: true });
    return request('/heartbeat', { method: 'POST' });
  },
};
