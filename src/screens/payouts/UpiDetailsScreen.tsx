import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Screen } from '../../components/common/Screen';
import { AppHeader } from '../../components/common/AppHeader';
import { TextField } from '../../components/inputs/TextField';
import { PrimaryButton } from '../../components/buttons/PrimaryButton';
import { Icon } from '../../components/icons/Icon';
import { colors, weight } from '../../theme';
import { useUI } from '../../hooks/useUI';

export const UpiDetailsScreen: React.FC = () => {
  const { toast } = useUI();
  const [upi, setUpi] = useState('');
  const [confirm, setConfirm] = useState('');

  const save = () => {
    if (!upi.trim() || upi !== confirm) {
      toast('UPI IDs must match');
      return;
    }
    toast('UPI submitted for verification');
  };

  return (
    <Screen scroll edges={['top']}>
      <AppHeader title="UPI details" />
      <View style={styles.body}>
        <View style={styles.banner}>
          <Icon name="clock" size={18} color={colors.amber} strokeWidth={2} />
          <Text style={styles.bannerText}>Pending verification · add a UPI ID to receive faster payouts</Text>
        </View>

        <TextField label="UPI ID" value={upi} onChangeText={setUpi} placeholder="yourname@upi" autoCapitalize="none" />
        <TextField label="Confirm UPI ID" value={confirm} onChangeText={setConfirm} placeholder="Re-enter UPI ID" autoCapitalize="none" />

        <PrimaryButton label="Verify & save UPI" onPress={save} height={52} fontSize={15} style={styles.saveBtn} />
      </View>
    </Screen>
  );
};

const styles = StyleSheet.create({
  body: { padding: 20, paddingBottom: 28 },
  banner: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: colors.amberBg, borderWidth: 1, borderColor: colors.amberBorder, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 12, marginBottom: 18 },
  bannerText: { flex: 1, fontSize: 12.5, color: colors.amberText, ...weight(600) },
  saveBtn: { marginTop: 6 },
});
