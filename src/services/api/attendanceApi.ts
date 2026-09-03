import { config } from '../../constants/config';
import { request, mockResponse } from './client';
import { mockAttendance } from '../../mock/attendance';

export const attendanceApi = {
  getSummary() {
    if (config.USE_MOCKS) return mockResponse(mockAttendance);
    return request<typeof mockAttendance>('/attendance/summary');
  },
  getStats() {
    if (config.USE_MOCKS) return mockResponse(mockAttendance.stats);
    return request<typeof mockAttendance.stats>('/attendance/stats');
  },
  getAttendance(query?: { month?: string; year?: string }) {
    if (config.USE_MOCKS) return mockResponse(mockAttendance);
    return request<typeof mockAttendance>('/attendance', { query });
  },
  punchIn(payload?: { latitude?: number; longitude?: number }) {
    if (config.USE_MOCKS) return mockResponse({ ok: true, time: new Date().toISOString() });
    return request<{ ok: boolean; time: string }>('/attendance/punch-in', {
      method: 'POST',
      body: payload ?? {},
    });
  },
  punchOut(payload?: { latitude?: number; longitude?: number }) {
    if (config.USE_MOCKS) return mockResponse({ ok: true, time: new Date().toISOString() });
    return request<{ ok: boolean; time: string }>('/attendance/punch-out', {
      method: 'POST',
      body: payload ?? {},
    });
  },
};
