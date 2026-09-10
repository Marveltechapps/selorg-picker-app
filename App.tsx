import React, { useEffect } from 'react';
import { StatusBar, StyleSheet, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { NavigationContainer } from '@react-navigation/native';
import { navigationRef, resetTo, navigate } from './src/navigation/navigationRef';
import { RootNavigator } from './src/navigation/RootNavigator';
import { AppStoreProvider, useStore } from './src/store/AppStore';
import { OverlayHost } from './src/overlays/OverlayHost';
import { DataStateSwitcher } from './src/components/dev/DataStateSwitcher';
import { ApiError, setUnauthorizedHandler } from './src/services/api/client';
import { authApi } from './src/services/api/authApi';
import { resolvePostAuthDestination } from './src/services/api/mappers';
import { storageService } from './src/services/storage/storageService';
import { colors } from './src/theme';

const navTheme = {
  dark: false,
  colors: {
    primary: colors.primary,
    background: colors.screenBg,
    card: colors.surface,
    text: colors.ink,
    border: colors.border,
    notification: colors.danger,
  },
  fonts: {
    regular: { fontFamily: 'System', fontWeight: '400' as const },
    medium: { fontFamily: 'System', fontWeight: '500' as const },
    bold: { fontFamily: 'System', fontWeight: '700' as const },
    heavy: { fontFamily: 'System', fontWeight: '800' as const },
  },
};

function goToDestination(dest: 'Main' | 'Onboarding' | 'Status') {
  if (dest === 'Main') {
    resetTo('Main');
    return;
  }
  resetTo('Onboarding');
  if (dest === 'Status') {
    navigate('Onboarding', { screen: 'Status' });
  }
}

const SessionGate: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { dispatch } = useStore();

  useEffect(() => {
    setUnauthorizedHandler(() => {
      void storageService.remove('token');
      dispatch({ type: 'auth/logout' });
      resetTo('Auth');
    });
    return () => setUnauthorizedHandler(null);
  }, [dispatch]);

  // Cold-start: restore JWT from storage and route past Login when still valid
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const token = await storageService.get<string>('token');
        if (cancelled) return;
        if (!token) {
          dispatch({ type: 'auth/sessionReady' });
          return;
        }

        dispatch({ type: 'auth/loginSuccess', token });

        let obState = null;
        try {
          obState = await authApi.onboardingState();
        } catch (e) {
          if (e instanceof ApiError && e.status === 401) {
            await storageService.remove('token');
            if (!cancelled) dispatch({ type: 'auth/logout' });
            return;
          }
          // Transient network error — keep session; prefer Main
          obState = null;
        }

        if (cancelled) return;

        if (obState?.state) {
          dispatch({ type: 'ob/statusFetched', dto: obState });
        }

        const dest = resolvePostAuthDestination({
          dto: obState,
          isNewUser: false,
          intent: 'login',
        });

        if (dest === 'Onboarding' && obState?.step && obState.step >= 1 && obState.step <= 8) {
          dispatch({ type: 'ob/setStep', step: obState.step as 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 });
        }

        goToDestination(dest);
      } catch {
        if (!cancelled) dispatch({ type: 'auth/sessionReady' });
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [dispatch]);

  return <>{children}</>;
};

const App: React.FC = () => (
  <GestureHandlerRootView style={styles.root}>
    <SafeAreaProvider>
      <AppStoreProvider>
        <StatusBar barStyle="dark-content" />
        <NavigationContainer ref={navigationRef} theme={navTheme}>
          <SessionGate>
            <View style={styles.root}>
              <RootNavigator />
              <OverlayHost />
              <DataStateSwitcher />
            </View>
          </SessionGate>
        </NavigationContainer>
      </AppStoreProvider>
    </SafeAreaProvider>
  </GestureHandlerRootView>
);

const styles = StyleSheet.create({
  root: { flex: 1 },
});

export default App;
