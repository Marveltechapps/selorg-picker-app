import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Image, StyleSheet, Text, View } from 'react-native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import type { RootStackParamList } from './navigationTypes';
import { AuthNavigator } from './AuthNavigator';
import { OnboardingNavigator } from './OnboardingNavigator';
import { MainNavigator } from './MainNavigator';
import { useStore } from '../store/AppStore';
import { colors, weight } from '../theme';
import { brandAssets } from '../brands';

const Stack = createNativeStackNavigator<RootStackParamList>();

/**
 * All three flows are registered so free navigation works.
 * Starts at Auth/Login; SessionGate restores a valid token and resetTo()s Main/Onboarding.
 */
export const RootNavigator: React.FC = () => {
  const { state } = useStore();
  const ready = state.auth.sessionReady;
  const splashMinMs = brandAssets.splash ? brandAssets.splashMinMs ?? 0 : 0;
  const [splashHeld, setSplashHeld] = useState(splashMinMs > 0);

  useEffect(() => {
    if (!splashHeld) return;
    const t = setTimeout(() => setSplashHeld(false), splashMinMs);
    return () => clearTimeout(t);
  }, [splashHeld, splashMinMs]);

  return (
    <>
      <Stack.Navigator initialRouteName="Auth" screenOptions={{ headerShown: false, animation: 'fade' }}>
        <Stack.Screen name="Auth" component={AuthNavigator} />
        <Stack.Screen name="Onboarding" component={OnboardingNavigator} />
        <Stack.Screen name="Main" component={MainNavigator} />
      </Stack.Navigator>
      {(!ready || splashHeld) &&
        (brandAssets.splash ? (
          <View
            style={[styles.splash, { backgroundColor: brandAssets.splashBackground ?? colors.screenBg }]}
            pointerEvents="auto"
            testID="brand-splash">
            <Image source={brandAssets.splash} style={styles.brandSplashImage} resizeMode="contain" />
          </View>
        ) : (
          <View style={styles.splash} pointerEvents="auto">
            <ActivityIndicator color={colors.primary} size="large" />
            <Text style={[styles.splashLabel, weight(600)]}>Loading…</Text>
          </View>
        ))}
    </>
  );
};

const styles = StyleSheet.create({
  splash: {
    ...StyleSheet.absoluteFill,
    backgroundColor: colors.screenBg,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 100,
  },
  splashLabel: {
    marginTop: 14,
    fontSize: 14,
    color: colors.inkSecondary,
  },
  brandSplashImage: { width: '100%', height: '100%' },
});
