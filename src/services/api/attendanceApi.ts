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
};
