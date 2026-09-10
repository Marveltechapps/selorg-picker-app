import React from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';
import { BottomSheet } from '../components/bottomSheets/BottomSheet';
import { RadioCard } from '../components/inputs/RadioCard';
import { PrimaryButton } from '../components/buttons/PrimaryButton';
import { colors, weight } from '../theme';
import { useUI } from '../hooks/useUI';
import { profileApi } from '../services/api/profileApi';
import { deviceIssueReasons } from '../mock/device';

export const DeviceIssueSheet: React.FC = () => {
  const ui = useUI();

  const submit = async () => {
    if (!ui.deviceReason) {
      ui.toast('Select an issue first');
      return;
    }
    try {
      await profileApi.reportDeviceIssue({ reason: ui.deviceReason });
      ui.closeDeviceSheet();
      ui.toast('Issue reported · support will call you');
    } catch (e) {
      ui.toast(e instanceof Error ? e.message : 'Failed to report issue');
    }
  };

  return (
    <BottomSheet visible={ui.deviceSheet} onClose={ui.closeDeviceSheet}>
      <Text style={[styles.title, weight(800)]}>Report a device issue</Text>
      <Text style={styles.sub}>Pick what's wrong with HHD-2231</Text>
      {deviceIssueReasons.map(r => (
        <RadioCard key={r} title={r} selected={ui.deviceReason === r} onPress={() => ui.setDeviceReason(r)} compact />
      ))}
      <PrimaryButton label="Submit report" onPress={submit} height={54} fontSize={15} style={styles.submit} />
      <Pressable style={styles.cancel} onPress={ui.closeDeviceSheet}>
        <Text style={styles.cancelText}>Cancel</Text>
      </Pressable>
    </BottomSheet>
  );
};

const styles = StyleSheet.create({
  title: { fontSize: 19, marginBottom: 4 },
  sub: { fontSize: 13, color: colors.inkSecondary, marginBottom: 20 },
  submit: { marginTop: 8 },
  cancel: { paddingVertical: 12, marginTop: 4, alignItems: 'center' },
  cancelText: { color: colors.inkMuted, fontSize: 13.5, ...weight(600) },
});
