import { request } from './client';
import type { HomeSummaryDto, ShiftReadinessDto } from '../../types/api';

export const homeApi = {
  async getSummary(query?: { lat?: number; lng?: number; accuracyM?: number }) {
    return request<HomeSummaryDto>('/home/summary', {
      query: {
        lat: query?.lat,
        lng: query?.lng,
        accuracyM: query?.accuracyM,
      },
    });
  },

  readiness(query?: { lat?: number; lng?: number; accuracyM?: number }) {
    return request<ShiftReadinessDto>('/shifts/readiness', {
      query: {
        lat: query?.lat,
        lng: query?.lng,
        accuracyM: query?.accuracyM,
      },
    });
  },
};
