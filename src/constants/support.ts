import { colors } from '../theme';
import { config } from './config';
import type { IconName } from '../types';
import { brandConfig } from '../brands';

export const helpActions: { icon: IconName; color: string; bg: string; label: string; sub: string; action: 'chat' | 'call' | 'mail' }[] = [
  { icon: 'chat', color: colors.primaryText, bg: colors.primarySoftBg, label: 'Chat with support', sub: `Message the ${brandConfig.name} support team`, action: 'chat' },
  { icon: 'phone', color: colors.teal, bg: colors.tealBg, label: 'Call support', sub: config.supportPhone, action: 'call' },
  { icon: 'mail', color: colors.amber, bg: colors.amberBg, label: 'Email us', sub: config.supportEmail, action: 'mail' },
];

export const settingsRows: { key: 'push' | 'shiftRem' | 'payout' | 'incentive' | 'sound'; label: string; sub: string }[] = [
  { key: 'push', label: 'Push notifications', sub: 'Order, shift & payout alerts' },
  { key: 'shiftRem', label: 'Shift reminders', sub: '30 min before your shift' },
  { key: 'payout', label: 'Payout alerts', sub: 'When money is credited' },
  { key: 'incentive', label: 'Incentive updates', sub: 'Bonus & streak nudges' },
  { key: 'sound', label: 'In-app sounds', sub: 'Scan & success chimes' },
];

export const deletionReasons: readonly string[] = [
  'Found another job',
  'Not enough shifts or earnings',
  'Moving to another city',
  'Privacy concerns',
  'Other',
];