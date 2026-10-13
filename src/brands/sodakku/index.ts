import type { Brand } from '../types';

const PRIMARY = '#F3E008';
/** Navy outline of the Sodakku picker logo; yellow text on white is unreadable (1.3:1). */
const NAVY = '#183A68';

const brand: Brand = {
  key: 'sodakku',
  colors: {
    primary: PRIMARY,
    primaryText: NAVY,
    /** White on the yellow primary is unreadable; the app's ink colour is used instead. */
    onPrimary: '#16231B',
    primaryDark: NAVY,
    primaryDeep: '#0F2644',
    inkGreen: NAVY,
    // Tints of the primary mixed with white (88% and 70%).
    primarySoftBg: '#FEFBE1',
    primaryTintBorder: '#FBF6B5',
    mint: PRIMARY,
    railTint: '#FBF6B5',
    inputBorderFocus: NAVY,
  },
  config: {
    name: 'Sodakku',
    appName: 'Sodakku Picker',
    supportPhone: '+91 9498050649',
    supportEmail: 'admin@sodakku.com',
    termsUrl: '',
    privacyUrl: '',
  },
  assets: {
    logo: require('../../assets/images/sodakku-picker-logo.jpg'),
    splash: require('../../assets/images/sodakku-picker-logo.jpg'),
    /** Background yellow of the logo artwork, so the square image blends edge to edge. */
    splashBackground: '#FACA02',
    splashMinMs: 1500,
  },
};

export default brand;
