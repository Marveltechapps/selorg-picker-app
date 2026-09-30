import { request } from './client';
import { mapDocumentDtos, mapDocuments } from './mappers';
import type { DocumentDto, KycDocumentSide, KycDocumentType } from '../../types/api';
import type { DocItem } from '../../types';
import { profileApi } from './profileApi';

export const documentApi = {
  async list(): Promise<DocItem[]> {
    return mapDocuments(await request('/documents'));
  },

  async listKyc(): Promise<DocumentDto[]> {
    return mapDocumentDtos(await request('/documents'));
  },

  upload(payload: { type: string; [key: string]: unknown }) {
    return request('/documents/upload', { method: 'POST', body: payload });
  },

  uploadKyc(
    type: KycDocumentType,
    photoUri: string,
    opts?: { side?: KycDocumentSide; fileName?: string; mimeType?: string },
  ) {
    return profileApi.uploadKycDocument(type, photoUri, opts);
  },
};
