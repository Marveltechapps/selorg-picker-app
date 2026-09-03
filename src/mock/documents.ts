import type { DocItem } from '../types';

export const mockDocuments: DocItem[] = [
  { id: 'aadhaar', name: 'Aadhaar card', num: '•••• •••• 1234', verified: true, pending: false },
  { id: 'pan', name: 'PAN card', num: 'ABCDE••••F', verified: true, pending: false },
  { id: 'dl', name: 'Driving licence', num: 'Not uploaded', verified: false, pending: true },
];
