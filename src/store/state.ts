import type {
  AttendanceTab, AuthState, BankForm, ChatMessage, DataState, EditProfileForm,
  Language, LocationType, ObStep, OnboardingKycForm, OnboardingProfileForm,
  PersonalInfoForm, SettingsState, ShiftStep, StatusGate,
} from '../types';
import type { DeviceFix, PresenceKind } from '../utils/locationFix';

export interface AttemptFlags {
  edit: boolean; personal: boolean; bank: boolean;
  obProfile: boolean; obKyc: boolean; obBank: boolean;
}

export interface ShiftPresence {
  kind: PresenceKind;
  fix: DeviceFix | null;
  distanceM: number | null;
  radiusM: number | null;
  hub: string | null;
  /** Device time (ms) of the last check. */
  checkedAt: number | null;
}

export const initialPresence: ShiftPresence = {
  kind: 'unknown', fix: null, distanceM: null, radiusM: null, hub: null, checkedAt: null,
};

/**
 * Break allowance for the running shift, in seconds. `used` is all break time so far
 * (including the running break) and may exceed `allowance`; the excess is overrun.
 */
export interface ShiftBreak {
  onBreak: boolean;
  allowance: number;
  used: number;
}

export const initialBreak: ShiftBreak = { onBreak: false, allowance: 0, used: 0 };

export interface AppState {
  auth: AuthState;

  profile: {
    edit: EditProfileForm;
    personal: PersonalInfoForm;
    bank: BankForm;
    attempts: AttemptFlags;
  };

  onboarding: {
    step: ObStep;
    profile: OnboardingProfileForm;
    kyc: OnboardingKycForm;
    bank: BankForm;
    locType: LocationType;
    location: string;
    shift: string;
    trainDone: boolean[];
    faceDone: boolean;
    gate: StatusGate;
    statusHydrated: boolean;
    statusLoading: boolean;
    statusError: string | null;
    application: {
      rejectionReason: string | null;
      statusMessage: string | null;
      verification: { key: string; label: string; status: string; done: boolean }[];
      nextAction: 'bank_details' | 'enter_app' | null;
      bankDetailsComplete: boolean;
      submitted: boolean;
      canReapply: boolean;
      requiredItems: string[];
      infoRequestMessage: string | null;
    } | null;
    /** Step 8 bank API succeeded in this session. */
    bankSaved: boolean;
  };

  shift: {
    step: ShiftStep;
    active: boolean;
    elapsed: number;
    resendIn: number; // shared 1s tick w/ auth resend
    /** Booked slot the verification sheet will start; null lets the backend pick today's booking. */
    targetShiftId: string | null;
    /** Bumped when a shift starts or ends so shift lists refetch from the backend. */
    syncNonce: number;
    /** Latest device fix and the backend's dark-store proximity verdict for it. */
    presence: ShiftPresence;
    /** `elapsed` keeps running through breaks; `brk.used` also ticks while on break. */
    brk: ShiftBreak;
  };

  attendance: { tab: AttendanceTab };

  settings: SettingsState & { lang: Language };

  wallet: {
    wdSheet: boolean;
    wdAmount: string;
    wdBank: string;
    wdKey: string | null;
    /** Bumped after a successful withdraw so payout screens refetch history. */
    txNonce: number;
  };

  support: {
    chatMsgs: ChatMessage[];
    chatInput: string;
    chatTyping: boolean;
    profTrainDone: boolean[];
  };

  ui: {
    dataState: DataState;
    toast: string | null;
    confirmLogout: boolean;
    deviceSheet: boolean;
    deviceReason: string;
    faqOpen: number;
    videoOpen: boolean;
    videoScope: 'ob' | 'profile' | '';
    videoIdx: number;
    videoId: string | null;
    videoTitle: string;
    videoPlaying: boolean;
    videoProgress: number;
  };
}

export const initialState: AppState = {
  auth: {
    channel: 'mobile',
    intent: 'login',
    loginPhone: '',
    loginEmail: '',
    agree: false,
    otp: '',
    resendIn: 0,
    token: null,
    isAuthenticated: false,
    sessionReady: false,
    busy: false,
    loginNotFound: false,
    accountExists: false,
  },
  profile: {
    edit: { name: '', dob: '', gender: '', email: '', phone: '' },
    personal: {
      altPhone: '', address: '', city: '', pincode: '',
      emgName: '', emgPhone: '', emgRel: '',
    },
    bank: { holder: '', bank: '', acc: '', ifsc: '' },
    attempts: { edit: false, personal: false, bank: false, obProfile: false, obKyc: false, obBank: false },
  },
  onboarding: {
    step: 1,
    profile: { name: '', dob: '', gender: '', phone: '', email: '' },
    kyc: { aadhaar: '', pan: '', aadhaarUrl: '', panUrl: '' },
    bank: { holder: '', bank: '', acc: '', ifsc: '' },
    locType: '',
    location: '',
    shift: '',
    trainDone: [false, false, false, false],
    faceDone: false,
    gate: 'under_review',
    statusHydrated: false,
    statusLoading: false,
    statusError: null,
    application: null,
    bankSaved: false,
  },
  shift: {
    step: 'none', active: false, elapsed: 0, resendIn: 0, targetShiftId: null, syncNonce: 0, presence: initialPresence,
    brk: initialBreak,
  },
  attendance: { tab: 'details' },
  settings: { push: true, shiftRem: true, payout: true, incentive: false, sound: true, lang: 'en' },
  wallet: { wdSheet: false, wdAmount: '', wdBank: '', wdKey: null, txNonce: 0 },
  support: {
    chatMsgs: [],
    chatInput: '',
    chatTyping: false,
    profTrainDone: [false, false, false, false],
  },
  ui: {
    dataState: 'normal',
    toast: null,
    confirmLogout: false,
    deviceSheet: false,
    deviceReason: '',
    faqOpen: -1,
    videoOpen: false,
    videoScope: '',
    videoIdx: -1,
    videoId: null,
    videoTitle: '',
    videoPlaying: false,
    videoProgress: 0,
  },
};
