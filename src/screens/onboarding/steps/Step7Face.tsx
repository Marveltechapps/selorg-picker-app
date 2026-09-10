import React, { useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { colors, weight } from '../../../theme';
import { Icon } from '../../../components/icons/Icon';
import { PrimaryButton } from '../../../components/buttons/PrimaryButton';
import { useOnboarding } from '../../../hooks/useOnboarding';
import { onboardingApi } from '../../../services/api/onboardingApi';
import { ApiError } from '../../../services/api/client';
import { useStore } from '../../../store/AppStore';

export const Step7Face: React.FC = () => {
  const ob = useOnboarding();
  const { dispatch } = useStore();
  const [busy, setBusy] = useState(false);
  const locked = useRef(false);

  const capture = async () => {
    if (locked.current) return;
    locked.current = true;
    setBusy(true);
    try {
      await onboardingApi.verifyFace({ source: 'onboarding' });
      ob.setFaceDone(true);
    } catch (e) {
      dispatch({
        type: 'ui/setToast',
        value: e instanceof ApiError ? e.message : 'Face verification failed',
      });
    } finally {
      locked.current = false;
      setBusy(false);
    }
  };

  return (
    <View style={styles.card}>
      <Text style={[styles.title, weight(800)]}>Face verification</Text>
      <Text style={styles.sub}>Position your face inside the circle. This confirms your identity for shifts.</Text>

      {ob.faceDone ? (
        <>
          <View style={styles.circleDone}>
            <Icon name="check" size={64} color={colors.primary} strokeWidth={2.4} />
          </View>
          <Text style={[styles.verified, weight(800)]}>Face verified</Text>
        </>
      ) : (
        <>
          <View style={styles.circleReady}>
            <Icon name="face" size={64} color={colors.primary} />
          </View>
          <PrimaryButton
            label={busy ? 'Verifying…' : 'Capture & verify'}
            onPress={() => {
              void capture();
            }}
            height={50}
            fontSize={14}
            disabled={busy}
          />
        </>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  card: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: 18, padding: 24, alignItems: 'center' },
  title: { fontSize: 15, marginBottom: 6 },
  sub: { fontSize: 12.5, color: colors.inkSecondary, lineHeight: 20, textAlign: 'center', marginBottom: 20 },
  circleDone: { width: 150, height: 150, borderRadius: 75, backgroundColor: colors.primarySoftBg, alignItems: 'center', justifyContent: 'center', marginBottom: 18 },
  circleReady: {
    width: 150,
    height: 150,
    borderRadius: 75,
    backgroundColor: colors.primarySoftBg,
    borderWidth: 2,
    borderColor: '#9AC7A6',
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 18,
  },
  verified: { fontSize: 14, color: colors.primary },
});
