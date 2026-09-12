import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { colors, weight, shadows } from '../../../theme';
import { TextField } from '../../../components/inputs/TextField';
import { useOnboarding } from '../../../hooks/useOnboarding';
import { digitsOnly } from '../../../utils/validators';

export const Step6Kyc: React.FC = () => {
  const ob = useOnboarding();
  const errs = ob.errorsFor('obKyc');
  return (
    <View style={styles.card}>
      <Text style={[styles.title, weight(800)]}>Identity &amp; KYC</Text>
      <Text style={styles.sub}>
        Aadhaar and PAN numbers are verified with your application. Document photos can be uploaded later
        from Profile → Documents.
      </Text>

      <TextField
        label="Aadhaar number"
        value={ob.kyc.aadhaar}
        onChangeText={t => ob.setField('obKyc', 'aadhaar', digitsOnly(t, 12))}
        keyboardType="number-pad"
        maxLength={12}
        placeholder="12-digit number"
        error={errs.aadhaar}
      />

      <TextField
        label="PAN number"
        value={ob.kyc.pan}
        onChangeText={t => ob.setField('obKyc', 'pan', t.replace(/[^a-zA-Z0-9]/g, '').toUpperCase().slice(0, 10))}
        maxLength={10}
        autoCapitalize="characters"
        autoCorrect={false}
        placeholder="ABCDE1234F"
        error={errs.pan}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  card: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: 18, padding: 20, ...shadows.card },
  title: { fontSize: 15, marginBottom: 2 },
  sub: { fontSize: 12.5, color: colors.inkSecondary, marginBottom: 18, lineHeight: 19 },
});
