import { colors } from '../theme';
import type { DeviceTone } from '../types/api';

/** Pill colours for device status, tuned for the dark green device/profile cards. */
export const deviceTonePalette: Record<DeviceTone, { fg: string; bg: string }> = {
  online: { fg: colors.mint, bg: 'rgba(140,224,163,0.2)' },
  idle: { fg: colors.amber, bg: 'rgba(232,163,23,0.2)' },
  offline: { fg: '#F4A6A6', bg: 'rgba(214,69,69,0.22)' },
};
