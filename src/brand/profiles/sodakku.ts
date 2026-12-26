import type { BrandProfile } from '../types';

/** Marks a value that still needs an approved Sodakku replacement. */
export const SODAKKU_PLACEHOLDER = 'SODAKKU_PLACEHOLDER';
/** Reserved .invalid domain: a placeholder URL can never reach a real server. */
export const SODAKKU_PLACEHOLDER_DOMAIN = 'sodakku-placeholder.invalid';

const PD = SODAKKU_PLACEHOLDER_DOMAIN;

/**
 * Sodakku Picker.
 *
 * Approved: the picker logo (assets/brand/sodakku/picker-logo.jpg)
 * and the yellow theme. Primary fill is yellow #FACA02. Secondary / ink is
 * red #A12702.
 *
 * TODO(sodakku-asset): support contacts and domains are placeholders (see
 * pendingApprovals).
 */
export const sodakkuProfile: BrandProfile = {
  id: 'sodakku',
  rnComponentName: 'SodakkuPicker',
  displayName: 'Sodakku',
  appName: 'Sodakku Picker',
  logTag: 'SodakkuPicker',
  support: {
    // Empty: the app has no helpline to dial until one is approved.
    phone: '',
    email: `support@${PD}`,
  },
  web: {
    appUrl: 'https://www.sodakku.com',
  },
  api: {
    prodOriginFallback: 'https://api.sodakku.com',
  },
  // Yellow call-to-action fills with red text; red replaces Selorg green
  // as ink, header band and dark cards. White text is never drawn on yellow.
  colors: {
    primary: '#A12702',
    primaryDark: '#7A1D01',
    primaryDeep: '#5C1501',
    inkGreen: '#4A1101',
    primarySoftBg: '#FFF6CC',
    primaryTintBorder: '#F5E2A0',
    neutralGreenBg: '#F7F5EC',
    neutralGreenBg2: '#FBFAF4',
    neutralGreenBg3: '#FAF8F1',
    mint: '#FFD84D',
    railTint: '#FBE9A6',
    dashedBorder: '#FFD84D',
    trackMuted: '#FBE9A6',
    inputBorderFocus: '#A12702',
    buttonDisabled: '#F1E3AC',
    primaryFill: '#FACA02',
    onPrimaryFill: '#A12702',
    splashBackground: '#FACA02',
    splashSpinner: '#A12702',
  },
  assets: {
    logo: require('../../../assets/brand/sodakku/picker-logo.jpg'),
  },
  pendingApprovals: [
    'support.phone / support.email (picker helpline)',
    'api.sodakku.com DNS record and sodakku.com ownership confirmation',
  ],
};

export default sodakkuProfile;
