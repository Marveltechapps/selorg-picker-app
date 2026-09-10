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
import { Colors, Typography, Spacing, BorderRadius } from "@/constants/theme";

interface ExitConfirmModalProps {
  visible: boolean;
  onConfirm: () => void | Promise<void>;
  onCancel: () => void;
  loading?: boolean;
}

/**
 * Use RN Pressable/TouchableOpacity (not gesture-handler) inside Modal.
 * An absolute GH Pressable backdrop otherwise steals Cancel/Confirm taps on Android.
 */
export default function ExitConfirmModal({
  visible,
  onConfirm,
  onCancel,
  loading = false,
}: ExitConfirmModalProps) {
  const handleConfirm = () => {
    if (loading) return;
    void onConfirm();
  };

  const handleCancel = () => {
    if (loading) return;
    onCancel();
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
            <View style={styles.iconWrap}>
              <AlertCircle color={Colors.error[400]} size={40} strokeWidth={2} />
            </View>
            <Text style={styles.title}>Exit</Text>
            <Text style={styles.message}>Do you want to exit?</Text>
            <View style={styles.buttons}>
              <TouchableOpacity
                style={[styles.btn, styles.btnCancel]}
                onPress={handleCancel}
                disabled={loading}
                activeOpacity={0.85}
                accessibilityRole="button"
                accessibilityLabel="Cancel"
              >
                <Text style={styles.btnCancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.btn, styles.btnConfirm]}
                onPress={handleConfirm}
                disabled={loading}
                activeOpacity={0.85}
                accessibilityRole="button"
                accessibilityLabel="Confirm"
              >
                {loading ? (
                  <ActivityIndicator color="#FFFFFF" size="small" />
                ) : (
                  <Text style={styles.btnConfirmText}>Confirm</Text>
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
    backgroundColor: "rgba(0, 0, 0, 0.45)",
    justifyContent: "center",
    alignItems: "center",
    padding: Spacing["2xl"],
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 0,
  },
  modalCard: {
    backgroundColor: Colors.white,
    borderRadius: BorderRadius["2xl"],
    padding: Spacing["2xl"],
    width: "100%",
    maxWidth: 340,
    alignItems: "center",
    zIndex: 2,
    elevation: 24,
    ...(Platform.OS === "web"
      ? {
          position: "relative" as const,
          boxShadow: "0 20px 40px rgba(0, 0, 0, 0.12), 0 8px 16px rgba(139, 92, 246, 0.08)",
        }
      : {
          shadowColor: "#000",
          shadowOffset: { width: 0, height: 8 },
          shadowOpacity: 0.12,
          shadowRadius: 24,
        }),
  },
  iconWrap: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: Colors.error[50],
    alignItems: "center",
    justifyContent: "center",
    marginBottom: Spacing.lg,
  },
  title: {
    fontSize: Typography.fontSize["2xl"],
    fontWeight: Typography.fontWeight.bold,
    color: Colors.text.primary,
    marginBottom: Spacing.sm,
    textAlign: "center",
  },
  message: {
    fontSize: Typography.fontSize.md,
    fontWeight: Typography.fontWeight.regular,
    color: Colors.text.secondary,
    lineHeight: 22,
    textAlign: "center",
    marginBottom: Spacing["2xl"],
    paddingHorizontal: Spacing.sm,
  },
  buttons: {
    flexDirection: "row",
    width: "100%",
    gap: Spacing.md,
  },
  btn: {
    flex: 1,
    minHeight: 48,
    paddingVertical: 14,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  btnCancel: {
    backgroundColor: Colors.gray[100],
  },
  btnConfirm: {
    backgroundColor: Colors.error[400],
  },
  btnCancelText: {
    fontSize: Typography.fontSize.lg,
    fontWeight: Typography.fontWeight.semibold,
    color: Colors.text.primary,
  },
  btnConfirmText: {
    fontSize: Typography.fontSize.lg,
    fontWeight: Typography.fontWeight.semibold,
    color: Colors.white,
  },
});
