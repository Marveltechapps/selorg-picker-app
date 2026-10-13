/** Every brand is complete; nothing is inherited from another brand. */
export type BrandColors = {
  /** Fills: buttons, toggles, checkboxes, progress, active dots. */
  primary: string;
  /** Brand colour for text and icons on white; must stay readable there. */
  primaryText: string;
  /** Text and icons drawn on a `primary` fill. */
  onPrimary: string;
  /** Secondary brand text on soft brand fills. */
  primaryDark: string;
  /** Large brand numerals on soft brand fills. */
  primaryDeep: string;
  /** Dark cards and headers that carry white text. */
  inkGreen: string;
  primarySoftBg: string;
  primaryTintBorder: string;
  /** Accent text and dots on `inkGreen` cards. */
  mint: string;
  railTint: string;
  /** Border of a focused text field. */
  inputBorderFocus: string;
};

export type BrandConfig = {
  /** Brand name in UI copy ("Message the Selorg support team"). */
  name: string;
  /** App title on the login screen and in the version string. */
  appName: string;
  supportPhone: string;
  supportEmail: string;
  /** Empty string means "not provided"; the login screen shows plain text. */
  termsUrl: string;
  privacyUrl: string;
};

/** `require()` results — Metro resolves these statically, never build a path. */
export type BrandAssets = {
  logo: number;
  /** Full-screen launch artwork; when absent the spinner splash is used. */
  splash?: number;
  /** Fills the screen around `splash`; match the artwork's own background. */
  splashBackground?: string;
  /** Keeps `splash` up at least this long so it is not a flash. */
  splashMinMs?: number;
};

export type Brand = {
  key: string;
  colors: BrandColors;
  config: BrandConfig;
  assets: BrandAssets;
};
