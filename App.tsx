import React from 'react';
import { StatusBar, StyleSheet, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { NavigationContainer } from '@react-navigation/native';
import { navigationRef } from './src/navigation/navigationRef';
import { RootNavigator } from './src/navigation/RootNavigator';
import { AppStoreProvider } from './src/store/AppStore';
import { OverlayHost } from './src/overlays/OverlayHost';
import { DataStateSwitcher } from './src/components/dev/DataStateSwitcher';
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

const App: React.FC = () => (
  <GestureHandlerRootView style={styles.root}>
    <SafeAreaProvider>
      <AppStoreProvider>
        <StatusBar barStyle="dark-content" />
        <NavigationContainer ref={navigationRef} theme={navTheme}>
          <View style={styles.root}>
            <RootNavigator />
            <OverlayHost />
            <DataStateSwitcher />
          </View>
        </NavigationContainer>
      </AppStoreProvider>
    </SafeAreaProvider>
  </GestureHandlerRootView>
);

const styles = StyleSheet.create({
  root: { flex: 1 },
});

export default App;
