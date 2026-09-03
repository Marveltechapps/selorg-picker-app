import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { Icon } from '../icons/Icon';
import { colors, weight } from '../../theme';

interface Props {
  title: string;
  onBack?: () => void;
  right?: React.ReactNode;
  dark?: boolean;
}

/** White (or dark green) top bar with a chevron-left back button + title. */
export const AppHeader: React.FC<Props> = ({ title, onBack, right, dark = false }) => {
  const navigation = useNavigation();
  const back = onBack ?? (() => navigation.goBack());
  const fg = dark ? colors.white : colors.ink;
  return (
    <View style={[styles.wrap, dark ? styles.dark : styles.light]}>
      <Pressable onPress={back} hitSlop={10} style={styles.backBtn} accessibilityRole="button" accessibilityLabel="Go back">
        <Icon name="chevronLeft" size={22} color={fg} strokeWidth={2.2} />
      </Pressable>
      <Text style={[styles.title, weight(700), { color: fg }]} numberOfLines={1}>
        {title}
      </Text>
      <View style={styles.right}>{right}</View>
    </View>
  );
};

const styles = StyleSheet.create({
  wrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingHorizontal: 20,
    paddingVertical: 16,
  },
  light: { backgroundColor: colors.surface, borderBottomWidth: 1, borderBottomColor: colors.borderSoft },
  dark: { backgroundColor: colors.inkGreen },
  backBtn: { padding: 4 },
  title: { fontSize: 17, flex: 1 },
  right: { minWidth: 24, alignItems: 'flex-end' },
});
