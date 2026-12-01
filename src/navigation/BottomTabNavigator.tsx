import React from 'react';
import { StyleSheet } from 'react-native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { MainTabParamList } from './navigationTypes';
import { Icon } from '../components/icons/Icon';
import { colors, weight } from '../theme';
import type { IconName } from '../types';
import { useStore } from '../store/AppStore';
import { tabBarSideInset, useLayout } from '../hooks/useLayout';
import { HomeScreen } from '../screens/dashboard/HomeScreen';
import { AttendanceScreen } from '../screens/attendance/AttendanceScreen';
import { PerformanceScreen } from '../screens/performance/PerformanceScreen';
import { ProfileScreen } from '../screens/profile/ProfileScreen';

const Tab = createBottomTabNavigator<MainTabParamList>();

const ICONS: Record<keyof MainTabParamList, IconName> = {
  Home: 'home',
  Attendance: 'cal',
  Performance: 'target',
  Profile: 'user',
};

const TAB_CONTENT_HEIGHT = 54;

function renderTabIcon(name: keyof MainTabParamList) {
  return ({ color, focused }: { color: string; focused: boolean }) => (
    <Icon name={ICONS[name]} size={22} color={color} strokeWidth={focused ? 2.4 : 2} />
  );
}

export const BottomTabNavigator: React.FC = () => {
  const { state } = useStore();
  const insets = useSafeAreaInsets();
  // Hide tabs while shift verify (or other full sheets) own the bottom of the screen.
  const hideTabBar =
    state.shift.step !== 'none' || state.ui.deviceSheet || state.wallet.wdSheet;

  const layout = useLayout();
  const side = tabBarSideInset(layout.width);
  const bottomPad = Math.max(insets.bottom, 8);
  const barStyle = hideTabBar
    ? styles.barHidden
    : {
        ...styles.bar,
        height: TAB_CONTENT_HEIGHT + bottomPad,
        paddingBottom: bottomPad,
        ...(side ? {marginHorizontal: side} : null),
      };

  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.inkMuted2,
        tabBarStyle: barStyle,
        tabBarLabelStyle: styles.label,
        tabBarIcon: renderTabIcon(route.name),
      })}>
      <Tab.Screen name="Home" component={HomeScreen} />
      <Tab.Screen name="Attendance" component={AttendanceScreen} />
      <Tab.Screen name="Performance" component={PerformanceScreen} />
      <Tab.Screen name="Profile" component={ProfileScreen} />
    </Tab.Navigator>
  );
};

const styles = StyleSheet.create({
  bar: {
    paddingTop: 8,
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: '#EAEEE9',
  },
  barHidden: { display: 'none' },
  label: { fontSize: 10.5, ...weight(700) },
});
