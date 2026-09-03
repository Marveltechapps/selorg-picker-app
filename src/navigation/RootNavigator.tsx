import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import type { RootStackParamList } from './navigationTypes';
import { AuthNavigator } from './AuthNavigator';
import { OnboardingNavigator } from './OnboardingNavigator';
import { MainNavigator } from './MainNavigator';

const Stack = createNativeStackNavigator<RootStackParamList>();

/**
 * All three flows are registered so the source app's free navigation
 * (rail jumps, "Preview dashboard (demo)", approved → wizard step 8) works.
 * Starts at Auth/Login, matching the source (`screen: 'login'`); thunks use
 * `resetTo()` to advance between flows.
 */
export const RootNavigator: React.FC = () => (
  <Stack.Navigator initialRouteName="Auth" screenOptions={{ headerShown: false, animation: 'fade' }}>
    <Stack.Screen name="Auth" component={AuthNavigator} />
    <Stack.Screen name="Onboarding" component={OnboardingNavigator} />
    <Stack.Screen name="Main" component={MainNavigator} />
  </Stack.Navigator>
);
