import type { BrandProfile } from '../types';

/**
 * Selorg. Every value here is exactly what the Picker app used before
 * white-labelling; src/brand/__tests__/selorg-baseline.test.js pins them.
 */
export const selorgProfile: BrandProfile = {
  id: 'selorg',
  rnComponentName: 'SelorgPickerApp',
  displayName: 'Selorg',
  appName: 'Selorg Picker',
  logTag: 'SelorgPicker',
  support: {
    phone: '+91 9444183378',
    email: 'selorginfo@gmail.com',
  },
  web: {
    appUrl: 'https://www.selorg.com',
  },
  api: {
    prodOriginFallback: 'https://api.selorg.com',
  },
  colors: {
    primary: '#1E8E43',
    primaryDark: '#14672F',
    primaryDeep: '#0E4A22',
    inkGreen: '#123B22',
    primarySoftBg: '#EAF5EC',
    primaryTintBorder: '#CFE7D5',
    neutralGreenBg: '#EFF3EE',
    neutralGreenBg2: '#F6F9F5',
    neutralGreenBg3: '#F6F8F5',
    mint: '#8CE0A3',
    railTint: '#BFE6C9',
    dashedBorder: '#9AC7A6',
    trackMuted: '#CDE7D5',
    inputBorderFocus: '#1E8E43',
    buttonDisabled: '#B7C9BC',
    primaryFill: '#1E8E43',
    onPrimaryFill: '#FFFFFF',
    splashBackground: '#FFFFFF',
    splashSpinner: '#1E8E43',
  },
  assets: {
    logo: require('../../assets/images/selorg-logo.jpg'),
  },
  pendingApprovals: [],
};

export default selorgProfile;
