import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Screen } from '../../components/common/Screen';
import { AppHeader } from '../../components/common/AppHeader';
import { TextField } from '../../components/inputs/TextField';
import { SegmentedControl } from '../../components/inputs/SegmentedControl';
import { PrimaryButton } from '../../components/buttons/PrimaryButton';
import { StatusBadge } from '../../components/badges/StatusBadge';
import { colors, weight } from '../../theme';
import { useProfileForms } from '../../hooks/useProfileForms';

export const PersonalInfoScreen: React.FC = () => {
  const form = useProfileForms();
  const errs = form.errorsFor('personal');
  const p = form.personal;

  return (
    <Screen scroll edges={['top']}>
      <AppHeader title="Personal information" />
      <View style={styles.body}>
        <Text style={styles.label}>Primary phone</Text>
        <View style={styles.readonly}>
          <Text style={[styles.readonlyText, weight(600)]}>+91 98765 43210</Text>
          <StatusBadge label="Verified" tone="success" small />
        </View>

        <TextField label="Alternate phone (optional)" value={p.altPhone} onChangeText={t => form.setField('personal', 'altPhone', t)} keyboardType="number-pad" maxLength={10} placeholder="Add a backup number" error={errs.altPhone} />
        <TextField label="Address" value={p.address} onChangeText={t => form.setField('personal', 'address', t)} multiline error={errs.address} />
        <View style={styles.row}>
          <View style={styles.flex1}>
            <TextField label="City" value={p.city} onChangeText={t => form.setField('personal', 'city', t)} error={errs.city} />
          </View>
          <View style={styles.flex1}>
            <TextField label="Pincode" value={p.pincode} onChangeText={t => form.setField('personal', 'pincode', t)} keyboardType="number-pad" maxLength={6} error={errs.pincode} />
          </View>
        </View>

        <View style={styles.divider} />
        <Text style={[styles.section, weight(800)]}>Emergency contact</Text>
        <TextField label="Contact name" value={p.emgName} onChangeText={t => form.setField('personal', 'emgName', t)} error={errs.emgName} />
        <TextField label="Contact phone" value={p.emgPhone} onChangeText={t => form.setField('personal', 'emgPhone', t)} keyboardType="number-pad" maxLength={10} error={errs.emgPhone} />
        <Text style={styles.label}>Relationship</Text>
        <View style={styles.segment}>
          <SegmentedControl options={['Spouse', 'Parent', 'Sibling', 'Friend'] as const} value={p.emgRel} onChange={v => form.setField('personal', 'emgRel', v)} />
        </View>

        <PrimaryButton label="Save changes" onPress={() => form.save('personal', 'profile')} />
      </View>
    </Screen>
  );
};

const styles = StyleSheet.create({
  body: { padding: 20, paddingBottom: 28 },
  flex1: { flex: 1 },
  row: { flexDirection: 'row', gap: 12 },
  label: { fontSize: 12, ...weight(600), color: colors.inkSecondary, marginBottom: 6 },
  readonly: { height: 50, borderWidth: 1, borderColor: colors.border, borderRadius: 12, backgroundColor: colors.neutralGreenBg2, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 14, marginBottom: 14 },
  readonlyText: { fontSize: 15 },
  divider: { height: 1, backgroundColor: colors.border, marginVertical: 20 },
  section: { fontSize: 14, marginBottom: 14 },
  segment: { marginBottom: 20 },
});
