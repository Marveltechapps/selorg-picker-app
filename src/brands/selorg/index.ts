import type { Brand } from '../types';

const brand: Brand = {
  key: 'selorg',
  colors: {
    primary: '#1E8E43',
    primaryText: '#1E8E43',
    onPrimary: '#FFFFFF',
    primaryDark: '#14672F',
    primaryDeep: '#0E4A22',
    inkGreen: '#123B22',
    primarySoftBg: '#EAF5EC',
    primaryTintBorder: '#CFE7D5',
    mint: '#8CE0A3',
    railTint: '#BFE6C9',
    inputBorderFocus: '#1E8E43',
  },
  config: {
    name: 'Selorg',
    appName: 'Selorg Picker',
    supportPhone: '+91 9444183378',
    supportEmail: 'selorginfo@gmail.com',
    termsUrl: 'https://selorg.in/terms',
    privacyUrl: 'https://selorg.in/privacy',
  },
  assets: {
    logo: require('../../assets/images/selorg-logo.jpg'),
  },
};

export default brand;
