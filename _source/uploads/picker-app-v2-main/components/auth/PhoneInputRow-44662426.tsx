import React, { useMemo, type RefObject } from "react";
import { View, Text, TextInput, StyleSheet } from "react-native";
import { TouchableOpacity } from "@/utils/touchables";
import { ChevronDown } from "lucide-react-native";
import { useAuthScreenTheme } from "@/hooks/useAuthScreenTheme";
import { useResponsive } from "@/utils/responsive";
import type { CountryOption } from "@/lib/countries";
import { getPlaceholder } from "@/lib/phoneValidation";

interface PhoneInputRowProps {
  country: CountryOption;
  value: string;
  onChangeText: (text: string) => void;
  onCountryPress: () => void;
  hasError?: boolean;
  isFocused?: boolean;
  hasInput?: boolean;
  label: string;
  onFocus?: () => void;
  onBlur?: () => void;
  inputRef?: RefObject<TextInput | null>;
  onSubmitEditing?: () => void;
}

export default function PhoneInputRow({
  country,
  value,
  onChangeText,
  onCountryPress,
  hasError,
  isFocused,
  hasInput,
  label,
  onFocus,
  onBlur,
  inputRef,
  onSubmitEditing,
}: PhoneInputRowProps) {
  const theme = useAuthScreenTheme();
  const r = useResponsive();
  const placeholder = useMemo(() => getPlaceholder(country.code), [country.code]);
  const showFocus = (isFocused || hasInput) && !hasError;

  const styles = useMemo(() => {
    const inputPadV = r.spacing(theme.spacing.md + 2);
    const fontSize = r.scaleFont(theme.typography.fontSize.lg, 15, 17);

    return StyleSheet.create({
      label: {
        fontSize: r.scaleFont(theme.typography.fontSize.md, 13, 15),
        color: theme.colors.textPrimary,
        marginBottom: r.spacing(theme.spacing.sm),
      },
      row: {
        flexDirection: "row",
        alignItems: "stretch",
        borderWidth: 1,
        borderColor: theme.colors.inputBorder,
        borderRadius: theme.radius.md,
        overflow: "hidden",
        backgroundColor: theme.colors.inputBg,
        minHeight: Math.max(48, r.moderateScale(52, 0.35)),
        width: "100%",
      },
      rowFocus: {
        borderColor: theme.colors.inputFocus,
        borderWidth: 2,
      },
      rowError: {
        borderColor: theme.colors.inputBorderError,
        borderWidth: 2,
      },
      countryButton: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
        paddingHorizontal: r.spacing(theme.spacing.md),
        paddingVertical: inputPadV,
        gap: r.spacing(4),
        borderRightWidth: 1,
        borderRightColor: theme.colors.inputBorder,
        backgroundColor: theme.colors.primarySoft,
        flexShrink: 0,
      },
      flag: { fontSize: r.scaleFont(18, 16, 20) },
      dialCode: {
        fontSize,
        fontWeight: theme.typography.fontWeight.semibold,
        color: theme.colors.textPrimary,
      },
      input: {
        flex: 1,
        minWidth: 0,
        paddingHorizontal: r.spacing(theme.spacing.md),
        paddingVertical: inputPadV,
        fontSize,
        color: theme.colors.textPrimary,
      },
    });
  }, [theme, r]);

  return (
    <View>
      <Text style={styles.label}>{label}</Text>
      <View style={[styles.row, showFocus && styles.rowFocus, hasError && styles.rowError]}>
        <TouchableOpacity style={styles.countryButton} onPress={onCountryPress} activeOpacity={0.8}>
          <Text style={styles.flag}>{country.flag}</Text>
          <Text style={styles.dialCode}>{country.dialCode}</Text>
          <ChevronDown size={Math.round(r.moderateScale(14, 0.4))} color={theme.colors.mutedText} />
        </TouchableOpacity>
        <TextInput
          ref={inputRef}
          style={styles.input}
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={theme.colors.placeholder}
          keyboardType="phone-pad"
          autoComplete="tel"
          textContentType="telephoneNumber"
          returnKeyType="done"
          blurOnSubmit
          showSoftInputOnFocus
          onFocus={onFocus}
          onBlur={onBlur}
          onSubmitEditing={onSubmitEditing}
        />
      </View>
    </View>
  );
}
