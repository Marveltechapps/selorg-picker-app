import type { Picker } from '../types';
import type { MainStackParamList } from '../navigation/navigationTypes';

export const mockPicker: Picker = {
  id: '4821',
  name: 'Rahul Verma',
  phone: '+91 98765 43210',
  email: 'rahul.verma@gmail.com',
  status: 'ACTIVE',
  memberSince: 'Jan 2026',
  hub: 'Indiranagar Darkstore',
  role: 'Picker',
};

export const profileMenu: ReadonlyArray<{
  icon: string;
  color: string;
  bg: string;
  title: string;
  sub: string;
  target: keyof MainStackParamList;
}> = [
  { icon: 'phone', color: '#1E8E43', bg: '#EAF5EC', title: 'Device Status', sub: 'HHD-2231 · Assigned', target: 'DeviceStatus' },
  { icon: 'user', color: '#0E8F8A', bg: '#E0F2F0', title: 'Personal Information', sub: 'Phone, address & emergency', target: 'PersonalInfo' },
  { icon: 'clock', color: '#1E8E43', bg: '#EAF5EC', title: 'Work History', sub: 'Attendance & shift records', target: 'WorkHistory' },
  { icon: 'file', color: '#E8A317', bg: '#FCF2DC', title: 'Documents', sub: 'Aadhaar, PAN · verified', target: 'Documents' },
  { icon: 'card', color: '#1E8E43', bg: '#EAF5EC', title: 'Bank Account', sub: 'HDFC ••7821', target: 'BankDetails' },
  { icon: 'wallet', color: '#0E8F8A', bg: '#E0F2F0', title: 'Payouts', sub: 'Earnings & payment history', target: 'Payouts' },
  { icon: 'book', color: '#E8A317', bg: '#FCF2DC', title: 'Training', sub: '4 of 4 modules complete', target: 'Training' },
  { icon: 'settings', color: '#5E6E63', bg: '#EFF3EE', title: 'Support & Settings', sub: 'Help, FAQs & notifications', target: 'SupportSettings' },
];
