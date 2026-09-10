import { config } from '../../constants/config';
import { buildMockHomeSummary } from '../../mock/home';
import { applyDummyShift } from '../../mock/dummyShift';
import { request, mockResponse } from './client';
import type { HomeSummaryDto, ShiftReadinessDto } from '../../types/api';

export const homeApi = {
  async getSummary(query?: { lat?: number; lng?: number; accuracyM?: number }) {
    if (config.USE_MOCKS) {
      return mockResponse<HomeSummaryDto>(buildMockHomeSummary());
    }
    const summary = await request<HomeSummaryDto>('/home/summary', {
      query: {
        lat: query?.lat,
        lng: query?.lng,
        accuracyM: query?.accuracyM,
      },
    });
    return config.USE_DUMMY_SHIFT ? applyDummyShift(summary) : summary;
  },

  readiness(query?: { lat?: number; lng?: number; accuracyM?: number }) {
    if (config.USE_MOCKS || config.USE_DUMMY_SHIFT) {
      return mockResponse<ShiftReadinessDto>({ ready: true, accuracyM: 8, onSite: true });
    }
    return request<ShiftReadinessDto>('/shifts/readiness', {
      query: {
        lat: query?.lat,
        lng: query?.lng,
        accuracyM: query?.accuracyM,
      },
    });
  },
};
