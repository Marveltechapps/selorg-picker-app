import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Screen } from '../../components/common/Screen';
import { AppHeader } from '../../components/common/AppHeader';
import { Avatar } from '../../components/common/Avatar';
import { Icon } from '../../components/icons/Icon';
import { TextField } from '../../components/inputs/TextField';
import { SegmentedControl } from '../../components/inputs/SegmentedControl';
import { PrimaryButton } from '../../components/buttons/PrimaryButton';
import { colors, weight } from '../../theme';
import { useProfileForms } from '../../hooks/useProfileForms';
import { useUI } from '../../hooks/useUI';

export const EditProfileScreen: React.FC = () => {
  const form = useProfileForms();
  const { toast } = useUI();
  const errs = form.errorsFor('edit');

  return (
    <Screen scroll edges={['top']}>
      <AppHeader title="Edit profile" />
      <View style={styles.body}>
        <View style={styles.avatarWrap}>
          <View>
            <Avatar initials="RV" size={96} radius={48} bg={colors.inkGreen} fontSize={34} />
            <View style={styles.camBadge}>
              <Icon name="camera" size={15} color={colors.white} strokeWidth={1.8} />
            </View>
          </View>
          <Pressable onPress={() => toast('Photo picker (demo)')}>
            <Text style={[styles.changePhoto, weight(700)]}>Change photo</Text>
          </Pressable>
        </View>

        <TextField label="Full name" value={form.edit.name} onChangeText={t => form.setField('edit', 'name', t)} error={errs.name} />
        <TextField label="Date of birth" value={form.edit.dob} onChangeText={t => form.setField('edit', 'dob', t)} />
        <TextField label="Email" value={form.edit.email} onChangeText={t => form.setField('edit', 'email', t)} keyboardType="email-address" autoCapitalize="none" error={errs.email} />
        <Text style={styles.label}>Gender</Text>
        <View style={styles.segment}>
          <SegmentedControl options={['Male', 'Female', 'Other'] as const} value={form.edit.gender} onChange={v => form.setField('edit', 'gender', v)} />
        </View>
        <PrimaryButton label="Save changes" onPress={() => form.save('edit', 'profile')} />
      </View>
    </Screen>
  );
};

const styles = StyleSheet.create({
  body: { padding: 20, paddingTop: 22, paddingBottom: 28 },
  avatarWrap: { alignItems: 'center', marginBottom: 22 },
  camBadge: { position: 'absolute', bottom: 0, right: 0, width: 30, height: 30, borderRadius: 15, backgroundColor: colors.primary, borderWidth: 3, borderColor: colors.screenBg, alignItems: 'center', justifyContent: 'center' },
  changePhoto: { color: colors.primary, fontSize: 13, marginTop: 10 },
  label: { fontSize: 12, ...weight(600), color: colors.inkSecondary, marginBottom: 6 },
  segment: { marginBottom: 20 },
});
