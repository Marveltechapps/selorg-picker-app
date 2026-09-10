import { config } from '../../constants/config';
import { endDummyShift, startDummyShift } from '../../mock/dummyShift';
import { request, mockResponse } from './client';
import type { ShiftReadinessDto } from '../../types/api';

const useLocalShift = () => config.USE_MOCKS || config.USE_DUMMY_SHIFT;

export const shiftApi = {
  listAvailable(query?: { warehouseKey?: string }) {
    if (useLocalShift()) {
      return mockResponse([
        { id: 'dummy-fullday', title: 'Full day · 12:00 AM – 11:59 PM', sub: 'Dummy 24h shift' },
      ]);
    }
    return request<unknown[]>('/shifts/available', { query });
  },
  listMy() {
    if (useLocalShift()) {
      return mockResponse([
        { id: 'dummy-fullday', title: 'Full day · 12:00 AM – 11:59 PM', sub: 'Dummy 24h shift' },
      ]);
    }
    return request<unknown[]>('/shifts/my');
  },
  readiness(query?: { lat?: number; lng?: number; accuracyM?: number }) {
    if (useLocalShift()) {
      return mockResponse<ShiftReadinessDto>({ ready: true, accuracyM: 8, onSite: true });
    }
    return request<ShiftReadinessDto>('/shifts/readiness', {
      query: { lat: query?.lat, lng: query?.lng, accuracyM: query?.accuracyM },
    });
  },
  select(shiftId: string) {
    if (useLocalShift()) return mockResponse({ ok: true });
    return request('/shifts/select', { method: 'POST', body: { shiftId } });
  },
  start(payload?: { shiftId?: string; latitude?: number; longitude?: number }) {
    if (useLocalShift()) {
      startDummyShift();
      return mockResponse({ ok: true, startedAt: Date.now() });
    }
    const path = payload?.shiftId ? `/shifts/${payload.shiftId}/start` : '/shifts/start';
    return request(path, {
      method: 'POST',
      body: {
        latitude: payload?.latitude,
        longitude: payload?.longitude,
        shiftId: payload?.shiftId,
      },
    });
  },
  end(payload?: { shiftId?: string; latitude?: number; longitude?: number }) {
    if (useLocalShift()) {
      endDummyShift();
      return mockResponse({ ok: true });
    }
    const path = payload?.shiftId ? `/shifts/${payload.shiftId}/end` : '/shifts/end';
    return request(path, {
      method: 'POST',
      body: {
        latitude: payload?.latitude,
        longitude: payload?.longitude,
        shiftId: payload?.shiftId,
      },
    });
  },
  startBreak() {
    if (useLocalShift()) return mockResponse({ ok: true });
    return request('/shifts/break/start', { method: 'POST' });
  },
  endBreak() {
    if (useLocalShift()) return mockResponse({ ok: true });
    return request('/shifts/break/end', { method: 'POST' });
  },
  ping() {
    if (useLocalShift()) return mockResponse({ ok: true });
    return request('/presence/ping', { method: 'POST' });
  },
  heartbeat() {
    if (useLocalShift()) return mockResponse({ ok: true });
    return request('/heartbeat', { method: 'POST' });
  },
};
