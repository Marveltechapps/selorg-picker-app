import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import type { OnboardingStackParamList } from './navigationTypes';
import { OnboardingWizardScreen } from '../screens/onboarding/OnboardingWizardScreen';
import { StatusGateScreen } from '../screens/onboarding/StatusGateScreen';

const Stack = createNativeStackNavigator<OnboardingStackParamList>();

export const OnboardingNavigator: React.FC = () => (
  <Stack.Navigator screenOptions={{ headerShown: false, animation: 'slide_from_right' }}>
    <Stack.Screen name="Wizard" component={OnboardingWizardScreen} />
    <Stack.Screen name="Status" component={StatusGateScreen} />
  </Stack.Navigator>
);
