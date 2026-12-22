import type { ImageSourcePropType } from 'react-native';

export type BrandId = 'selorg' | 'sodakku';

/** Everything in the Picker app that differs between brands. */
export interface BrandProfile {
  id: BrandId;
  /** AppRegistry name; must match MainActivity / AppDelegate for this build. */
  rnComponentName: string;
  /** Company name used in sentences ("Selorg Support"). */
  displayName: string;
  /** App name shown to pickers ("Selorg Picker"). */
  appName: string;
  /** Prefix of dev-only console logs. */
  logTag: string;
  support: {
    /** Picker helpline. Empty: no number to dial yet. */
    phone: string;
    email: string;
  };
  web: {
    /** Published webapp origin for legal pages (release builds). */
    appUrl: string;
  };
  api: {
    /** Production API origin used when the env file has no production URL. */
    prodOriginFallback: string;
  };
  colors: {
    /** Brand ink: text, icons, borders, header band (white text on it is fine). */
    primary: string;
    primaryDark: string;
    primaryDeep: string;
    /** Dark cards (balance, profile, chat header) with white / gold text. */
    inkGreen: string;
    primarySoftBg: string;
    primaryTintBorder: string;
    neutralGreenBg: string;
    neutralGreenBg2: string;
    neutralGreenBg3: string;
    /** Light accent text on inkGreen cards. */
    mint: string;
    railTint: string;
    inputBorderFocus: string;
    /** Disabled primary button background. */
    buttonDisabled: string;
    /** Main call-to-action fill (primary buttons). */
    primaryFill: string;
    /** Text and spinner on primaryFill and on the disabled button. */
    onPrimaryFill: string;
    /** In-app loading screen background and spinner. */
    splashBackground: string;
    splashSpinner: string;
    /** Dashed border of upload / capture boxes. */
    dashedBorder: string;
    /** Muted chart bars and progress-ring track next to primary. */
    trackMuted: string;
  };
  assets: {
    logo: ImageSourcePropType;
  };
  /** Values that are placeholders until approved. Empty for a finished brand. */
  pendingApprovals: string[];
}
