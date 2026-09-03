import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Screen } from '../../components/common/Screen';
import { AppHeader } from '../../components/common/AppHeader';
import { TextField } from '../../components/inputs/TextField';
import { PrimaryButton } from '../../components/buttons/PrimaryButton';
import { Icon } from '../../components/icons/Icon';
import { colors, weight } from '../../theme';
import { useProfileForms } from '../../hooks/useProfileForms';

export const BankDetailsScreen: React.FC = () => {
  const form = useProfileForms();
  const errs = form.errorsFor('bank');
  const b = form.bank;

  return (
    <Screen scroll edges={['top']}>
      <AppHeader title="Bank account" />
      <View style={styles.body}>
        <View style={styles.banner}>
          <Icon name="check" size={18} color={colors.primary} strokeWidth={2} />
          <Text style={styles.bannerText}>Verified · payouts go to this account</Text>
        </View>

        <TextField label="Account holder name" value={b.holder} onChangeText={t => form.setField('bank', 'holder', t)} error={errs.holder} />
        <TextField label="Bank name" value={b.bank} onChangeText={t => form.setField('bank', 'bank', t)} error={errs.bank} />
        <TextField label="Account number" value={b.acc} onChangeText={t => form.setField('bank', 'acc', t)} keyboardType="number-pad" error={errs.acc} />
        <TextField label="IFSC code" value={b.ifsc} onChangeText={t => form.setField('bank', 'ifsc', t)} autoCapitalize="characters" error={errs.ifsc} />

        <PrimaryButton label="Save bank details" onPress={() => form.save('bank', 'payouts')} style={styles.saveBtn} />
      </View>
    </Screen>
  );
};

const styles = StyleSheet.create({
  body: { padding: 20, paddingBottom: 28 },
  banner: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: colors.primarySoftBg, borderWidth: 1, borderColor: colors.primaryTintBorder, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 12, marginBottom: 18 },
  bannerText: { fontSize: 12.5, color: colors.primaryDark, ...weight(600) },
  saveBtn: { marginTop: 4 },
});
