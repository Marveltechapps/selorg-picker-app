import React from "react";
import {
  Modal,
  View,
  Text,
  StyleSheet,
  ActivityIndicator,
  Platform,
  Pressable,
  TouchableOpacity,
} from "react-native";
import ModalGestureRoot from "./ModalGestureRoot";
import { AlertCircle } from "lucide-react-native";
import { Colors, Typography, Spacing, BorderRadius, Shadows } from "@/constants/theme";

interface ConfirmationModalProps {
  visible: boolean;
  title?: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  onConfirm: () => void;
  onCancel: () => void;
  loading?: boolean;
}

/**
 * Use RN Pressable/TouchableOpacity inside Modal — GH absolute backdrop
 * otherwise intercepts Cancel/Confirm taps on Android.
 */
export default function ConfirmationModal({
  visible,
  title = "Confirm Action",
  message,
  confirmText = "Confirm",
  cancelText = "Cancel",
  onConfirm,
  onCancel,
  loading = false,
}: ConfirmationModalProps) {
  const handleCancel = () => {
    if (loading) return;
    onCancel();
  };

  const handleConfirm = () => {
    if (loading) return;
    onConfirm();
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={loading ? undefined : onCancel}
    >
      <ModalGestureRoot>
        <View style={styles.overlay} pointerEvents="box-none">
          <Pressable
            style={styles.backdrop}
            onPress={handleCancel}
            disabled={loading}
            accessibilityRole="button"
            accessibilityLabel="Dismiss"
          />
          <View style={styles.modalCard} collapsable={false} pointerEvents="auto">
            <View style={styles.iconContainer}>
              <View style={styles.iconWrapper}>
                <AlertCircle color={Colors.warning[400]} size={36} strokeWidth={2} />
              </View>
            </View>

            <Text style={styles.title}>{title}</Text>
            <Text style={styles.body}>{message}</Text>

            <View style={styles.divider} />

            <View style={styles.buttonContainer}>
              <TouchableOpacity
                style={[styles.button, styles.buttonLeft]}
                onPress={handleCancel}
                disabled={loading}
                activeOpacity={0.7}
                hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
                accessibilityRole="button"
                accessibilityLabel={cancelText}
              >
                <Text style={styles.buttonText}>{cancelText}</Text>
              </TouchableOpacity>

              <View style={styles.buttonDivider} />

              <TouchableOpacity
                style={[styles.button, styles.buttonRight]}
                onPress={handleConfirm}
                disabled={loading}
                activeOpacity={0.7}
                hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
                accessibilityRole="button"
                accessibilityLabel={confirmText}
              >
                {loading ? (
                  <ActivityIndicator size="small" color={Colors.white} />
                ) : (
                  <Text style={[styles.buttonText, styles.buttonTextPrimary]}>{confirmText}</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </ModalGestureRoot>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.4)",
    justifyContent: "center",
    alignItems: "center",
    padding: Spacing.xl,
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 0,
  },
  modalCard: {
    backgroundColor: Colors.white,
    borderRadius: BorderRadius["2xl"],
    width: "100%",
    maxWidth: 340,
    overflow: "hidden",
    zIndex: 2,
    elevation: 24,
    ...(Platform.OS === "web"
      ? { position: "relative" as const, boxShadow: "0px 8px 16px rgba(0, 0, 0, 0.2)" }
      : { ...Shadows.xl, shadowOpacity: 0.2 }),
  },
  iconContainer: {
    alignItems: "center",
    paddingTop: Spacing["3xl"],
    paddingBottom: Spacing.xl,
  },
  iconWrapper: {
    width: 80,
    height: 80,
    borderRadius: BorderRadius["2xl"],
    backgroundColor: Colors.warning[50],
    alignItems: "center",
    justifyContent: "center",
  },
  title: {
    fontSize: Typography.fontSize.xl,
    fontWeight: Typography.fontWeight.bold,
    color: Colors.text.primary,
    textAlign: "center",
    paddingHorizontal: Spacing["2xl"],
    marginBottom: Spacing.md,
    lineHeight: 24,
  },
  body: {
    fontSize: Typography.fontSize.md,
    fontWeight: Typography.fontWeight.regular,
    color: Colors.text.secondary,
    textAlign: "center",
    paddingHorizontal: Spacing["2xl"],
    marginBottom: Spacing["2xl"],
    lineHeight: 20,
  },
  divider: {
    height: 1,
    backgroundColor: Colors.border.medium,
  },
  buttonContainer: {
    flexDirection: "row",
    minHeight: 56,
  },
  button: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 14,
  },
  buttonLeft: {
    borderBottomLeftRadius: BorderRadius["2xl"],
  },
  buttonRight: {
    borderBottomRightRadius: BorderRadius["2xl"],
    backgroundColor: Colors.error[400],
  },
  buttonDivider: {
    width: 1,
    backgroundColor: Colors.border.medium,
  },
  buttonText: {
    fontSize: Typography.fontSize.lg,
    fontWeight: Typography.fontWeight.semibold,
    color: Colors.primary[650],
  },
  buttonTextPrimary: {
    fontWeight: Typography.fontWeight.bold,
    color: Colors.white,
  },
});
