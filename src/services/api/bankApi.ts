import { config } from '../../constants/config';
import { request, mockResponse } from './client';

export const bankApi = {
  listAccounts() {
    if (config.USE_MOCKS) return mockResponse([]);
    return request<unknown[]>('/bank/accounts');
  },
  addAccount(payload: { accountNumber: string; ifsc: string; holderName: string }) {
    if (config.USE_MOCKS) return mockResponse({ ok: true, id: 'mock-account' });
    return request<{ ok: boolean; id: string }>('/bank/accounts', {
      method: 'POST',
      body: payload,
    });
  },
  updateAccount(accountId: string, payload: Record<string, unknown>) {
    if (config.USE_MOCKS) return mockResponse({ ok: true });
    return request(`/bank/accounts/${accountId}`, { method: 'PUT', body: payload });
  },
  setDefault(accountId: string) {
    if (config.USE_MOCKS) return mockResponse({ ok: true });
    return request(`/bank/accounts/${accountId}/set-default`, { method: 'PUT' });
  },
  deleteAccount(accountId: string) {
    if (config.USE_MOCKS) return mockResponse({ ok: true });
    return request(`/bank/accounts/${accountId}/delete`, { method: 'POST' });
  },
  verify(payload: { accountNumber: string; ifsc: string }) {
    if (config.USE_MOCKS) return mockResponse({ valid: true, holderName: 'Mock Holder' });
    return request<{ valid: boolean; holderName: string }>('/bank/verify', {
      method: 'POST',
      body: payload,
    });
  },
};
