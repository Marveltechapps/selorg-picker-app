import { config } from '../../constants/config';
import { request, mockResponse } from './client';
import { mockFaqs } from '../../mock/faqs';

export const supportApi = {
  faqs() {
    if (config.USE_MOCKS) return mockResponse(mockFaqs);
    return request<typeof mockFaqs>('/support/faqs');
  },
  sendMessage(payload: { text: string }) {
    if (config.USE_MOCKS) return mockResponse({ ok: true });
    return request('/support/chat', { method: 'POST', body: payload });
  },
};
