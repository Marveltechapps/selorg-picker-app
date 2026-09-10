import React, { useCallback, useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Screen } from '../../components/common/Screen';
import { AppHeader } from '../../components/common/AppHeader';
import { TextField } from '../../components/inputs/TextField';
import { PrimaryButton } from '../../components/buttons/PrimaryButton';
import { Icon } from '../../components/icons/Icon';
import { colors, weight } from '../../theme';
import { useProfileForms } from '../../hooks/useProfileForms';
import { bankApi } from '../../services/api/bankApi';
import { profileApi } from '../../services/api/profileApi';
import { ApiError } from '../../services/api/client';
import { useUI } from '../../hooks/useUI';
import { navigate } from '../../navigation/navigationRef';
import { computeFieldError } from '../../utils/validators';

const BANK_SPECS: [string, { req: boolean }][] = [
  ['holder', { req: true }],
  ['bank', { req: true }],
  ['acc', { req: true }],
  ['ifsc', { req: true }],
];

export const BankDetailsScreen: React.FC = () => {
  const form = useProfileForms();
  const { toast } = useUI();
  const errs = form.errorsFor('bank');
  const b = form.bank;
  const [accountId, setAccountId] = useState<string | null>(null);
  const [verified, setVerified] = useState(false);
  const [maskedAcc, setMaskedAcc] = useState<string | null>(null);
  const [checking, setChecking] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const accounts = await bankApi.listAccounts();
        if (cancelled || !accounts.length) return;
        const primary = accounts.find(a => a.isPrimary) || accounts[0];
        setAccountId(primary.id);
        setVerified(primary.isVerified);
        setMaskedAcc(primary.accountNumberMasked || null);
        form.setField('bank', 'holder', primary.accountHolderName || '');
        form.setField('bank', 'bank', primary.bankName || '');
        form.setField('bank', 'ifsc', primary.ifscCode || '');
      } catch {
        // Empty form is fine for first-time add
      }
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const runFormatCheck = useCallback(async () => {
    const acc = b.acc.trim();
    const ifsc = b.ifsc.trim();
    if (!acc || !ifsc) {
      toast('Enter account number and IFSC to check');
      return;
    }
    setChecking(true);
    try {
      const result = await bankApi.verify({ accountNumber: acc, ifsc });
      toast(
        result.valid
          ? result.holderName
            ? `Format check passed · ${result.holderName}`
            : 'Bank details format check passed'
          : 'Bank details failed format check',
      );
    } catch (e) {
      toast(e instanceof ApiError ? e.message : 'Could not verify bank details');
    } finally {
      setChecking(false);
    }
  }, [b.acc, b.ifsc, toast]);

  const save = useCallback(async () => {
    if (saving) return;
    const data = { holder: b.holder, bank: b.bank, acc: b.acc, ifsc: b.ifsc };
    const requireAcc = !accountId || Boolean(data.acc.trim());
    const specs = requireAcc ? BANK_SPECS : BANK_SPECS.filter(([k]) => k !== 'acc');
    const invalid = specs.some(([k, opts]) => computeFieldError(data[k as keyof typeof data], opts));
    if (invalid || (requireAcc && !data.acc.trim())) {
      await form.save('bank', 'payouts');
      return;
    }

    setSaving(true);
    try {
      if (data.acc.trim()) {
        const check = await bankApi.verify({ accountNumber: data.acc.trim(), ifsc: data.ifsc.trim() });
        if (!check.valid) {
          toast('Fix account number / IFSC before saving');
          return;
        }
      }

      if (accountId) {
        await bankApi.updateAccount(accountId, {
          holder: data.holder,
          bank: data.bank,
          ifsc: data.ifsc,
          ...(data.acc.trim() ? { acc: data.acc } : {}),
        });
      } else {
        await profileApi.save('bank', data);
      }

      toast('Bank details saved');
      navigate('Main', { screen: 'Payouts' });
    } catch (e) {
      toast(e instanceof ApiError ? e.message : 'Could not save bank details');
    } finally {
      setSaving(false);
    }
  }, [accountId, b.acc, b.bank, b.holder, b.ifsc, form, saving, toast]);

  return (
    <Screen scroll edges={['top']}>
      <AppHeader title="Bank account" />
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
              ? 'Verified · payouts go to this account'
              : accountId
                ? 'Pending verification · payouts after admin review'
                : 'Add your bank account for withdrawals'}
          </Text>
        </View>

        <TextField
          label="Account holder name"
          value={b.holder}
          onChangeText={t => form.setField('bank', 'holder', t)}
          error={errs.holder}
        />
        <TextField
          label="Bank name"
          value={b.bank}
          onChangeText={t => form.setField('bank', 'bank', t)}
          error={errs.bank}
        />
        <TextField
          label="Account number"
          value={b.acc}
          onChangeText={t => form.setField('bank', 'acc', t)}
          keyboardType="number-pad"
          error={errs.acc}
          placeholder={maskedAcc ? `Current · ${maskedAcc}` : undefined}
        />
        <TextField
          label="IFSC code"
          value={b.ifsc}
          onChangeText={t => form.setField('bank', 'ifsc', t)}
          autoCapitalize="characters"
          error={errs.ifsc}
        />

        <PrimaryButton
          label={checking ? 'Checking…' : 'Check account'}
          onPress={() => {
            void runFormatCheck();
          }}
          height={48}
          fontSize={14}
          loading={checking}
          disabled={checking || saving}
          style={styles.checkBtn}
        />
        <PrimaryButton
          label={saving ? 'Saving…' : 'Save bank details'}
          onPress={() => {
            void save();
          }}
          style={styles.saveBtn}
          loading={saving}
          disabled={saving || checking}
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
  checkBtn: { marginTop: 4, marginBottom: 10, backgroundColor: colors.inkGreen },
  saveBtn: { marginTop: 4 },
});
