import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, weight, shadows } from '../../theme';

interface Props {
  month: string;
  onPrev: () => void;
  onNext: () => void;
  /** The current month is the latest one with data, so "next" is disabled there. */
  canNext: boolean;
}

export const MonthPager: React.FC<Props> = ({ month, onPrev, onNext, canNext }) => (
  <View style={styles.pager}>
    <Pressable onPress={onPrev} hitSlop={12} accessibilityRole="button" accessibilityLabel="Previous month">
      <Text style={styles.arrow}>‹</Text>
    </Pressable>
    <Text style={[styles.month, weight(800)]}>{month}</Text>
    <Pressable
      onPress={onNext}
      disabled={!canNext}
      hitSlop={12}
      accessibilityRole="button"
      accessibilityLabel="Next month"
      accessibilityState={{ disabled: !canNext }}
    >
      <Text style={[styles.arrow, !canNext && styles.arrowDisabled]}>›</Text>
    </Pressable>
  </View>
);

const styles = StyleSheet.create({
  pager: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    marginBottom: 16,
    ...shadows.card,
  },
  arrow: { fontSize: 22, color: colors.inkMuted2, paddingHorizontal: 4 },
  arrowDisabled: { opacity: 0.3 },
  month: { fontSize: 15 },
});
