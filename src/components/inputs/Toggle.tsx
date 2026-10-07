import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { colors } from '../../theme';

interface Props {
  value: boolean;
  onToggle: () => void;
  disabled?: boolean;
}

/** iOS-style switch matching Component.toggleRow() geometry (46×28, knob 22). */
export const Toggle: React.FC<Props> = ({ value, onToggle, disabled = false }) => (
  <Pressable
    onPress={onToggle}
    disabled={disabled}
    accessibilityRole="switch"
    accessibilityState={{ checked: value, disabled }}
    style={[
      styles.track,
      { backgroundColor: value ? colors.primary : colors.toggleOff },
      disabled && styles.disabled,
    ]}>
    <View style={[styles.knob, value ? styles.knobOn : styles.knobOff]} />
  </Pressable>
);

const styles = StyleSheet.create({
  track: { width: 46, height: 28, borderRadius: 15, justifyContent: 'center' },
  disabled: { opacity: 0.55 },
  knobOn: { left: 21 },
  knobOff: { left: 3 },
  knob: {
    position: 'absolute',
    top: 3,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: colors.white,
    shadowColor: '#000',
    shadowOpacity: 0.25,
    shadowRadius: 3,
    shadowOffset: { width: 0, height: 1 },
    elevation: 2,
  },
});
