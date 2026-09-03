import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Screen } from '../../components/common/Screen';
import { PrimaryButton } from '../../components/buttons/PrimaryButton';
import { OutlineButton } from '../../components/buttons/OutlineButton';
import { Icon } from '../../components/icons/Icon';
import { colors, weight } from '../../theme';
import { useOnboarding } from '../../hooks/useOnboarding';
import { navigate } from '../../navigation/navigationRef';
import { reviewItems } from '../../mock/onboarding';
import type { StatusGate } from '../../types';

const GATES: { key: StatusGate; label: string }[] = [
  { key: 'review', label: 'Under review' },
  { key: 'approved', label: 'Approved' },
  { key: 'rejected', label: 'Rejected' },
  { key: 'blocked', label: 'Blocked' },
  { key: 'suspended', label: 'Suspended' },
];

const CONTACT = (gate: StatusGate) => {
  switch (gate) {
    case 'rejected':
      return { title: 'Application not approved', body: 'Your KYC could not be verified. Please re-check your Aadhaar & PAN details and re-apply, or contact support.', bg: colors.dangerBg, tone: colors.danger };
    case 'blocked':
      return { title: 'Account blocked', body: 'Your account has been blocked. Please contact your hub manager or support for assistance.', bg: colors.dangerBg, tone: colors.danger };
    case 'suspended':
      return { title: 'Account suspended', body: 'Your account is temporarily suspended. Shifts are paused until this is resolved. Contact support for details.', bg: colors.amberBg, tone: colors.amber };
    default:
      return null;
  }
};

export const StatusGateScreen: React.FC = () => {
  const ob = useOnboarding();
  const contact = CONTACT(ob.gate);

  return (
    <Screen scroll padded>
      <View style={styles.chips}>
        {GATES.map(g => {
          const active = ob.gate === g.key;
          return (
            <Pressable
              key={g.key}
              onPress={() => ob.setGate(g.key)}
              style={[styles.chip, { backgroundColor: active ? colors.primary : colors.surface, borderColor: active ? colors.primary : colors.inputBorder }]}>
              <Text style={[styles.chipLabel, weight(700), { color: active ? colors.white : colors.inkSecondary }]}>{g.label}</Text>
            </Pressable>
          );
        })}
      </View>

      {ob.gate === 'review' && (
        <View>
          <View style={styles.center}>
            <View style={[styles.iconCircle, { backgroundColor: colors.amberBg }]}>
              <Icon name="clock" size={42} color={colors.amber} strokeWidth={2} />
            </View>
            <Text style={[styles.h1, weight(800)]}>Application under review</Text>
            <Text style={styles.copy}>
              Your documents, KYC and face verification are being checked. This usually takes <Text style={weight(700)}>2–4 hours</Text>.
            </Text>
          </View>
          <View style={styles.reviewCard}>
            {reviewItems.map(r => (
              <View key={r.label} style={styles.reviewRow}>
                <View style={[styles.reviewMark, { backgroundColor: r.done ? colors.primary : colors.amber }]}>
                  <Text style={[styles.reviewMarkText, weight(800)]}>{r.done ? '✓' : '…'}</Text>
                </View>
                <Text style={[styles.reviewLabel, weight(600)]}>{r.label}</Text>
                <Text style={[styles.reviewStatus, weight(700), { color: r.done ? colors.primary : colors.amber }]}>{r.status}</Text>
              </View>
            ))}
          </View>
          <Text style={styles.hint}>Next after approval: bank details → collect device</Text>
        </View>
      )}

      {ob.gate === 'approved' && (
        <View style={styles.center}>
          <View style={[styles.iconCircle, { backgroundColor: colors.primarySoftBg }]}>
            <Icon name="check" size={52} color={colors.primary} strokeWidth={2.4} />
          </View>
          <Text style={[styles.h1, weight(800)]}>You're approved!</Text>
          <Text style={styles.copy}>Two quick steps left: add your bank details and collect your device from the hub.</Text>
          <PrimaryButton label="Continue setup" onPress={ob.approvedContinue} />
        </View>
      )}

      {contact && (
        <View style={styles.center}>
          <View style={[styles.iconCircle, { backgroundColor: contact.bg }]}>
            <Icon name="alert" size={44} color={contact.tone} strokeWidth={2} />
          </View>
          <Text style={[styles.h1, weight(800)]}>{contact.title}</Text>
          <Text style={styles.copy}>{contact.body}</Text>
          <OutlineButton label="Contact support" onPress={() => navigate('Main', { screen: 'SupportSettings' })} />
        </View>
      )}

      <Pressable style={styles.previewBtn} onPress={() => navigate('Main', { screen: 'Tabs', params: { screen: 'Home' } })}>
        <Text style={styles.previewLabel}>Preview dashboard (demo)</Text>
      </Pressable>
    </Screen>
  );
};

const styles = StyleSheet.create({
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, justifyContent: 'center', marginBottom: 20 },
  chip: { borderWidth: 1, borderRadius: 8, paddingHorizontal: 11, paddingVertical: 6 },
  chipLabel: { fontSize: 11 },
  center: { alignItems: 'center' },
  iconCircle: { width: 100, height: 100, borderRadius: 50, alignItems: 'center', justifyContent: 'center', marginBottom: 20 },
  h1: { fontSize: 21, marginBottom: 8, textAlign: 'center' },
  copy: { fontSize: 13.5, color: colors.inkSecondary, lineHeight: 22, textAlign: 'center', marginBottom: 22 },
  reviewCard: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: 16, padding: 16 },
  reviewRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 9 },
  reviewMark: { width: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  reviewMarkText: { color: colors.white, fontSize: 12 },
  reviewLabel: { flex: 1, fontSize: 13.5, color: colors.ink },
  reviewStatus: { fontSize: 12 },
  hint: { textAlign: 'center', fontSize: 11.5, color: colors.inkMuted2, marginTop: 16 },
  previewBtn: { alignItems: 'center', paddingVertical: 14, marginTop: 16 },
  previewLabel: { color: colors.inkMuted, fontSize: 13, ...weight(600) },
});
