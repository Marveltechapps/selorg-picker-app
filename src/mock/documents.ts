import type { DocItem } from '../types';
import type { KycDocumentType } from '../types/api';

export type DocDef = {
  code: KycDocumentType;
  label: string;
  /** Shown under the title when nothing uploaded yet. */
  sub: string;
};

/** Aadhaar + PAN need front & back; others are a single front photo. */
export const TWO_SIDED_DOC_CODES: readonly KycDocumentType[] = ['aadhar', 'pan'];

/** Order matches the Documents screen list (insurance → RC → DL → PAN → Aadhaar). */
export const DOC_LIST: DocDef[] = [
  { code: 'ins', label: 'Insurance', sub: 'Front photo only' },
  { code: 'rc', label: 'Registration certificate', sub: 'Front photo only' },
  { code: 'dl', label: 'Driving licence', sub: 'Front photo only' },
  { code: 'pan', label: 'PAN card', sub: 'Front & back photo' },
  { code: 'aadhar', label: 'Aadhaar card', sub: 'Front & back photo' },
];

export const mockDocuments: DocItem[] = [
  { id: 'ins', name: 'Insurance', num: 'Not uploaded', verified: false, pending: true },
  { id: 'rc', name: 'Registration certificate', num: 'Not uploaded', verified: false, pending: true },
  { id: 'dl', name: 'Driving licence', num: 'Not uploaded', verified: false, pending: true },
  { id: 'pan', name: 'PAN card', num: 'Not uploaded', verified: false, pending: true },
  { id: 'aadhar', name: 'Aadhaar card', num: 'Not uploaded', verified: false, pending: true },
];
