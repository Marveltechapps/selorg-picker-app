import { request } from './client';
import type { PerformanceDto } from '../../types/api';

export const performanceApi = {
  get() {
    return request<PerformanceDto>('/performance/summary');
  },
  getSummary() {
    return request<PerformanceDto>('/performance/summary');
  },
  getHistory() {
    return request('/performance/history');
  },
};
