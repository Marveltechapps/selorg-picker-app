import { request } from './client';
import { mapTrainingModule } from './mappers';
import type { TrainingModuleDto } from '../../types/api';

export const trainingApi = {
  async listVideos(): Promise<TrainingModuleDto[]> {
    const rows = await request<TrainingModuleDto[]>('/training/videos');
    return (Array.isArray(rows) ? rows : []).map(mapTrainingModule);
  },
  getVideo(videoId: string) {
    return request(`/training/videos/${encodeURIComponent(videoId)}`);
  },
  getProgress() {
    return request<{ completed: string[]; total: number }>('/training/user-progress');
  },
  watchProgress(payload: { videoId: string; progress: number }) {
    return request('/training/watch-progress', { method: 'PUT', body: payload });
  },
  markComplete(videoId: string) {
    return request(`/training/complete/${encodeURIComponent(videoId)}`, { method: 'POST' });
  },
  completeModule(moduleId: string) {
    return request(`/training/modules/${encodeURIComponent(moduleId)}/complete`, { method: 'POST' });
  },
  submitAssessment(payload: { answers: unknown[] }) {
    return request<{ ok: boolean; passed: boolean }>('/training/assessment', {
      method: 'POST',
      body: payload,
    });
  },
  modules() {
    return this.listVideos();
  },
};
