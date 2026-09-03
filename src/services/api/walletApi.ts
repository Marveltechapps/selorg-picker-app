import { config } from '../../constants/config';
import { request, mockResponse } from './client';
import { mockPayouts, mockWalletSummary } from '../../mock/payouts';

export const walletApi = {
  getBalance() {
    if (config.USE_MOCKS) return mockResponse(mockWalletSummary);
    return request<typeof mockWalletSummary>('/wallet/balance');
  },
  getHistory() {
    if (config.USE_MOCKS) return mockResponse(mockPayouts);
    return request<typeof mockPayouts>('/wallet/history');
  },
  withdraw(payload: { amount: number; idempotencyKey: string; bankAccountId?: string }) {
    if (config.USE_MOCKS) return mockResponse({ id: payload.idempotencyKey, status: 'PENDING' as const });
    return request<{ id: string; status: 'PENDING' | 'APPROVED' | 'PAID' | 'REJECTED' }>('/wallet/withdraw', {
      method: 'POST',
      body: payload,
    });
  },
};
