import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { colors, weight } from '../../../theme';
import { TextField } from '../../../components/inputs/TextField';
import { OutlineButton } from '../../../components/buttons/OutlineButton';
import { useOnboarding } from '../../../hooks/useOnboarding';

export const Step6Kyc: React.FC = () => {
  const ob = useOnboarding();
  const errs = ob.errorsFor('obKyc');
  return (
    <View style={styles.card}>
      <Text style={[styles.title, weight(800)]}>Identity &amp; KYC</Text>
      <Text style={styles.sub}>Aadhaar and PAN are used for verification only.</Text>

      <TextField
        label="Aadhaar number"
        value={ob.kyc.aadhaar}
        onChangeText={t => ob.setField('obKyc', 'aadhaar', t)}
        keyboardType="number-pad"
        maxLength={12}
        placeholder="12-digit number"
        error={errs.aadhaar}
      />
      <OutlineButton label="Upload Aadhaar card" icon="upload" onPress={ob.upload} dashed height={48} style={styles.upload} />

      <TextField
        label="PAN number"
        value={ob.kyc.pan}
        onChangeText={t => ob.setField('obKyc', 'pan', t)}
        maxLength={10}
        autoCapitalize="characters"
        placeholder="ABCDE1234F"
        error={errs.pan}
      />
      <OutlineButton label="Upload PAN card" icon="upload" onPress={ob.upload} dashed height={48} />
    </View>
  );
};

const styles = StyleSheet.create({
  card: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: 18, padding: 20 },
  title: { fontSize: 15, marginBottom: 2 },
  sub: { fontSize: 12.5, color: colors.inkSecondary, marginBottom: 18 },
  upload: { marginBottom: 18 },
});
