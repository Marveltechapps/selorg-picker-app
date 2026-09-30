import { request } from './client';
import type { BankAccountDto } from '../../types/api';

export const bankApi = {
  async listAccounts(): Promise<BankAccountDto[]> {
    const rows = await request<BankAccountDto[]>('/bank/accounts');
    return Array.isArray(rows) ? rows : [];
  },
  addAccount(payload: {
    accountNumber?: string;
    ifsc?: string;
    holderName?: string;
    holder?: string;
    bank?: string;
    acc?: string;
  }) {
    return request('/bank/accounts', {
      method: 'POST',
      body: {
        holder: payload.holder || payload.holderName,
        bank: payload.bank,
        acc: payload.acc || payload.accountNumber,
        ifsc: payload.ifsc,
      },
    });
  },
  updateAccount(accountId: string, payload: Record<string, unknown>) {
    return request(`/bank/accounts/${accountId}`, { method: 'PUT', body: payload });
  },
  setDefault(accountId: string) {
    return request(`/bank/accounts/${accountId}/set-default`, { method: 'PUT' });
  },
  deleteAccount(accountId: string) {
    return request(`/bank/accounts/${accountId}/delete`, { method: 'POST' });
  },
  verify(payload: {
    accountNumber: string;
    ifsc: string;
    holder?: string;
    accountId?: string;
  }) {
    return request<{ valid: boolean; holderName: string | null }>('/bank/verify', {
      method: 'POST',
      body: {
        accountNumber: payload.accountNumber,
        ifsc: payload.ifsc,
        ...(payload.holder ? { holder: payload.holder } : {}),
        ...(payload.accountId ? { accountId: payload.accountId } : {}),
      },
    });
  },
};
