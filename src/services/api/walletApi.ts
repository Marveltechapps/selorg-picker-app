import { config } from '../../constants/config';
import { request, mockResponse } from './client';
import { mockPayouts, mockWalletSummary } from '../../mock/payouts';

export const walletApi = {
  getWallet() {
    if (config.USE_MOCKS) return mockResponse(mockWalletSummary);
    return request<typeof mockWalletSummary>('/wallet');
  },
  getBalance() {
    if (config.USE_MOCKS) return mockResponse(mockWalletSummary);
    return request<typeof mockWalletSummary>('/wallet/balance');
  },
  getTransactions(query?: { page?: number; limit?: number }) {
    if (config.USE_MOCKS) return mockResponse(mockPayouts);
    return request<typeof mockPayouts>('/wallet/transactions', { query });
  },
  getTransaction(transactionId: string) {
    if (config.USE_MOCKS) return mockResponse(null);
    return request(`/wallet/transactions/${transactionId}`);
  },
  getEarningsBreakdown() {
    if (config.USE_MOCKS) return mockResponse(mockWalletSummary);
    return request<typeof mockWalletSummary>('/wallet/earnings-breakdown');
  },
  getHistory() {
    if (config.USE_MOCKS) return mockResponse(mockPayouts);
    return request<typeof mockPayouts>('/wallet/history');
  },
  withdraw(payload: { amount: number; idempotencyKey: string; bankAccountId?: string }) {
    if (config.USE_MOCKS) return mockResponse({ id: payload.idempotencyKey, status: 'PENDING' as const });
    return request<{ id: string; status: 'PENDING' | 'APPROVED' | 'PAID' | 'REJECTED' }>('/wallet/withdraw', {
      method: 'POST',
      body: { amount: payload.amount, accountId: payload.bankAccountId },
    });
  },
  deposit(payload: { amount: number; method: string }) {
    if (config.USE_MOCKS) return mockResponse({ ok: true });
    return request('/wallet/deposit', { method: 'POST', body: payload });
  },
};
