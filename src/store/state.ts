import type {
  AttendanceTab, AuthState, BankForm, ChatMessage, DataState, EditProfileForm,
  Language, LocationType, ObStep, OnboardingKycForm, OnboardingProfileForm,
  PersonalInfoForm, SettingsState, ShiftStep, StatusGate,
} from '../types';

export interface AttemptFlags {
  edit: boolean; personal: boolean; bank: boolean;
  obProfile: boolean; obKyc: boolean; obBank: boolean;
}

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
    mgrOtp: string;
    mgrSent: boolean;
    deviceAck: boolean;
    deviceCollected: boolean;
  };

  shift: {
    step: ShiftStep;
    active: boolean;
    elapsed: number;
    resendIn: number; // shared 1s tick w/ auth resend
  };

  attendance: { tab: AttendanceTab };

  settings: SettingsState & { lang: Language };

  wallet: {
    wdSheet: boolean;
    wdAmount: string;
    wdBank: string;
    wdKey: string | null;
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
    collectSheet: boolean;
    faqOpen: number;
    videoOpen: boolean;
    videoScope: 'ob' | 'profile' | '';
    videoIdx: number;
    videoTitle: string;
    videoPlaying: boolean;
    videoProgress: number;
  };
}

export const initialState: AppState = {
  auth: {
    channel: 'mobile',
    loginPhone: '',
    loginEmail: '',
    agree: false,
    otp: '',
    resendIn: 0,
    token: null,
    isAuthenticated: false,
  },
  profile: {
    edit: { name: 'Rahul Verma', dob: '12 / 08 / 1996', gender: 'Male', email: 'rahul.verma@gmail.com' },
    personal: {
      altPhone: '', address: '80 Ft Rd, HAL 2nd Stage', city: 'Bengaluru', pincode: '560038',
      emgName: 'Sunita Verma', emgPhone: '9876500000', emgRel: 'Parent',
    },
    bank: { holder: 'Rahul Verma', bank: 'HDFC Bank', acc: '50100234567821', ifsc: 'HDFC0001234' },
    attempts: { edit: false, personal: false, bank: false, obProfile: false, obKyc: false, obBank: false },
  },
  onboarding: {
    step: 1,
    profile: { name: '', dob: '', gender: 'Male' },
    kyc: { aadhaar: '', pan: '' },
    bank: { holder: '', bank: '', acc: '', ifsc: '' },
    locType: '',
    location: '',
    shift: '',
    trainDone: [false, false, false, false],
    faceDone: false,
    gate: 'review',
    mgrOtp: '',
    mgrSent: false,
    deviceAck: false,
    deviceCollected: false,
  },
  shift: { step: 'none', active: false, elapsed: 0, resendIn: 0 },
  attendance: { tab: 'details' },
  settings: { push: true, shiftRem: true, payout: true, incentive: false, sound: true, lang: 'English' },
  wallet: { wdSheet: false, wdAmount: '', wdBank: 'HDFC ••7821', wdKey: null },
  support: {
    chatMsgs: [
      {
        who: 'agent',
        text: 'Hi Rahul 👋 I’m Anita from Selorg support. How can I help you today?',
        time: '10:24',
      },
    ],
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
    collectSheet: false,
    faqOpen: -1,
    videoOpen: false,
    videoScope: '',
    videoIdx: -1,
    videoTitle: '',
    videoPlaying: false,
    videoProgress: 0,
  },
};
