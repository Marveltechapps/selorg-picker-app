import React, { useMemo } from "react";
import { View, Text, StyleSheet } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAuthScreenTheme } from "@/hooks/useAuthScreenTheme";
import { useResponsive } from "@/utils/responsive";

export default function AuthHeader() {
  const insets = useSafeAreaInsets();
  const theme = useAuthScreenTheme();
  const r = useResponsive();

  const headerBodyHeight = useMemo(() => {
    const ratio = r.isLandscape ? 0.1 : 0.14;
    const calculated = r.height * ratio;
    const minH = r.isSmallScreen ? 72 : 88;
    const maxH = r.isTablet ? 140 : r.isLandscape ? 96 : 120;
    return Math.min(Math.max(calculated, minH), maxH);
  }, [r]);

  const styles = useMemo(
    () =>
      StyleSheet.create({
        header: {
          backgroundColor: theme.colors.headerBg,
          borderBottomWidth: StyleSheet.hairlineWidth,
          borderBottomColor: theme.colors.headerBorder,
          borderBottomLeftRadius: r.moderateScale(theme.layout.headerRadius, 0.4),
          borderBottomRightRadius: r.moderateScale(theme.layout.headerRadius, 0.4),
          overflow: "hidden",
          shadowColor: "#000",
          shadowOffset: { width: 0, height: 2 },
          shadowOpacity: 0.05,
          shadowRadius: 6,
          elevation: 2,
          paddingTop: insets.top,
          minHeight: headerBodyHeight + insets.top,
        },
        brandCenter: {
          flexGrow: 1,
          width: "100%",
          minHeight: headerBodyHeight,
          alignItems: "center",
          justifyContent: "center",
          paddingHorizontal: r.horizontalPadding,
        },
        brandName: {
          fontSize: r.scaleFont(theme.typography.fontSize.xl, 16, 22),
          fontWeight: theme.typography.fontWeight.bold,
          color: theme.colors.headerBrand,
          letterSpacing: theme.typography.letterSpacing.normal,
          textAlign: "center",
        },
      }),
    [theme, r, insets.top, headerBodyHeight]
  );

  return (
    <View style={styles.header}>
      <View style={styles.brandCenter}>
        <Text style={styles.brandName} numberOfLines={1} adjustsFontSizeToFit>
          {theme.brandName}
        </Text>
      </View>
    </View>
  );
}
