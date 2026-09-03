import { config } from '../../constants/config';
import { request, mockResponse } from './client';
import { mockPerformance } from '../../mock/performance';

export const performanceApi = {
  get() {
    if (config.USE_MOCKS) return mockResponse(mockPerformance);
    return request<typeof mockPerformance>('/performance');
  },
  getSummary() {
    if (config.USE_MOCKS) return mockResponse(mockPerformance);
    return request<typeof mockPerformance>('/performance/summary');
  },
  getHistory() {
    if (config.USE_MOCKS) return mockResponse(mockPerformance);
    return request<typeof mockPerformance>('/performance/history');
  },
};
