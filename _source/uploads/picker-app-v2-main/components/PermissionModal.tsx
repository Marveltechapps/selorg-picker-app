import React, { useMemo } from "react";
import { Modal, View, Text, StyleSheet, Platform, TouchableOpacity } from "react-native";
import ModalGestureRoot from "./ModalGestureRoot";
import { Bell, Camera, Battery, MapPin, MapPinned, LucideIcon } from "lucide-react-native";
import { PermissionsState } from "@/state/authContext";
import { Shadows } from "@/constants/theme";
import { useResponsive } from "@/utils/responsive";

interface PermissionModalProps {
  visible: boolean;
  permissionKey: keyof PermissionsState;
  onAllow: () => void;
  onDontAllow: () => void;
  onConfirmExpoGo?: () => void;
  showExpoGoConfirmButton?: boolean;
}

const PERMISSION_CONFIG: Record<
  keyof PermissionsState,
  {
    icon: LucideIcon;
    title: string;
    body: string;
  }
> = {
  pushNotifications: {
    icon: Bell,
    title: '"Picker Pro" Would Like to Send You Notifications',
    body: "Notifications may include alerts, sounds, and icon badges.",
  },
  camera: {
    icon: Camera,
    title: '"Picker Pro" Would Like to Access the Camera',
    body: "We need your camera to take pictures or upload documents.",
  },
  battery: {
    icon: Battery,
    title: '"Picker Pro" Would Like to Access Battery Usage',
    body: "We need unrestricted battery usage to connect you to nearby Stores.",
  },
  location: {
    icon: MapPin,
    title: '"Picker Pro" Would Like to Access Your Location',
    body: "We need your location to connect you to nearby Stores.",
  },
  backgroundLocation: {
    icon: MapPinned,
    title: '"Picker Pro" Would Like to Access Your Location',
    body: "We require background location for accurate rider location updates and geofence detection.",
  },
};

export default function PermissionModal({
  visible,
  permissionKey,
  onAllow,
  onDontAllow,
  onConfirmExpoGo,
  showExpoGoConfirmButton,
}: PermissionModalProps) {
  const config = PERMISSION_CONFIG[permissionKey];
  const Icon = config.icon;
  const r = useResponsive();

  const styles = useMemo(() => {
    const pad = Math.max(16, Math.min(r.horizontalPadding, 28));
    const cardMax = r.isLandscape
      ? Math.min(400, r.width * 0.55)
      : Math.min(r.isTablet ? 400 : 360, r.width - pad * 2);
    const iconSize = r.moderateScale(80, 0.4);
    const btnMinH = Math.max(52, r.moderateScale(56, 0.35));
    const titleSize = r.scaleFont(18, 16, 20);
    const bodySize = r.scaleFont(14, 13, 16);
    const btnTextSize = r.scaleFont(17, 15, 18);
    const cardRadius = r.moderateScale(24, 0.4);

    return StyleSheet.create({
      overlay: {
        flex: 1,
        backgroundColor: "rgba(0, 0, 0, 0.4)",
        justifyContent: "center",
        alignItems: "center",
        paddingHorizontal: pad,
        paddingVertical: r.isLandscape ? r.spacing(12) : r.spacing(20),
      },
      modalCard: {
        backgroundColor: "#FFFFFF",
        borderRadius: cardRadius,
        width: "100%",
        maxWidth: cardMax,
        alignSelf: "center",
        overflow: "hidden",
        ...(Platform.OS === "web"
          ? { boxShadow: "0px 8px 16px rgba(0, 0, 0, 0.2)", elevation: 6 }
          : { ...Shadows.xl, shadowOpacity: 0.2 }),
      },
      iconContainer: {
        alignItems: "center",
        justifyContent: "center",
        paddingTop: r.spacing(32),
        paddingBottom: r.spacing(20),
        paddingHorizontal: r.spacing(24),
      },
      iconWrapper: {
        width: iconSize,
        height: iconSize,
        borderRadius: r.moderateScale(24, 0.4),
        backgroundColor: "#EEEEF5",
        alignItems: "center",
        justifyContent: "center",
      },
      title: {
        fontSize: titleSize,
        fontWeight: "700",
        color: "#111827",
        textAlign: "center",
        paddingHorizontal: r.spacing(24),
        marginBottom: r.spacing(12),
        lineHeight: titleSize * 1.35,
      },
      body: {
        fontSize: bodySize,
        fontWeight: "400",
        color: "#6B7280",
        textAlign: "center",
        paddingHorizontal: r.spacing(24),
        marginBottom: r.spacing(24),
        lineHeight: bodySize * 1.45,
      },
      expoGoHint: {
        fontSize: r.scaleFont(13, 12, 14),
        fontWeight: "500",
        color: "#F59E0B",
        textAlign: "center",
        paddingHorizontal: r.spacing(16),
        marginBottom: r.spacing(16),
        lineHeight: r.scaleFont(13, 12, 14) * 1.4,
        backgroundColor: "#FEF3C7",
        paddingVertical: r.spacing(10),
        borderRadius: 8,
        marginHorizontal: r.spacing(12),
      },
      divider: {
        height: StyleSheet.hairlineWidth,
        backgroundColor: "#E5E7EB",
      },
      buttonContainer: {
        flexDirection: "row",
        alignItems: "stretch",
        width: "100%",
        minHeight: btnMinH,
      },
      /** Flex slot so left/right halves stay equal regardless of label length */
      buttonSlot: {
        flex: 1,
        flexBasis: 0,
        minWidth: 0,
      },
      button: {
        width: "100%",
        minHeight: btnMinH,
        alignItems: "center",
        justifyContent: "center",
        paddingHorizontal: 12,
        paddingVertical: 12,
      },
      buttonLeft: {
        borderBottomLeftRadius: cardRadius,
      },
      buttonRight: {
        borderBottomRightRadius: cardRadius,
      },
      buttonDivider: {
        width: StyleSheet.hairlineWidth,
        backgroundColor: "#E5E7EB",
        alignSelf: "stretch",
      },
      buttonText: {
        fontSize: btnTextSize,
        fontWeight: "600",
        color: "#121358",
        textAlign: "center",
      },
      buttonTextPrimary: {
        fontWeight: "700",
      },
      buttonTextWarning: {
        color: "#F59E0B",
        fontWeight: "600",
      },
    });
  }, [r]);

  const iconGlyph = Math.round(r.moderateScale(36, 0.4));

  return (
    <Modal visible={visible} transparent animationType="fade" statusBarTranslucent>
      <ModalGestureRoot>
        <View style={styles.overlay}>
          <View style={styles.modalCard} collapsable={false}>
            <View style={styles.iconContainer}>
              <View style={styles.iconWrapper}>
                <Icon color="#121358" size={iconGlyph} strokeWidth={2} />
              </View>
            </View>

            <Text style={styles.title}>{config.title}</Text>
            <Text style={styles.body}>{config.body}</Text>

            {showExpoGoConfirmButton ? (
              <Text style={styles.expoGoHint}>
                If you've enabled "Allow all the time" in Settings, tap "Confirm" below.
              </Text>
            ) : null}

            <View style={styles.divider} />

            <View style={styles.buttonContainer}>
              <View style={styles.buttonSlot}>
                <TouchableOpacity
                  style={[styles.button, styles.buttonLeft]}
                  onPress={onDontAllow}
                  activeOpacity={0.6}
                  accessibilityRole="button"
                  accessibilityLabel="Don't Allow"
                >
                  <Text style={styles.buttonText} numberOfLines={1} adjustsFontSizeToFit>
                    Don&apos;t Allow
                  </Text>
                </TouchableOpacity>
              </View>

              {showExpoGoConfirmButton && onConfirmExpoGo ? (
                <>
                  <View style={styles.buttonDivider} />
                  <View style={styles.buttonSlot}>
                    <TouchableOpacity
                      style={styles.button}
                      onPress={onConfirmExpoGo}
                      activeOpacity={0.6}
                      accessibilityRole="button"
                      accessibilityLabel="Confirm"
                    >
                      <Text
                        style={[styles.buttonText, styles.buttonTextWarning]}
                        numberOfLines={1}
                        adjustsFontSizeToFit
                      >
                        Confirm
                      </Text>
                    </TouchableOpacity>
                  </View>
                </>
              ) : null}

              <View style={styles.buttonDivider} />

              <View style={styles.buttonSlot}>
                <TouchableOpacity
                  style={[styles.button, styles.buttonRight]}
                  onPress={onAllow}
                  activeOpacity={0.6}
                  accessibilityRole="button"
                  accessibilityLabel="Allow"
                >
                  <Text
                    style={[styles.buttonText, styles.buttonTextPrimary]}
                    numberOfLines={1}
                    adjustsFontSizeToFit
                  >
                    Allow
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </View>
      </ModalGestureRoot>
    </Modal>
  );
}
