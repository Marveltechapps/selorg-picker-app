import React, { useEffect } from 'react';
import { LogBox, StatusBar, StyleSheet, View } from 'react-native';

LogBox.ignoreLogs(['DrawerLayoutAndroid is deprecated']);
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { NavigationContainer } from '@react-navigation/native';
import { navigationRef, resetTo } from './src/navigation/navigationRef';
import { routeFromOnboardingState } from './src/navigation/postAuthRoute';
import { RootNavigator } from './src/navigation/RootNavigator';
import { AppStoreProvider, useStore } from './src/store/AppStore';
import { OverlayHost } from './src/overlays/OverlayHost';
import { ensureReachableApiHost } from './src/constants/config';
import { ApiError, setUnauthorizedHandler } from './src/services/api/client';
import { authApi } from './src/services/api/authApi';
import { registerDevicePushToken } from './src/services/api/notificationApi';
import { installPushTokenProvider } from './src/services/push/firebasePush';
import { resolvePushToken } from './src/services/push/pushTokenProvider';
import { storageService } from './src/services/storage/storageService';
import { colors } from './src/theme';
import { useShiftChangeWatcher } from './src/hooks/useShiftChangeWatcher';

installPushTokenProvider();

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

const SessionGate: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { dispatch } = useStore();
  // Admin shift create / edit / cancel → toast + immediate refresh of shift views.
  useShiftChangeWatcher();

  useEffect(() => {
    setUnauthorizedHandler(() => {
      storageService.remove('token').catch(() => undefined);
      dispatch({ type: 'auth/logout' });
      resetTo('Auth');
    });
    return () => setUnauthorizedHandler(null);
  }, [dispatch]);

  // Cold-start: restore JWT from storage and route past Login when still valid.
  // Always clear the splash within a hard timeout so a hung API never whitescreens.
  useEffect(() => {
    let cancelled = false;
    const failsafe = setTimeout(() => {
      if (!cancelled) dispatch({ type: 'auth/sessionReady' });
    }, 6000);

    (async () => {
      try {
        await ensureReachableApiHost();
        const token = await storageService.get<string>('token');
        if (cancelled) return;
        if (!token) {
          dispatch({ type: 'auth/sessionReady' });
          return;
        }

        dispatch({ type: 'auth/loginSuccess', token });

        // Proactively rotate an expired / near-expiry JWT before the first
        // authenticated call. The interceptor also refreshes on 401; doing it
        // here avoids a cold-start race that looked like a daily logout.
        try {
          await authApi.refresh();
          const rotated = await storageService.get<string>('token');
          if (rotated && !cancelled) {
            dispatch({ type: 'auth/loginSuccess', token: rotated });
          }
        } catch {
          // Network / 5xx: keep the stored token. A genuine revoke is handled
          // when onboardingState returns 401 after refresh rejection.
        }

        let obState = null;
        try {
          obState = await authApi.onboardingState();
        } catch (e) {
          if (e instanceof ApiError && e.status === 401) {
            await storageService.remove('token');
            if (!cancelled) {
              dispatch({ type: 'auth/logout' });
              resetTo('Auth');
            }
            return;
          }
          // Transient network error — keep the session; Status retries the backend check.
          obState = null;
        }

        if (cancelled) return;

        routeFromOnboardingState(obState, dispatch);
        if (!cancelled) dispatch({ type: 'auth/sessionReady' });

        (async () => {
          try {
            const pushToken = await resolvePushToken();
            await registerDevicePushToken(pushToken);
          } catch {
            // Non-blocking on cold start
          }
        })().catch(() => undefined);
      } catch {
        if (!cancelled) dispatch({ type: 'auth/sessionReady' });
      }
    })();
    return () => {
      cancelled = true;
      clearTimeout(failsafe);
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
            </View>
          </SessionGate>
        </NavigationContainer>
      </AppStoreProvider>
    </SafeAreaProvider>
  </GestureHandlerRootView>
);

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.screenBg },
});

export default App;
