import { request } from './client';
import type { BreakStatusDto, ShiftBookingResultDto, ShiftReadinessDto, ShiftSlotDto } from '../../types/api';

export const shiftApi = {
  /**
   * Picker-role slots of the authenticated picker's own dark store. The backend
   * resolves the store and role from the session — neither is sent from here.
   */
  listAvailable(query: { view?: 'upcoming'; date?: string } = { view: 'upcoming' }) {
    return request<ShiftSlotDto[]>('/shifts/available', { query });
  },
  listMy() {
    return request<unknown[]>('/shifts/my');
  },
  readiness(query?: { lat?: number; lng?: number; accuracyM?: number; shiftId?: string }) {
    return request<ShiftReadinessDto>('/shifts/readiness', {
      query: { lat: query?.lat, lng: query?.lng, accuracyM: query?.accuracyM, shiftId: query?.shiftId },
    });
  },
  select(shiftId: string) {
    return request<ShiftBookingResultDto>('/shifts/select', { method: 'POST', body: { shiftId } });
  },
  start(payload?: { shiftId?: string; latitude?: number; longitude?: number; accuracyM?: number; mocked?: boolean }) {
    const path = payload?.shiftId ? `/shifts/${payload.shiftId}/start` : '/shifts/start';
    return request(path, {
      method: 'POST',
      body: {
        latitude: payload?.latitude,
        longitude: payload?.longitude,
        lat: payload?.latitude,
        lng: payload?.longitude,
        accuracyM: payload?.accuracyM,
        mocked: payload?.mocked,
        shiftId: payload?.shiftId,
        ...(payload?.latitude != null && payload?.longitude != null
          ? { location: { latitude: payload.latitude, longitude: payload.longitude } }
          : {}),
      },
    });
  },
  end(payload?: { shiftId?: string; latitude?: number; longitude?: number }) {
    const path = payload?.shiftId ? `/shifts/${payload.shiftId}/end` : '/shifts/end';
    return request(path, {
      method: 'POST',
      body: {
        latitude: payload?.latitude,
        longitude: payload?.longitude,
        lat: payload?.latitude,
        lng: payload?.longitude,
        shiftId: payload?.shiftId,
        ...(payload?.latitude != null && payload?.longitude != null
          ? { location: { latitude: payload.latitude, longitude: payload.longitude } }
          : {}),
      },
    });
  },
  startBreak() {
    return request<BreakStatusDto>('/shifts/break/start', { method: 'POST' });
  },
  endBreak() {
    return request<BreakStatusDto>('/shifts/break/end', { method: 'POST' });
  },
  ping() {
    return request('/presence/ping', { method: 'POST' });
  },
  heartbeat() {
    return request('/heartbeat', { method: 'POST' });
  },
};
