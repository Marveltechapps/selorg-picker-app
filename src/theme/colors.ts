import { brand } from '../brand';
/**
 * Colour tokens — extracted verbatim from the source HTML inline styles.
 * See PICKER_UI_AUDIT.md § "Design system / Colour".
 */
export const colors = {
  // brand colours: from the build's brand profile (src/brand/profiles).
  // Selorg values are unchanged (green #1E8E43 family).
  primary: brand.colors.primary,
  primaryDark: brand.colors.primaryDark,
  primaryDeep: brand.colors.primaryDeep,
  inkGreen: brand.colors.inkGreen, // dark brand cards (balance, profile, chat header, device)
  primarySoftBg: brand.colors.primarySoftBg, // success pill / selected radio / icon chip
  primaryTintBorder: brand.colors.primaryTintBorder,
  neutralGreenBg: brand.colors.neutralGreenBg,
  neutralGreenBg2: brand.colors.neutralGreenBg2,
  neutralGreenBg3: brand.colors.neutralGreenBg3,
  mint: brand.colors.mint,
  railTint: brand.colors.railTint,
  dashedBorder: brand.colors.dashedBorder, // upload / capture boxes
  trackMuted: brand.colors.trackMuted, // muted bars, progress-ring track
  /** Main call-to-action fill (Selorg: = primary). */
  primaryFill: brand.colors.primaryFill,
  /** Text / spinner on primaryFill (Selorg: white). */
  onPrimaryFill: brand.colors.onPrimaryFill,
  splashBackground: brand.colors.splashBackground,
  splashSpinner: brand.colors.splashSpinner,

  // teal (secondary flows / orders icon)
  teal: '#0E8F8A',
  tealBg: '#E0F2F0',
  tealDeep: '#0A5F5B',

  // amber (pending / warning / half-day / offline)
  amber: '#E8A317',
  amberText: '#8A6400',
  amberText2: '#7A5600',
  amberBg: '#FCF2DC',
  amberBorder: '#F0DCA6',
  amberInk: '#3A2A00',

  // red (error / destructive / absent / blocked)
  danger: '#D64545',
  dangerBg: '#FBE9E9',
  dangerBorder: '#F0D2D2',
  dangerBorder2: '#F3D6D6',

  gold: '#F2C94C', // money numerals on dark cards

  // surfaces & backgrounds — full white app chrome
  screenBg: '#FFFFFF',
  stageBg: '#FFFFFF',
  chatBg: '#FFFFFF',
  chatBgAlt: '#FFFFFF',
  surface: '#FFFFFF',
  surfaceAlt: '#FFFFFF',
  border: '#E4EAE5',
  borderSoft: '#EEF2ED',
  borderHair: '#F1F4F0',
  divider: '#EEF2ED',

  // ink / text
  ink: '#16231B',
  inkSecondary: '#5E6E63',
  inkMuted: '#8A9990',
  inkMuted2: '#9AA89E',
  inkDisabled: '#C3CFC6',
  railLabel: '#8A9990',

  // inputs
  inputBorder: '#D8E0D8',
  inputBorderFocus: brand.colors.inputBorderFocus,
  inputBorderError: '#D64545',
  inputFill: '#FFFFFF',

  // disabled button
  buttonDisabled: brand.colors.buttonDisabled,
  toggleOff: '#CBD5CD',

  // status bar / phone chrome
  statusInkLogin: '#FFFFFF',
  statusInk: '#16231B',

  white: '#FFFFFF',
  black: '#0E1A12',
  overlayScrim: 'rgba(14,26,18,0.5)',
  videoScrim: 'rgba(8,16,10,0.85)',
} as const;

export type ColorToken = keyof typeof colors;
