import React from 'react';
import { StyleSheet, Text, View, ViewStyle } from 'react-native';
import { colors, weight } from '../../theme';

interface Props {
  initials: string;
  size?: number;
  radius?: number;
  bg?: string;
  fg?: string;
  fontSize?: number;
  style?: ViewStyle;
}

export const Avatar: React.FC<Props> = ({
  initials,
  size = 44,
  radius = 14,
  bg = colors.primary,
  fg = colors.white,
  fontSize = 17,
  style,
}) => (
  <View style={[styles.box, { width: size, height: size, borderRadius: radius, backgroundColor: bg }, style]}>
    <Text style={[weight(800), { color: fg, fontSize }]}>{initials}</Text>
  </View>
);

const styles = StyleSheet.create({
  box: { alignItems: 'center', justifyContent: 'center' },
});
