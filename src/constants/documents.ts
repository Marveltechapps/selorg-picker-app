import type { KycDocumentType } from '../types/api';

export type DocDef = {
  code: KycDocumentType;
  label: string;
  /** Shown under the title when nothing uploaded yet. */
  sub: string;
};

/** Profile documents are one photo each. Onboarding Aadhaar/PAN are stored as a single file. */
export const TWO_SIDED_DOC_CODES: readonly KycDocumentType[] = [];

/** Order matches the Documents screen: Aadhaar → PAN → Driving licence. */
export const DOC_LIST: DocDef[] = [
  { code: 'aadhar', label: 'Aadhaar card', sub: 'Not uploaded' },
  { code: 'pan', label: 'PAN card', sub: 'Not uploaded' },
  { code: 'dl', label: 'Driving licence', sub: 'Not uploaded' },
];
