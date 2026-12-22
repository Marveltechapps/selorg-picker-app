import type { BrandProfile } from '../types';

/** Marks a value that still needs an approved Sodakku replacement. */
export const SODAKKU_PLACEHOLDER = 'SODAKKU_PLACEHOLDER';
/** Reserved .invalid domain: a placeholder URL can never reach a real server. */
export const SODAKKU_PLACEHOLDER_DOMAIN = 'sodakku-placeholder.invalid';

const PD = SODAKKU_PLACEHOLDER_DOMAIN;

/**
 * Sodakku Picker.
 *
 * Approved (2026-12-21): the picker logo (assets/brand/sodakku/picker-logo.jpg)
 * and the yellow theme. Colours are sampled from that logo: yellow #FACA02,
 * navy #173966.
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
    appUrl: `https://www.${PD}`,
  },
  api: {
    prodOriginFallback: `https://api.${PD}`,
  },
  // Yellow call-to-action fills with navy text; navy replaces Selorg green
  // as ink, header band and dark cards. White text is never drawn on yellow.
  colors: {
    primary: '#173966',
    primaryDark: '#0F2747',
    primaryDeep: '#0B1E38',
    inkGreen: '#132C4F',
    primarySoftBg: '#FFF6CC',
    primaryTintBorder: '#F5E2A0',
    neutralGreenBg: '#F7F5EC',
    neutralGreenBg2: '#FBFAF4',
    neutralGreenBg3: '#FAF8F1',
    mint: '#FFD84D',
    railTint: '#FBE9A6',
    dashedBorder: '#FFD84D',
    trackMuted: '#FBE9A6',
    inputBorderFocus: '#173966',
    buttonDisabled: '#F1E3AC',
    primaryFill: '#FACA02',
    onPrimaryFill: '#173966',
    splashBackground: '#FACA02',
    splashSpinner: '#173966',
  },
  assets: {
    logo: require('../../../assets/brand/sodakku/picker-logo.jpg'),
  },
  pendingApprovals: [
    'support.phone / support.email (picker helpline)',
    'web.appUrl (legal pages domain)',
    'api.prodOriginFallback',
  ],
};

export default sodakkuProfile;
