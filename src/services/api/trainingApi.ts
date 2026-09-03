import { config } from '../../constants/config';
import { request, mockResponse } from './client';
import { mockProfileTraining } from '../../mock/training';

export const trainingApi = {
  modules() {
    if (config.USE_MOCKS) return mockResponse(mockProfileTraining);
    return request<typeof mockProfileTraining>('/training/modules');
  },
  markComplete(index: number) {
    if (config.USE_MOCKS) return mockResponse({ ok: true, index });
    return request('/training/complete', { method: 'POST', body: { index } });
  },
};
