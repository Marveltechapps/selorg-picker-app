import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { BottomSheet } from '../components/bottomSheets/BottomSheet';
import { Icon } from '../components/icons/Icon';
import { PrimaryButton } from '../components/buttons/PrimaryButton';
import { colors, weight } from '../theme';
import { useShift } from '../hooks/useShift';

export const ShiftVerifySheet: React.FC = () => {
  const shift = useShift();
  const visible = shift.step !== 'none';

  return (
    <BottomSheet visible={visible} onClose={shift.closeSheet}>
      {shift.step === 'location' && (
        <View style={styles.center}>
          <View style={styles.iconBox}>
            <Icon name="pin" size={38} color={colors.primary} strokeWidth={2} />
          </View>
          <Text style={[styles.h1, weight(800)]}>Verify your location</Text>
          <Text style={styles.copy}>
            Checking you're within <Text style={weight(700)}>150 m</Text> of Indiranagar Darkstore.
          </Text>
          <View style={styles.locPill}>
            <View style={styles.locDot} />
            <Text style={[styles.locText, weight(700)]}>You're on site · ±8 m accuracy</Text>
          </View>
          <PrimaryButton label="Location verified · Continue" onPress={() => shift.setStep('identity')} height={52} fontSize={15} />
          <Pressable style={styles.cancel} onPress={shift.closeSheet}>
            <Text style={styles.cancelText}>Cancel</Text>
          </Pressable>
        </View>
      )}

      {shift.step === 'identity' && (
        <View>
          <Text style={[styles.h1, styles.tc, weight(800)]}>Verify your identity</Text>
          <Text style={[styles.copy, styles.tc]}>Choose a method to confirm it's you</Text>
          {[
            { icon: 'face' as const, title: 'Face verification', sub: 'Recommended · fastest' },
            { icon: 'fingerprint' as const, title: 'Fingerprint', sub: 'Use device biometrics' },
          ].map(o => (
            <Pressable key={o.title} style={styles.methodRow} onPress={() => shift.setStep('face')}>
              <View style={styles.methodIcon}>
                <Icon name={o.icon} size={24} color={colors.primary} strokeWidth={1.8} />
              </View>
              <View style={styles.flex1}>
                <Text style={[styles.methodTitle, weight(800)]}>{o.title}</Text>
                <Text style={styles.methodSub}>{o.sub}</Text>
              </View>
              <Icon name="chevronRight" size={20} color={colors.inkMuted2} strokeWidth={2} />
            </Pressable>
          ))}
        </View>
      )}

      {shift.step === 'face' && (
        <View style={styles.center}>
          <Text style={[styles.h1, weight(800)]}>Scanning your face…</Text>
          <View style={styles.faceCircle}>
            <Icon name="face" size={80} color={colors.primary} />
          </View>
          <Text style={styles.copy}>Hold still and keep your face in the circle</Text>
          <PrimaryButton label="Simulate success" onPress={() => shift.setStep('success')} height={52} fontSize={15} />
        </View>
      )}

      {shift.step === 'success' && (
        <View style={styles.center}>
          <View style={styles.successCircle}>
            <Icon name="check" size={46} color={colors.primary} strokeWidth={2.4} />
          </View>
          <Text style={[styles.h1, weight(800)]}>Verified, Rahul!</Text>
          <Text style={styles.copy}>Location & face confirmed at Indiranagar Darkstore. Ready to start your shift.</Text>
          <PrimaryButton label="Start work" onPress={shift.startWork} height={52} fontSize={15} testID="start-work" />
        </View>
      )}
    </BottomSheet>
  );
};

const styles = StyleSheet.create({
  center: { alignItems: 'center' },
  flex1: { flex: 1 },
  tc: { textAlign: 'center' },
  iconBox: { width: 80, height: 80, borderRadius: 22, backgroundColor: colors.primarySoftBg, alignItems: 'center', justifyContent: 'center', marginBottom: 16 },
  h1: { fontSize: 20, marginBottom: 8 },
  copy: { fontSize: 13.5, color: colors.inkSecondary, lineHeight: 22, textAlign: 'center', marginBottom: 18 },
  locPill: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: colors.primarySoftBg, paddingHorizontal: 16, paddingVertical: 9, borderRadius: 11, marginBottom: 22 },
  locDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.primary },
  locText: { color: colors.primary, fontSize: 13 },
  cancel: { paddingVertical: 12, marginTop: 6 },
  cancelText: { color: colors.inkMuted, fontSize: 13.5, ...weight(600) },
  methodRow: { flexDirection: 'row', alignItems: 'center', gap: 14, backgroundColor: colors.neutralGreenBg3, borderWidth: 1, borderColor: colors.border, borderRadius: 16, padding: 16, marginBottom: 12 },
  methodIcon: { width: 48, height: 48, borderRadius: 13, backgroundColor: colors.primarySoftBg, alignItems: 'center', justifyContent: 'center' },
  methodTitle: { fontSize: 15 },
  methodSub: { fontSize: 12.5, color: colors.inkSecondary },
  faceCircle: { width: 180, height: 180, borderRadius: 90, backgroundColor: colors.primarySoftBg, alignItems: 'center', justifyContent: 'center', marginBottom: 20, borderWidth: 3, borderColor: colors.primary },
  successCircle: { width: 92, height: 92, borderRadius: 46, backgroundColor: colors.primarySoftBg, alignItems: 'center', justifyContent: 'center', marginBottom: 18 },
});
