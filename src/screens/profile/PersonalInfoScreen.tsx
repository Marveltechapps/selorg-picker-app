import React, { useCallback, useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Screen } from '../../components/common/Screen';
import { AppHeader } from '../../components/common/AppHeader';
import { TextField } from '../../components/inputs/TextField';
import { SegmentedControl } from '../../components/inputs/SegmentedControl';
import { PrimaryButton } from '../../components/buttons/PrimaryButton';
import { OutlineButton } from '../../components/buttons/OutlineButton';
import { StatusBadge } from '../../components/badges/StatusBadge';
import { SavedSuccessBanner } from '../../components/common/SavedSuccessBanner';
import { ReadonlyField } from '../../components/common/ReadonlyField';
import { ErrorState } from '../../components/feedback/ErrorState';
import { Skeleton } from '../../components/feedback/Skeleton';
import { colors, weight } from '../../theme';
import { useProfileForms } from '../../hooks/useProfileForms';
import { digitsOnly } from '../../utils/validators';
import type { PersonalInfoForm } from '../../types';

type Mode = 'view' | 'edit';

export const PersonalInfoScreen: React.FC = () => {
  const form = useProfileForms();
  const errs = form.errorsFor('personal');
  const p = form.personal;
  const [mode, setMode] = useState<Mode>('view');
  const snapshotRef = useRef<PersonalInfoForm | null>(null);
  const modeInitialized = useRef(false);

  useEffect(() => {
    if (form.loading || modeInitialized.current) return;
    modeInitialized.current = true;
    setMode(form.hasPersonalData ? 'view' : 'edit');
  }, [form.loading, form.hasPersonalData]);

  const primaryDisplay = form.primaryPhone
    ? `+91 ${form.primaryPhone.slice(0, 5)} ${form.primaryPhone.slice(5)}`
    : '—';

  const startEdit = useCallback(() => {
    snapshotRef.current = { ...form.personal };
    setMode('edit');
  }, [form.personal]);

  const cancelEdit = useCallback(() => {
    if (snapshotRef.current) form.restorePersonal(snapshotRef.current);
    setMode('view');
  }, [form]);

  const save = useCallback(async () => {
    if (form.saving) return;
    const ok = await form.save('personal', { navigateOnSuccess: false });
    if (ok) setMode('view');
  }, [form]);

  if (form.loading) {
    return (
      <Screen scroll edges={['top', 'bottom']}>
        <AppHeader title="Personal information" />
        <View style={styles.body}>
          <Skeleton height={50} style={styles.skel} />
          <Skeleton height={50} style={styles.skel} />
          <Skeleton height={88} style={styles.skel} />
        </View>
      </Screen>
    );
  }

  if (form.loadError && !form.hasPersonalData) {
    return (
      <Screen scroll edges={['top', 'bottom']}>
        <AppHeader title="Personal information" />
        <ErrorState
          message={form.loadError}
          onRetry={() => {
            form.reload().catch(() => undefined);
          }}
        />
      </Screen>
    );
  }

  return (
    <Screen scroll keyboard={mode === 'edit'} edges={['top', 'bottom']}>
      <AppHeader title="Personal information" />
      <View style={styles.body}>
        {mode === 'view' ? (
          <SavedSuccessBanner message="Details saved · tap Edit to update" />
        ) : null}

        <Text style={styles.label}>Primary phone</Text>
        <View style={styles.readonly}>
          <Text style={[styles.readonlyText, weight(600)]}>{primaryDisplay}</Text>
          <StatusBadge label="Verified" tone="success" small />
        </View>

        {mode === 'view' ? (
          <>
            <ReadonlyField label="Alternate phone" value={p.altPhone} />
            <ReadonlyField label="Address" value={p.address} multiline />
            <View style={styles.row}>
              <View style={styles.flex1}>
                <ReadonlyField label="City" value={p.city} />
              </View>
              <View style={styles.flex1}>
                <ReadonlyField label="Pincode" value={p.pincode} />
              </View>
            </View>
            <View style={styles.divider} />
            <Text style={[styles.section, weight(800)]}>Emergency contact</Text>
            <ReadonlyField label="Contact name" value={p.emgName} />
            <ReadonlyField label="Contact phone" value={p.emgPhone} />
            <ReadonlyField label="Relationship" value={p.emgRel} />
            <PrimaryButton label="Edit details" onPress={startEdit} />
          </>
        ) : (
          <>
            <TextField
              label="Alternate phone (optional)"
              value={p.altPhone}
              onChangeText={t => form.setField('personal', 'altPhone', digitsOnly(t, 10))}
              keyboardType="number-pad"
              maxLength={10}
              placeholder="Add a backup number"
              error={errs.altPhone}
            />
            <TextField
              label="Address"
              value={p.address}
              onChangeText={t => form.setField('personal', 'address', t.slice(0, 250))}
              multiline
              maxLength={250}
              error={errs.address}
            />
            <View style={styles.row}>
              <View style={styles.flex1}>
                <TextField
                  label="City"
                  value={p.city}
                  onChangeText={t => form.setField('personal', 'city', t.slice(0, 100))}
                  maxLength={100}
                  error={errs.city}
                />
              </View>
              <View style={styles.flex1}>
                <TextField
                  label="Pincode"
                  value={p.pincode}
                  onChangeText={t => form.setField('personal', 'pincode', digitsOnly(t, 6))}
                  keyboardType="number-pad"
                  maxLength={6}
                  error={errs.pincode}
                />
              </View>
            </View>

            <View style={styles.divider} />
            <Text style={[styles.section, weight(800)]}>Emergency contact</Text>
            <TextField
              label="Contact name"
              value={p.emgName}
              onChangeText={t => form.setField('personal', 'emgName', t.slice(0, 100))}
              maxLength={100}
              error={errs.emgName}
            />
            <TextField
              label="Contact phone"
              value={p.emgPhone}
              onChangeText={t => form.setField('personal', 'emgPhone', digitsOnly(t, 10))}
              keyboardType="number-pad"
              maxLength={10}
              error={errs.emgPhone}
            />
            <Text style={styles.label}>Relationship</Text>
            <View style={styles.segment}>
              <SegmentedControl
                options={['Spouse', 'Parent', 'Sibling', 'Friend'] as const}
                value={p.emgRel}
                onChange={v => form.setField('personal', 'emgRel', v)}
              />
            </View>

            <PrimaryButton
              label={form.saving ? 'Saving…' : 'Save changes'}
              onPress={() => {
                save().catch(() => undefined);
              }}
              loading={form.saving}
              disabled={form.saving}
            />
            {form.hasPersonalData ? (
              <OutlineButton
                label="Cancel"
                onPress={cancelEdit}
                color={colors.inkMuted}
                style={styles.cancel}
              />
            ) : null}
          </>
        )}
      </View>
    </Screen>
  );
};

const styles = StyleSheet.create({
  body: { padding: 20, paddingBottom: 28 },
  flex1: { flex: 1 },
  row: { flexDirection: 'row', gap: 12 },
  label: { fontSize: 12, ...weight(600), color: colors.inkSecondary, marginBottom: 6 },
  readonly: {
    height: 50,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    backgroundColor: colors.neutralGreenBg2,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    marginBottom: 14,
  },
  readonlyText: { fontSize: 15 },
  divider: { height: 1, backgroundColor: colors.border, marginVertical: 20 },
  section: { fontSize: 14, marginBottom: 14 },
  segment: { marginBottom: 20 },
  cancel: { marginTop: 12 },
  skel: { marginBottom: 14, borderRadius: 12 },
});
