import { config } from '../../constants/config';
import { request, mockResponse } from './client';
import { mockDocuments } from '../../mock/documents';

export const documentApi = {
  list() {
    if (config.USE_MOCKS) return mockResponse(mockDocuments);
    return request<typeof mockDocuments>('/documents');
  },
  upload(payload: { type: string; [key: string]: unknown }) {
    if (config.USE_MOCKS) return mockResponse({ ok: true, id: 'mock-doc' });
    return request<{ ok: boolean; id: string }>('/documents/upload', {
      method: 'POST',
      body: payload,
    });
  },
};
