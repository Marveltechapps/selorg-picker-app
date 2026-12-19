import React from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  View,
  ViewStyle,
  RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors } from '../../theme';

interface Props {
  children: React.ReactNode;
  scroll?: boolean;
  padded?: boolean;
  background?: string;
  contentStyle?: ViewStyle;
  edges?: ('top' | 'bottom' | 'left' | 'right')[];
  onRefresh?: () => void;
  refreshing?: boolean;
  testID?: string;
  /** Wrap content so the keyboard does not cover fields/buttons. */
  keyboard?: boolean;
  /**
   * Accepted so existing screens keep compiling. Pages always fill the window;
   * tablet grids live in the screen, not in a centered column.
   */
  constrainWidth?: boolean;
  contentMaxWidth?: number;
}

export const Screen: React.FC<Props> = ({
  children,
  scroll = true,
  padded = false,
  background = colors.screenBg,
  contentStyle,
  edges = ['top'],
  onRefresh,
  refreshing = false,
  testID,
  keyboard = false,
}) => {
  const resolvedEdges = Array.from(new Set([...edges, 'left' as const, 'right' as const]));
  const inner = [styles.stretch, padded ? styles.padded : null, contentStyle].filter(Boolean);

  const body = scroll ? (
    <ScrollView
      style={styles.flex}
      contentContainerStyle={[styles.grow, ...inner]}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag"
      showsVerticalScrollIndicator={false}
      refreshControl={
        onRefresh ? (
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />
        ) : undefined
      }>
      {children}
    </ScrollView>
  ) : (
    <View style={[styles.flex, ...inner]}>{children}</View>
  );

  const withKeyboard = keyboard ? (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior="padding"
      keyboardVerticalOffset={Platform.OS === 'ios' ? 8 : 0}>
      {body}
    </KeyboardAvoidingView>
  ) : (
    body
  );

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: background }]} edges={resolvedEdges} testID={testID}>
      {withKeyboard}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safe: { flex: 1 },
  flex: { flex: 1 },
  grow: { flexGrow: 1 },
  stretch: { width: '100%', alignItems: 'stretch' },
  padded: { padding: 16, paddingBottom: 28 },
});
