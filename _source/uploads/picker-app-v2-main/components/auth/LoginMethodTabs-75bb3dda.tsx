import React, { useMemo } from "react";
import { View, Text, StyleSheet, TouchableOpacity } from "react-native";
import { useAuthScreenTheme } from "@/hooks/useAuthScreenTheme";
import { useResponsive } from "@/utils/responsive";
import type { LoginMode } from "@/services/auth.service";

interface LoginMethodTabsProps {
  value: LoginMode;
  onChange: (mode: LoginMode) => void;
}

const TABS: { key: LoginMode; label: string }[] = [
  { key: "mobile", label: "Mobile" },
  { key: "email", label: "Email" },
  { key: "whatsapp", label: "WhatsApp" },
];

/**
 * Equal-width tabs. Outer View owns flex:1 — GH TouchableOpacity does not
 * expand reliably with flex on Android, which left empty space on the right.
 */
export default function LoginMethodTabs({ value, onChange }: LoginMethodTabsProps) {
  const theme = useAuthScreenTheme();
  const r = useResponsive();

  const styles = useMemo(() => {
    const trackPad = 4;
    const gap = 4;
    const radius = theme.layout.tabRadius;
    const labelSize = r.isSmallScreen ? 13 : 14;
    const tabMinH = 44;

    return StyleSheet.create({
      track: {
        flexDirection: "row",
        alignItems: "stretch",
        alignSelf: "stretch",
        width: "100%",
        backgroundColor: theme.colors.tabTrack,
        borderRadius: radius,
        padding: trackPad,
        gap,
      },
      tabSlot: {
        flex: 1,
        flexBasis: 0,
        minWidth: 0,
      },
      tab: {
        width: "100%",
        minHeight: tabMinH,
        paddingVertical: 10,
        paddingHorizontal: 4,
        borderRadius: Math.max(8, radius - trackPad),
        alignItems: "center",
        justifyContent: "center",
      },
      tabActive: {
        backgroundColor: theme.colors.tabActiveBg,
        shadowColor: theme.colors.tabActiveBg,
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.2,
        shadowRadius: 4,
        elevation: 3,
      },
      tabLabel: {
        fontSize: labelSize,
        fontWeight: theme.typography.fontWeight.bold,
        color: theme.colors.tabInactiveText,
        textAlign: "center",
      },
      tabLabelActive: {
        color: theme.colors.onPrimary,
      },
    });
  }, [theme, r.isSmallScreen]);

  return (
    <View style={styles.track} accessibilityRole="tablist">
      {TABS.map((tab) => {
        const active = value === tab.key;
        return (
          <View key={tab.key} style={styles.tabSlot}>
            <TouchableOpacity
              style={[styles.tab, active && styles.tabActive]}
              onPress={() => onChange(tab.key)}
              activeOpacity={0.85}
              accessibilityRole="tab"
              accessibilityState={{ selected: active }}
            >
              <Text
                style={[styles.tabLabel, active && styles.tabLabelActive]}
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.8}
              >
                {tab.label}
              </Text>
            </TouchableOpacity>
          </View>
        );
      })}
    </View>
  );
}
