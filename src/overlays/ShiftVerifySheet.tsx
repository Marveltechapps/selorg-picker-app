import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { BottomSheet } from '../components/bottomSheets/BottomSheet';
import { Icon } from '../components/icons/Icon';
import { PrimaryButton } from '../components/buttons/PrimaryButton';
import { colors, weight } from '../theme';
import { useShift } from '../hooks/useShift';
import { config } from '../constants/config';
import { formatAccuracy, formatDistance } from '../utils/locationFix';

/** Shown once the backend readiness check confirms the picker is on site; "Start work" starts the shift. */
export const ShiftVerifySheet: React.FC = () => {
  const shift = useShift();
  const { presence } = shift;
  const hubUnconfigured = presence.kind === 'hub_unconfigured';

  return (
    <BottomSheet visible={shift.step === 'location'} onClose={shift.closeSheet} dismissable={!shift.busy}>
      <View style={styles.center}>
        <View style={styles.iconBox}>
          <Icon name="pin" size={38} color={colors.primary} strokeWidth={2} />
        </View>
        <Text style={[styles.h1, weight(800)]}>{hubUnconfigured ? 'Location received' : 'Location verified'}</Text>
        <Text style={styles.copy}>
          {hubUnconfigured
            ? 'This hub has no map pin, so the on-site check was skipped. You can start your shift.'
            : (
              <>
                You're within{' '}
                <Text style={weight(700)}>{formatDistance(presence.radiusM ?? config.geofenceMeters)}</Text> of{' '}
                {presence.hub || 'your hub'}.
              </>
            )}
        </Text>
        <View style={styles.locPill}>
          <View style={styles.locDot} />
          <Text style={[styles.locText, weight(700)]}>
            {hubUnconfigured ? 'GPS' : "You're on site"} · {formatAccuracy(presence.fix?.accuracyM)} accuracy
          </Text>
        </View>
        <PrimaryButton
          label="Start work"
          onPress={shift.startWork}
          loading={shift.busy}
          disabled={shift.busy}
          height={52}
          fontSize={15}
          testID="start-work"
        />
        <Pressable style={styles.cancel} onPress={shift.closeSheet} disabled={shift.busy}>
          <Text style={styles.cancelText}>Cancel</Text>
        </Pressable>
      </View>
    </BottomSheet>
  );
};

const styles = StyleSheet.create({
  center: { alignItems: 'center' },
  iconBox: {
    width: 80,
    height: 80,
    borderRadius: 22,
    backgroundColor: colors.primarySoftBg,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  h1: { fontSize: 20, marginBottom: 8 },
  copy: {
    fontSize: 13.5,
    color: colors.inkSecondary,
    lineHeight: 22,
    textAlign: 'center',
    marginBottom: 18,
  },
  locPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.primarySoftBg,
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 11,
    marginBottom: 22,
  },
  locDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.primary },
  locText: { color: colors.primary, fontSize: 13 },
  cancel: { paddingVertical: 12, marginTop: 6 },
  cancelText: { color: colors.inkMuted, fontSize: 13.5, textAlign: 'center', ...weight(600) },
});
