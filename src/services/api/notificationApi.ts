import { Platform } from 'react-native';
import { config } from '../../constants/config';
import { request, requestPaginated } from './client';
import type { AppNotification } from '../../types';

export const notificationApi = {
  async list(query?: { page?: number; limit?: number }): Promise<AppNotification[]> {
    const { items } = await requestPaginated<AppNotification>('/notifications', { query });
    return items;
  },
  async listPage(page: number, limit = 20): Promise<{ items: AppNotification[]; hasMore: boolean }> {
    const { items, pagination } = await requestPaginated<AppNotification>('/notifications', {
      query: { page, limit },
    });
    return {
      items,
      hasMore: pagination ? Boolean(pagination.hasNextPage) : items.length >= limit,
    };
  },
  markAllRead() {
    return request('/notifications/read-all', { method: 'PUT' });
  },
  markRead(notificationId: string) {
    return request(`/notifications/${encodeURIComponent(notificationId)}/read`, { method: 'PUT' });
  },
  registerPushToken(payload: { token: string; platform: 'ios' | 'android'; deviceId?: string }) {
    return request('/push-token', {
      method: 'POST',
      body: {
        token: payload.token,
        platform: payload.platform,
        deviceId: payload.deviceId,
        appVersion: config.appVersion,
      },
    });
  },
};

/** Drop this device's token on the server. Logout calls this while the session is still valid. */
export async function unregisterDevicePushToken(): Promise<void> {
  await request('/push-token', { method: 'DELETE' });
}

/** Register a real device push token when provided by FCM/APNs (no fake tokens). */
export async function registerDevicePushToken(token: string | null | undefined): Promise<void> {
  const trimmed = String(token || '').trim();
  if (!trimmed) return;
  await notificationApi.registerPushToken({
    token: trimmed,
    platform: Platform.OS === 'ios' ? 'ios' : 'android',
  });
}
