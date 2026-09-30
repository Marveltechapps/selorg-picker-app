import { request } from './client';
import { mapChatMessages } from './mappers';
import type { ChatThreadDto, PreferencesDto } from '../../types/api';
import type { ChatMessage, Faq, SettingsState } from '../../types';

export const supportApi = {
  async faqs(query?: { category?: string }): Promise<Faq[]> {
    const rows = await request<Faq[]>('/faq', { query: { category: query?.category || 'picker' } });
    return Array.isArray(rows) ? rows : [];
  },

  listTickets() {
    return request('/support/tickets');
  },

  createTicket(payload: { subject: string; description: string; category?: string }) {
    return request('/support/tickets', {
      method: 'POST',
      body: {
        subject: payload.subject,
        message: payload.description,
        description: payload.description,
        category: payload.category || 'other',
      },
    });
  },

  reportIssue(payload: { type: string; description: string; reason?: string }) {
    return request('/issues', {
      method: 'POST',
      body: {
        type: payload.type,
        description: payload.description,
        reason: payload.reason || payload.description,
      },
    });
  },

  async getChatMessages(): Promise<ChatMessage[]> {
    const thread = await request<ChatThreadDto>('/support/chat/messages');
    return mapChatMessages(thread);
  },

  async sendMessage(payload: { text: string }): Promise<ChatMessage> {
    const sent = await request<{ text: string; createdAt: string; me: boolean }>('/support/chat/messages', {
      method: 'POST',
      body: { text: payload.text },
    });
    return {
      who: 'me',
      text: sent.text || payload.text,
      time: new Date(sent.createdAt || Date.now()).toLocaleTimeString('en-IN', {
        hour: 'numeric',
        minute: '2-digit',
      }),
    };
  },

  getPreferences() {
    return request<PreferencesDto>('/settings/preferences');
  },

  updatePreferences(payload: Partial<SettingsState> & { language?: string }) {
    return request<PreferencesDto>('/settings/preferences', { method: 'PUT', body: payload });
  },
};
