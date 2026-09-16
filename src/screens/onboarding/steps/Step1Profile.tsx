import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, weight, shadows } from '../../../theme';
import { Icon } from '../../../components/icons/Icon';
import { TextField } from '../../../components/inputs/TextField';
import { SegmentedControl } from '../../../components/inputs/SegmentedControl';
import { useOnboarding } from '../../../hooks/useOnboarding';
import { GENDER_OPTIONS } from '../../../utils/gender';

export const Step1Profile: React.FC = () => {
  const ob = useOnboarding();
  const errs = ob.errorsFor('obProfile');
  return (
    <View style={styles.card}>
      <Pressable style={styles.photoBtn} onPress={ob.upload}>
        <View style={styles.photoCircle}>
          <Icon name="user" size={34} color={colors.primary} strokeWidth={2} />
        </View>
        <Text style={[styles.photoLabel, weight(700)]}>Upload profile photo</Text>
      </Pressable>

      <TextField
        label="Full name"
        value={ob.profile.name}
        onChangeText={t => ob.setField('obProfile', 'name', t)}
        placeholder="Enter your full name"
        error={errs.name}
        maxLength={100}
      />
      <TextField
        label="Date of birth"
        value={ob.profile.dob}
        onChangeText={t => ob.setField('obProfile', 'dob', t)}
        placeholder="DD / MM / YYYY"
        keyboardType="numbers-and-punctuation"
        error={errs.dob}
        maxLength={14}
      />
      <Text style={styles.label}>Gender</Text>
      <SegmentedControl
        variant="outline"
        options={GENDER_OPTIONS}
        value={ob.profile.gender}
        onChange={v => ob.setField('obProfile', 'gender', v)}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  card: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: 18, padding: 20, ...shadows.card },
  photoBtn: { alignItems: 'center', marginBottom: 20 },
  photoCircle: {
    width: 88,
    height: 88,
    borderRadius: 44,
    backgroundColor: colors.primarySoftBg,
    borderWidth: 2,
    borderColor: '#9AC7A6',
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  photoLabel: { fontSize: 12.5, color: colors.primary },
  label: { fontSize: 12, ...weight(700), color: colors.ink, marginBottom: 8 },
});
