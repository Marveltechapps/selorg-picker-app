import { config } from '../../constants/config';
import { request, mockResponse } from './client';
import { mockPicker } from '../../mock/profile';
import { mockDeviceRows } from '../../mock/device';
import { mockWorkHistory } from '../../mock/workHistory';
import { mockDocuments } from '../../mock/documents';

export const profileApi = {
  getProfile() {
    if (config.USE_MOCKS) return mockResponse(mockPicker);
    return request<typeof mockPicker>('/users/profile');
  },
  save(section: 'edit' | 'personal' | 'bank', data: Record<string, string>) {
    if (config.USE_MOCKS) return mockResponse({ ok: true, section, data });
    const path = section === 'bank' ? '/bank/accounts' : '/users/profile';
    return request<{ ok: boolean }>(path, { method: 'PUT', body: data });
  },
  getDevice() {
    if (config.USE_MOCKS) return mockResponse(mockDeviceRows);
    return request<typeof mockDeviceRows>('/devices/assigned');
  },
  reportDeviceIssue(payload: { reason: string }) {
    if (config.USE_MOCKS) return mockResponse({ ok: true });
    return request('/devices/report-issue', { method: 'POST', body: payload });
  },
  getWorkHistory() {
    if (config.USE_MOCKS) return mockResponse(mockWorkHistory);
    return request<typeof mockWorkHistory>('/attendance/history');
  },
  getDocuments() {
    if (config.USE_MOCKS) return mockResponse(mockDocuments);
    return request<typeof mockDocuments>('/documents');
  },
};
