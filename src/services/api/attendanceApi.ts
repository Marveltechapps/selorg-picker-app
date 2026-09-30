import { request } from './client';
import type { AttendanceSummaryDto, WalletBalanceDto } from '../../types/api';
import type { Payout } from '../../types';

export const attendanceApi = {
  getSummary(query?: { month?: string }) {
    return request<AttendanceSummaryDto>('/attendance/summary', { query });
  },
  getStats(query?: { month?: string }) {
    return request<{ presentDays: number; halfDays: number; otHours: number }>('/attendance/stats', { query });
  },
  getAttendance(query?: { month?: string }) {
    return request<AttendanceSummaryDto>('/attendance/summary', { query });
  },
  punchIn(payload?: { latitude?: number; longitude?: number; shiftId?: string }) {
    return request('/attendance/punch-in', { method: 'POST', body: payload ?? {} });
  },
  punchOut(payload?: { latitude?: number; longitude?: number }) {
    return request('/attendance/punch-out', { method: 'POST', body: payload ?? {} });
  },
};

// Re-export wallet helpers used by payouts (types kept local to avoid cycles)
export type { WalletBalanceDto, Payout };
