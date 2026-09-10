import { TouchableOpacity } from "@/utils/touchables";
import React, { useMemo } from "react";
import { Text, View, StyleSheet, Platform } from "react-native";
import { ChevronRight, LucideIcon } from "lucide-react-native";
import { PermissionStatus } from "@/state/authContext";
import { Shadows } from "@/constants/theme";
import { useResponsive } from "@/utils/responsive";

interface PermissionCardProps {
  icon: LucideIcon;
  title: string;
  description: string;
  status?: PermissionStatus;
  onPress: () => void;
}

export default function PermissionCard({
  icon: Icon,
  title,
  description,
  status = "pending",
  onPress,
}: PermissionCardProps) {
  const isAllowed = status === "allowed";
  const r = useResponsive();

  const styles = useMemo(() => {
    const iconBox = r.moderateScale(56, 0.4);
    const titleSize = r.scaleFont(17, 15, 19);
    const descSize = r.scaleFont(14, 12, 15);

    return StyleSheet.create({
      card: {
        backgroundColor: "#FFFFFF",
        borderRadius: r.moderateScale(20, 0.4),
        paddingVertical: r.spacing(18),
        paddingHorizontal: r.spacing(18),
        flexDirection: "row",
        alignItems: "center",
        gap: r.spacing(14),
        marginBottom: r.spacing(12),
        width: "100%",
        alignSelf: "center",
        ...(r.isTablet ? { maxWidth: 560 } : null),
        ...(Platform.OS === "web"
          ? { boxShadow: "0px 2px 8px rgba(0, 0, 0, 0.06)", elevation: 2 }
          : { ...Shadows.md, shadowOpacity: 0.06 }),
        borderWidth: 2,
        borderColor: "transparent",
      },
      cardAllowed: {
        backgroundColor: "#F0FDF4",
        borderColor: "#10B981",
        ...(Platform.OS === "web"
          ? { boxShadow: "0px 4px 12px rgba(16, 185, 129, 0.15)", elevation: 4 }
          : { ...Shadows.lg, shadowColor: "#10B981", shadowOpacity: 0.15 }),
      },
      iconWrapper: {
        width: iconBox,
        height: iconBox,
        borderRadius: r.moderateScale(16, 0.4),
        backgroundColor: "#EEEEF5",
        alignItems: "center",
        justifyContent: "center",
        flexShrink: 0,
      },
      iconWrapperAllowed: {
        backgroundColor: "#D1FAE5",
      },
      content: {
        flex: 1,
        minWidth: 0,
        gap: r.spacing(4),
      },
      title: {
        fontSize: titleSize,
        fontWeight: "700",
        color: "#111827",
      },
      description: {
        fontSize: descSize,
        fontWeight: "400",
        color: "#6B7280",
        lineHeight: descSize * 1.4,
      },
      chevron: {
        flexShrink: 0,
      },
    });
  }, [r]);

  const iconGlyph = Math.round(r.moderateScale(28, 0.4));
  const chevronGlyph = Math.round(r.moderateScale(24, 0.35));

  return (
    <TouchableOpacity
      style={[styles.card, isAllowed && styles.cardAllowed]}
      onPress={onPress}
      activeOpacity={0.7}
    >
      <View style={[styles.iconWrapper, isAllowed && styles.iconWrapperAllowed]}>
        <Icon color={isAllowed ? "#10B981" : "#121358"} size={iconGlyph} strokeWidth={2} />
      </View>
      <View style={styles.content}>
        <Text style={styles.title} numberOfLines={2}>
          {title}
        </Text>
        <Text style={styles.description}>{description}</Text>
      </View>
      <View style={styles.chevron}>
        <ChevronRight
          color={isAllowed ? "#10B981" : "#9CA3AF"}
          size={chevronGlyph}
          strokeWidth={2}
        />
      </View>
    </TouchableOpacity>
  );
}
