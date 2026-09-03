import { config } from '../../constants/config';
import { request, mockResponse } from './client';
import { mockNotifications } from '../../mock/notifications';

export const notificationApi = {
  list() {
    if (config.USE_MOCKS) return mockResponse(mockNotifications);
    return request<typeof mockNotifications>('/notifications');
  },
  markAllRead() {
    if (config.USE_MOCKS) return mockResponse({ ok: true });
    return request('/notifications/read-all', { method: 'PUT' });
  },
  markRead(notificationId: string) {
    if (config.USE_MOCKS) return mockResponse({ ok: true });
    return request(`/notifications/${notificationId}/read`, { method: 'PUT' });
  },
  registerPushToken(payload: { token: string; platform: 'ios' | 'android' }) {
    if (config.USE_MOCKS) return mockResponse({ ok: true });
    return request('/push-token', { method: 'POST', body: payload });
  },
};
