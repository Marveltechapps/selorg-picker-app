import { request } from './client';

export interface HubChangeStatus {
  current: { id: string | null; name: string | null; address: string | null };
  locked: boolean;
  request: {
    status: 'pending' | 'rejected';
    toHubKey: string;
    toHubName: string;
    fromHubName: string | null;
    reason: string;
    requestedAt: string;
    decisionNote: string | null;
  } | null;
  notice: {
    fromHubName: string | null;
    toHubName: string;
    changedAt: string;
    acknowledged: boolean;
  } | null;
}

export interface HubOption {
  id: string;
  name: string;
  address?: string | null;
}

export const hubChangeApi = {
  get() {
    return request<HubChangeStatus>('/hub-change');
  },
  requestChange(hubId: string, reason: string) {
    return request<HubChangeStatus>('/hub-change', { method: 'POST', body: { hubId, reason } });
  },
  acknowledge() {
    return request<HubChangeStatus>('/hub-change/acknowledge', { method: 'POST', body: {} });
  },
  async hubs(): Promise<HubOption[]> {
    const rows = await request<Array<HubOption & { title?: string; sub?: string }>>('/work-locations');
    return (Array.isArray(rows) ? rows : []).flatMap((hub) => {
      const id = String(hub.id || '').trim();
      if (!id) return [];
      return [{
        id,
        name: hub.name || hub.title || id,
        address: hub.address || hub.sub || null,
      }];
    });
  },
};
