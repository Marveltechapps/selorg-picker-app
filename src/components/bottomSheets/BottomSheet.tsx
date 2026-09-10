import React, { useEffect, useRef } from 'react';
import { Animated, Easing, Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors } from '../../theme';

interface Props {
  visible: boolean;
  onClose: () => void;
  children: React.ReactNode;
  /** center = alert dialog; bottom = action sheet. */
  variant?: 'bottom' | 'center';
  dismissable?: boolean;
}

export const BottomSheet: React.FC<Props> = ({ visible, onClose, children, variant = 'bottom', dismissable = true }) => {
  const anim = useRef(new Animated.Value(0)).current;
  const insets = useSafeAreaInsets();

  useEffect(() => {
    Animated.timing(anim, {
      toValue: visible ? 1 : 0,
      duration: visible ? 260 : 160,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [visible, anim]);

  const translateY = anim.interpolate({ inputRange: [0, 1], outputRange: [variant === 'bottom' ? 400 : 40, 0] });
  const bottomPad = variant === 'bottom' ? Math.max(insets.bottom, 12) + 16 : undefined;

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      <Pressable style={[styles.scrim, variant === 'center' && styles.scrimCenter]} onPress={dismissable ? onClose : undefined}>
        <Pressable
          style={variant === 'bottom' ? styles.bottomWrap : styles.centerWrap}
          onPress={e => e.stopPropagation()}>
          <Animated.View
            style={[
              variant === 'bottom' ? styles.sheet : styles.dialog,
              bottomPad != null ? { paddingBottom: bottomPad } : null,
              { transform: [{ translateY }], opacity: anim },
            ]}>
            {variant === 'bottom' ? <View style={styles.grabber} /> : null}
            <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} bounces={false}>
              {children}
            </ScrollView>
          </Animated.View>
        </Pressable>
      </Pressable>
    </Modal>
  );
};

const styles = StyleSheet.create({
  scrim: { flex: 1, backgroundColor: colors.overlayScrim, justifyContent: 'flex-end' },
  scrimCenter: { justifyContent: 'center', padding: 28 },
  bottomWrap: { width: '100%' },
  centerWrap: { width: '100%' },
  sheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: 26,
    borderTopRightRadius: 26,
    paddingHorizontal: 22,
    paddingTop: 22,
    maxHeight: '88%',
  },
  dialog: { backgroundColor: colors.surface, borderRadius: 22, padding: 24, maxHeight: '80%' },
  grabber: { width: 44, height: 5, borderRadius: 3, backgroundColor: '#DDE4DD', alignSelf: 'center', marginBottom: 18 },
});
