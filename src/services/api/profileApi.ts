import { config } from '../../constants/config';
import { request, mockResponse } from './client';
import { mapDeviceResponse, mapDocumentDtos, mapDocuments, toIsoDob } from './mappers';
import { normalizePickerGender } from '../../utils/gender';
import type {
  AssignedDeviceDto,
  DocumentDto,
  KycDocumentSide,
  KycDocumentType,
  Picker,
  WorkHistoryDto,
} from '../../types/api';
import type { DocItem } from '../../types';
import { mockDocuments } from '../../mock/documents';

export const profileApi = {
  getProfile() {
    if (config.USE_MOCKS) {
      return mockResponse<Picker>({
        id: '0000',
        name: '',
        phone: '',
        email: '',
        status: 'PENDING',
        memberSince: '',
        hub: '',
        role: 'Picker',
      });
    }
    return request<Picker>('/user/profile');
  },

  getOverview() {
    if (config.USE_MOCKS) return mockResponse(null);
    return request('/user/profile/overview');
  },

  updateProfile(data: Record<string, unknown>) {
    if (config.USE_MOCKS) return mockResponse({ ok: true, ...data });
    const body = { ...data };
    if (typeof body.dob === 'string') body.dob = toIsoDob(body.dob);
    if (typeof body.gender === 'string') {
      const gender = normalizePickerGender(body.gender);
      if (gender) body.gender = gender;
      else delete body.gender;
    }
    return request<Picker>('/user/profile', { method: 'PUT', body });
  },

  setUpi(upi: string) {
    if (config.USE_MOCKS) {
      return mockResponse({
        upiId: upi,
        upiName: null as string | null,
        upiPayoutVerificationStatus: 'pending' as const,
        upiPayoutRejectionReason: null as string | null,
        upiPayoutSubmittedAt: new Date().toISOString() as string | null,
      });
    }
    return request<{
      upiId: string;
      upiName: string | null;
      upiPayoutVerificationStatus: 'none' | 'pending' | 'verified' | 'rejected';
      upiPayoutRejectionReason: string | null;
      upiPayoutSubmittedAt: string | null;
    }>('/user/upi', { method: 'PUT', body: { upi } });
  },

  save(section: 'edit' | 'personal' | 'bank', data: Record<string, unknown>) {
    if (config.USE_MOCKS) return mockResponse({ ok: true, section, data });
    if (section === 'bank') {
      return request('/bank/accounts', {
        method: 'POST',
        body: {
          holder: data.holder,
          bank: data.bank,
          acc: data.acc,
          ifsc: data.ifsc,
        },
      });
    }
    const body = { ...data };
    if (typeof body.dob === 'string') body.dob = toIsoDob(String(body.dob));
    if (typeof body.gender === 'string') {
      const gender = normalizePickerGender(body.gender);
      if (gender) body.gender = gender;
      else delete body.gender;
    }
    return request('/user/profile', { method: 'PUT', body });
  },

  async getDevice(): Promise<AssignedDeviceDto> {
    if (config.USE_MOCKS) return mockResponse({ device: null, rows: [] });
    const raw = await request<unknown>('/devices/assigned');
    return mapDeviceResponse(raw);
  },

  acknowledgeDeviceCollection(deviceId?: string) {
    if (config.USE_MOCKS) return mockResponse({ acknowledged: true });
    return request('/devices/collection-complete', {
      method: 'POST',
      body: deviceId ? { deviceId } : {},
    });
  },

  returnDevice() {
    if (config.USE_MOCKS) return mockResponse({ returned: true });
    return request('/devices/return', { method: 'POST' });
  },

  getWorkHistory(query?: { month?: string }) {
    if (config.USE_MOCKS) {
      return mockResponse<WorkHistoryDto>({ month: '', summary: { present: '0', overtime: '0h', total: '0h' }, rows: [] });
    }
    return request<WorkHistoryDto>('/attendance', { query: { ...query, view: 'history' } });
  },

  async getDocuments(): Promise<DocItem[]> {
    if (config.USE_MOCKS) return mockResponse(mockDocuments);
    const raw = await request<unknown>('/documents');
    return mapDocuments(raw);
  },

  async listKycDocuments(): Promise<DocumentDto[]> {
    if (config.USE_MOCKS) return mockResponse([]);
    const raw = await request<unknown>('/documents');
    return mapDocumentDtos(raw);
  },

  /** Multipart KYC upload — form field `file`, plus `type` and optional `side` (Aadhaar / PAN). */
  uploadKycDocument(
    type: KycDocumentType,
    photoUri: string,
    opts?: { side?: KycDocumentSide; fileName?: string; mimeType?: string },
  ): Promise<DocumentDto> {
    if (config.USE_MOCKS) {
      return mockResponse({
        id: `mock-${type}-${opts?.side || 'file'}`,
        type,
        side: opts?.side ?? null,
        url: photoUri,
        status: 'pending',
        fileName: opts?.fileName,
      });
    }

    const ext = (opts?.fileName || photoUri).split('.').pop()?.toLowerCase();
    const mime =
      opts?.mimeType ||
      (ext === 'png'
        ? 'image/png'
        : ext === 'webp'
          ? 'image/webp'
          : ext === 'heic' || ext === 'heif'
            ? 'image/heic'
            : 'image/jpeg');
    const name =
      opts?.fileName ||
      `${type}${opts?.side ? `-${opts.side}` : ''}.${
        ext === 'png' || ext === 'webp' || ext === 'heic' ? ext : 'jpg'
      }`;

    const form = new FormData();
    form.append('file', {
      uri: photoUri,
      type: mime,
      name,
    } as unknown as Blob);
    form.append('documentType', type);
    form.append('type', type);
    if (opts?.side) form.append('side', opts.side);
    form.append('fileName', name);

    return request<DocumentDto>('/documents', {
      method: 'POST',
      body: form,
      formData: true,
    });
  },

  /** Profile avatar — POST /uploads with purpose=avatar (updates user.photoUri). */
  uploadAvatar(
    photoUri: string,
    opts?: { fileName?: string; mimeType?: string },
  ): Promise<{ url: string; fileName?: string; mimeType?: string; sizeBytes?: number }> {
    if (config.USE_MOCKS) {
      return mockResponse({ url: photoUri, fileName: opts?.fileName || 'avatar.jpg' });
    }

    const ext = (opts?.fileName || photoUri).split('.').pop()?.toLowerCase();
    const mime =
      opts?.mimeType ||
      (ext === 'png'
        ? 'image/png'
        : ext === 'webp'
          ? 'image/webp'
          : ext === 'heic' || ext === 'heif'
            ? 'image/heic'
            : 'image/jpeg');
    const name =
      opts?.fileName ||
      `avatar.${ext === 'png' || ext === 'webp' || ext === 'heic' ? ext : 'jpg'}`;

    const form = new FormData();
    form.append('file', {
      uri: photoUri,
      type: mime,
      name,
    } as unknown as Blob);
    form.append('purpose', 'avatar');
    form.append('fileName', name);

    return request('/uploads', {
      method: 'POST',
      body: form,
      formData: true,
    });
  },

  /** Face capture — POST /uploads with purpose=face (does not change avatar). */
  uploadFace(
    photoUri: string,
    opts?: { fileName?: string; mimeType?: string },
  ): Promise<{ url: string; fileName?: string; mimeType?: string; sizeBytes?: number }> {
    if (config.USE_MOCKS) {
      return mockResponse({ url: photoUri, fileName: opts?.fileName || 'face.jpg' });
    }

    const ext = (opts?.fileName || photoUri).split('.').pop()?.toLowerCase();
    const mime =
      opts?.mimeType ||
      (ext === 'png'
        ? 'image/png'
        : ext === 'webp'
          ? 'image/webp'
          : ext === 'heic' || ext === 'heif'
            ? 'image/heic'
            : 'image/jpeg');
    const name =
      opts?.fileName ||
      `face.${ext === 'png' || ext === 'webp' || ext === 'heic' ? ext : 'jpg'}`;

    const form = new FormData();
    form.append('file', {
      uri: photoUri,
      type: mime,
      name,
    } as unknown as Blob);
    form.append('purpose', 'face');
    form.append('fileName', name);

    return request('/uploads', {
      method: 'POST',
      body: form,
      formData: true,
    });
  },

  uploadDocument(payload: { type: string; [key: string]: unknown }) {
    if (config.USE_MOCKS) return mockResponse({ ok: true });
    return request('/documents/upload', { method: 'POST', body: payload });
  },

  requestAccountDeletion(reason?: string) {
    if (config.USE_MOCKS) return mockResponse({ requested: true });
    return request('/account/delete-request', { method: 'POST', body: { reason } });
  },

  reportDeviceIssue(payload: { reason: string }) {
    if (config.USE_MOCKS) return mockResponse({ ok: true });
    return request('/issues', {
      method: 'POST',
      body: { type: 'device', reason: payload.reason, description: payload.reason },
    });
  },
};
