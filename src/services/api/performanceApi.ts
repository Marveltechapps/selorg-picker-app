import { request } from './client';
import type { PerformanceDto, PerformancePeriodKey } from '../../types/api';

export interface PerformanceQuery {
  period?: PerformancePeriodKey;
  /** `YYYY-MM-DD`, only with `period: 'custom'`. */
  from?: string;
  to?: string;
}

export const performanceApi = {
  get(query?: PerformanceQuery) {
    return request<PerformanceDto>('/performance/summary', { query: query ? { ...query } : undefined });
  },
  getSummary(query?: PerformanceQuery) {
    return request<PerformanceDto>('/performance/summary', { query: query ? { ...query } : undefined });
  },
  getHistory() {
    return request('/performance/history');
  },
};
