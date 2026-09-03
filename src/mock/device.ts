import type { KeyValue } from '../types';

export const mockDevice = {
  id: 'HHD-2231',
  model: 'Zebra TC21 · Handheld',
  status: 'Active',
  battery: 86,
  lastSynced: '2 min ago',
};

export const mockDeviceRows: KeyValue[] = [
  { k: 'Model', v: 'Zebra TC21 HHD' },
  { k: 'Serial', v: 'HHD-2231' },
  { k: 'Assigned on', v: '08 Jan 2026' },
  { k: 'Hub', v: 'Indiranagar Darkstore' },
];

export const deviceIssueReasons = [
  'Device won’t turn on',
  'Scanner / camera not working',
  'Battery draining fast',
  'Screen damage',
  'Other',
];
