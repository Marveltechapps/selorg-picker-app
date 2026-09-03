import type { NavigatorScreenParams } from '@react-navigation/native';

export type AuthStackParamList = {
  Login: undefined;
  Otp: undefined;
};

export type OnboardingStackParamList = {
  Wizard: undefined;
  Status: undefined;
};

export type MainTabParamList = {
  Home: undefined;
  Attendance: undefined;
  Performance: undefined;
  Profile: undefined;
};

export type MainStackParamList = {
  Tabs: NavigatorScreenParams<MainTabParamList>;
  Payouts: undefined;
  BankDetails: undefined;
  UpiDetails: undefined;
  Notifications: undefined;
  EditProfile: undefined;
  PersonalInfo: undefined;
  DeviceStatus: undefined;
  WorkHistory: undefined;
  Documents: undefined;
  Training: undefined;
  SupportSettings: undefined;
  Faqs: undefined;
  ChatSupport: undefined;
};

export type RootStackParamList = {
  Auth: NavigatorScreenParams<AuthStackParamList>;
  Onboarding: NavigatorScreenParams<OnboardingStackParamList>;
  Main: NavigatorScreenParams<MainStackParamList>;
};

declare global {
  namespace ReactNavigation {
    interface RootParamList extends RootStackParamList {}
  }
}
