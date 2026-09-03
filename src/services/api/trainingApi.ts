import { config } from '../../constants/config';
import { request, mockResponse } from './client';
import { mockProfileTraining } from '../../mock/training';

export const trainingApi = {
  listVideos() {
    if (config.USE_MOCKS) return mockResponse(mockProfileTraining);
    return request<typeof mockProfileTraining>('/training/videos');
  },
  getVideo(videoId: string) {
    if (config.USE_MOCKS) return mockResponse(mockProfileTraining[0] ?? null);
    return request(`/training/videos/${videoId}`);
  },
  getProgress() {
    if (config.USE_MOCKS) return mockResponse({ completed: [], total: 0 });
    return request<{ completed: string[]; total: number }>('/training/user-progress');
  },
  watchProgress(payload: { videoId: string; progress: number }) {
    if (config.USE_MOCKS) return mockResponse({ ok: true });
    return request('/training/watch-progress', { method: 'PUT', body: payload });
  },
  markComplete(videoId: string) {
    if (config.USE_MOCKS) return mockResponse({ ok: true, videoId });
    return request(`/training/complete/${videoId}`, { method: 'POST' });
  },
  completeModule(moduleId: string) {
    if (config.USE_MOCKS) return mockResponse({ ok: true });
    return request(`/training/modules/${moduleId}/complete`, { method: 'POST' });
  },
  submitAssessment(payload: { answers: unknown[] }) {
    if (config.USE_MOCKS) return mockResponse({ ok: true, passed: true });
    return request<{ ok: boolean; passed: boolean }>('/training/assessment', {
      method: 'POST',
      body: payload,
    });
  },
  /** @deprecated use listVideos() */
  modules() {
    return this.listVideos();
  },
};
