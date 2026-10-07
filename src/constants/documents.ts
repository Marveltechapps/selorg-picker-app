import type { KycDocumentType } from '../types/api';

export type DocDef = {
  code: KycDocumentType;
  label: string;
  /** Shown under the title when nothing uploaded yet. */
  sub: string;
};

/** Must match the backend's PICKER_TWO_SIDED_DOCUMENT_TYPES — KYC is verified only when both sides are approved. */
export const TWO_SIDED_DOC_CODES: readonly KycDocumentType[] = ['aadhar', 'pan'];

/** Order matches the Documents screen: Aadhaar → PAN → Driving licence. */
export const DOC_LIST: DocDef[] = [
  { code: 'aadhar', label: 'Aadhaar card', sub: 'Not uploaded' },
  { code: 'pan', label: 'PAN card', sub: 'Not uploaded' },
  { code: 'dl', label: 'Driving licence', sub: 'Not uploaded' },
];
