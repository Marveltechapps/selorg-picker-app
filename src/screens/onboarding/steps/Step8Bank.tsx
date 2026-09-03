import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { colors, weight } from '../../../theme';
import { TextField } from '../../../components/inputs/TextField';
import { useOnboarding } from '../../../hooks/useOnboarding';

export const Step8Bank: React.FC = () => {
  const ob = useOnboarding();
  const errs = ob.errorsFor('obBank');
  return (
    <View style={styles.card}>
      <Text style={[styles.title, weight(800)]}>Bank account</Text>
      <Text style={styles.sub}>Your monthly payouts are sent here.</Text>
      <TextField label="Account holder name" value={ob.bank.holder} onChangeText={t => ob.setField('obBank', 'holder', t)} placeholder="As per bank records" error={errs.holder} />
      <TextField label="Bank name" value={ob.bank.bank} onChangeText={t => ob.setField('obBank', 'bank', t)} placeholder="e.g. HDFC Bank" error={errs.bank} />
      <TextField label="Account number" value={ob.bank.acc} onChangeText={t => ob.setField('obBank', 'acc', t)} keyboardType="number-pad" placeholder="Account number" error={errs.acc} />
      <TextField label="IFSC code" value={ob.bank.ifsc} onChangeText={t => ob.setField('obBank', 'ifsc', t)} autoCapitalize="characters" placeholder="e.g. HDFC0001234" error={errs.ifsc} />
    </View>
  );
};

const styles = StyleSheet.create({
  card: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: 18, padding: 20 },
  title: { fontSize: 15, marginBottom: 2 },
  sub: { fontSize: 12.5, color: colors.inkSecondary, marginBottom: 18 },
});
