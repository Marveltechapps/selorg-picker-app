import type { MainStackParamList } from '../navigation/navigationTypes';
import { colors } from '../theme';

/** Keys of `menu` in GET /user/profile/overview. */
export type ProfileMenuKey =
  | 'device'
  | 'hub'
  | 'personalInfo'
  | 'workHistory'
  | 'documents'
  | 'bank'
  | 'payouts'
  | 'training'
  | 'support';

/**
 * Menu structure only. Subtitles come from the overview API; `emptySub` is the
 * empty-state copy shown when the backend has no record for that row.
 */
export const profileMenu: ReadonlyArray<{
  key: ProfileMenuKey;
  icon: string;
  color: string;
  bg: string;
  title: string;
  emptySub: string;
  target: keyof MainStackParamList;
}> = [
  { key: 'device', icon: 'phone', color: colors.primary, bg: colors.primarySoftBg, title: 'Device Status', emptySub: 'No device assigned', target: 'DeviceStatus' },
  { key: 'hub', icon: 'pin', color: colors.primary, bg: colors.primarySoftBg, title: 'Hub', emptySub: 'Request a move to another hub', target: 'HubChange' },
  { key: 'personalInfo', icon: 'user', color: '#0E8F8A', bg: '#E0F2F0', title: 'Personal Information', emptySub: 'Phone, address & emergency', target: 'PersonalInfo' },
  { key: 'workHistory', icon: 'clock', color: colors.primary, bg: colors.primarySoftBg, title: 'Work History', emptySub: 'Attendance & shift records', target: 'WorkHistory' },
  { key: 'documents', icon: 'file', color: '#E8A317', bg: '#FCF2DC', title: 'Documents', emptySub: 'No verified documents yet', target: 'Documents' },
  { key: 'bank', icon: 'card', color: colors.primary, bg: colors.primarySoftBg, title: 'Bank Account', emptySub: 'No bank account added', target: 'BankDetails' },
  { key: 'payouts', icon: 'wallet', color: '#0E8F8A', bg: '#E0F2F0', title: 'Payouts', emptySub: 'Earnings & payment history', target: 'Payouts' },
  { key: 'training', icon: 'book', color: '#E8A317', bg: '#FCF2DC', title: 'Training', emptySub: 'No training modules yet', target: 'Training' },
  { key: 'support', icon: 'settings', color: '#5E6E63', bg: '#EFF3EE', title: 'Support & Settings', emptySub: 'Help, FAQs & notifications', target: 'SupportSettings' },
];
