import { config } from '../../constants/config';
import { request, mockResponse } from './client';
import { mockFaqs } from '../../mock/faqs';

export const supportApi = {
  faqs() {
    if (config.USE_MOCKS) return mockResponse(mockFaqs);
    return request<typeof mockFaqs>('/faq');
  },
  listTickets() {
    if (config.USE_MOCKS) return mockResponse([]);
    return request<unknown[]>('/support/tickets');
  },
  createTicket(payload: { subject: string; description: string; category?: string }) {
    if (config.USE_MOCKS) return mockResponse({ ok: true, id: 'mock-ticket' });
    return request<{ ok: boolean; id: string }>('/support/tickets', {
      method: 'POST',
      body: payload,
    });
  },
  reportIssue(payload: { type: string; description: string }) {
    if (config.USE_MOCKS) return mockResponse({ ok: true });
    return request('/issues', { method: 'POST', body: payload });
  },
  sendMessage(payload: { text: string }) {
    if (config.USE_MOCKS) return mockResponse({ ok: true });
    return request('/support/tickets', {
      method: 'POST',
      body: { subject: 'Chat message', description: payload.text, category: 'general' },
    });
  },
};
