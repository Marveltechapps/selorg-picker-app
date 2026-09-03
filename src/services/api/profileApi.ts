import { config } from '../../constants/config';
import { request, mockResponse } from './client';
import { mockPicker } from '../../mock/profile';
import { mockDeviceRows } from '../../mock/device';
import { mockWorkHistory } from '../../mock/workHistory';
import { mockDocuments } from '../../mock/documents';

export const profileApi = {
  getProfile() {
    if (config.USE_MOCKS) return mockResponse(mockPicker);
    return request<typeof mockPicker>('/user/profile');
  },
  getOverview() {
    if (config.USE_MOCKS) return mockResponse(mockPicker);
    return request<typeof mockPicker>('/user/profile/overview');
  },
  updateProfile(data: Record<string, unknown>) {
    if (config.USE_MOCKS) return mockResponse({ ok: true, ...data });
    return request<{ ok: boolean }>('/user/profile', { method: 'PUT', body: data });
  },
  setUpi(upi: string) {
    if (config.USE_MOCKS) return mockResponse({ ok: true });
    return request<{ ok: boolean }>('/user/upi', { method: 'PUT', body: { upi } });
  },
  save(section: 'edit' | 'personal' | 'bank', data: Record<string, unknown>) {
    if (config.USE_MOCKS) return mockResponse({ ok: true, section, data });
    if (section === 'bank') {
      return request<{ ok: boolean }>('/bank/accounts', { method: 'POST', body: data });
    }
    return request<{ ok: boolean }>('/user/profile', { method: 'PUT', body: data });
  },
  getDevice() {
    if (config.USE_MOCKS) return mockResponse(mockDeviceRows);
    return request<typeof mockDeviceRows>('/devices/assigned');
  },
  acknowledgeDeviceCollection() {
    if (config.USE_MOCKS) return mockResponse({ ok: true });
    return request('/devices/collection-complete', { method: 'POST' });
  },
  returnDevice() {
    if (config.USE_MOCKS) return mockResponse({ ok: true });
    return request('/devices/return', { method: 'POST' });
  },
  getWorkHistory(query?: { month?: string }) {
    if (config.USE_MOCKS) return mockResponse(mockWorkHistory);
    return request<typeof mockWorkHistory>('/attendance', { query });
  },
  getDocuments() {
    if (config.USE_MOCKS) return mockResponse(mockDocuments);
    return request<typeof mockDocuments>('/documents');
  },
  uploadDocument(payload: { type: string; [key: string]: unknown }) {
    if (config.USE_MOCKS) return mockResponse({ ok: true });
    return request('/documents/upload', { method: 'POST', body: payload });
  },
  getPerformance() {
    if (config.USE_MOCKS) return mockResponse(null);
    return request('/performance');
  },
  requestAccountDeletion() {
    if (config.USE_MOCKS) return mockResponse({ ok: true });
    return request('/account/delete-request', { method: 'POST' });
  },
};
