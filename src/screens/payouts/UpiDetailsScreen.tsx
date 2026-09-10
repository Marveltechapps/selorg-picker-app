import React, { useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Screen } from '../../components/common/Screen';
import { AppHeader } from '../../components/common/AppHeader';
import { TextField } from '../../components/inputs/TextField';
import { PrimaryButton } from '../../components/buttons/PrimaryButton';
import { Icon } from '../../components/icons/Icon';
import { colors, weight } from '../../theme';
import { useUI } from '../../hooks/useUI';
import { profileApi } from '../../services/api/profileApi';
import { ApiError } from '../../services/api/client';
import { navigate } from '../../navigation/navigationRef';

type UpiStatus = 'none' | 'pending' | 'verified' | 'rejected';

export const UpiDetailsScreen: React.FC = () => {
  const { toast } = useUI();
  const [upi, setUpi] = useState('');
  const [confirm, setConfirm] = useState('');
  const [status, setStatus] = useState<UpiStatus>('none');
  const [saving, setSaving] = useState(false);
  const busy = useRef(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const p = await profileApi.getProfile();
        if (cancelled || !p) return;
        if (p.upiId) {
          setUpi(p.upiId);
          setConfirm(p.upiId);
        }
        const s = (p.upiPayoutVerificationStatus || 'none') as UpiStatus;
        setStatus(s);
      } catch {
        // Keep empty defaults
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const save = async () => {
    if (busy.current) return;
    if (!upi.trim() || upi !== confirm) {
      toast('UPI IDs must match');
      return;
    }
    busy.current = true;
    setSaving(true);
    try {
      const res = await profileApi.setUpi(upi.trim());
      const next = (res?.upiPayoutVerificationStatus || 'pending') as UpiStatus;
      setStatus(next);
      toast('UPI submitted for verification');
      navigate('Main', { screen: 'Payouts' });
    } catch (e) {
      toast(e instanceof ApiError ? e.message : 'Could not save UPI');
    } finally {
      busy.current = false;
      setSaving(false);
    }
  };

  const verified = status === 'verified';
  const pending = status === 'pending' || (Boolean(upi) && status !== 'verified' && status !== 'rejected');

  return (
    <Screen scroll edges={['top']}>
      <AppHeader title="UPI details" />
      <View style={styles.body}>
        <View style={[styles.banner, verified ? styles.bannerOk : styles.bannerPending]}>
          <Icon
            name={verified ? 'check' : 'clock'}
            size={18}
            color={verified ? colors.primary : colors.amber}
            strokeWidth={2}
          />
          <Text style={[styles.bannerText, verified ? styles.bannerTextOk : styles.bannerTextPending]}>
            {verified
              ? 'Verified · faster payouts enabled'
              : pending
                ? 'Pending verification · add a UPI ID to receive faster payouts'
                : status === 'rejected'
                  ? 'UPI rejected · submit a different UPI ID'
                  : 'Add a UPI ID to receive faster payouts'}
          </Text>
        </View>

        <TextField
          label="UPI ID"
          value={upi}
          onChangeText={setUpi}
          placeholder="yourname@upi"
          autoCapitalize="none"
        />
        <TextField
          label="Confirm UPI ID"
          value={confirm}
          onChangeText={setConfirm}
          placeholder="Re-enter UPI ID"
          autoCapitalize="none"
        />

        <PrimaryButton
          label={saving ? 'Saving…' : 'Verify & save UPI'}
          onPress={() => {
            void save();
          }}
          height={52}
          fontSize={15}
          style={styles.saveBtn}
          disabled={saving}
          loading={saving}
        />
      </View>
    </Screen>
  );
};

const styles = StyleSheet.create({
  body: { padding: 20, paddingBottom: 28 },
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    marginBottom: 18,
  },
  bannerOk: { backgroundColor: colors.primarySoftBg, borderColor: colors.primaryTintBorder },
  bannerPending: { backgroundColor: colors.amberBg, borderColor: colors.amberBorder },
  bannerText: { flex: 1, fontSize: 12.5, ...weight(600) },
  bannerTextOk: { color: colors.primaryDark },
  bannerTextPending: { color: colors.amberText },
  saveBtn: { marginTop: 6 },
});
