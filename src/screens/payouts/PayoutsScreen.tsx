import React, { useCallback, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { Screen } from '../../components/common/Screen';
import { AppHeader } from '../../components/common/AppHeader';
import { EmptyState } from '../../components/feedback/EmptyState';
import { ErrorState } from '../../components/feedback/ErrorState';
import { Skeleton } from '../../components/feedback/Skeleton';
import { StatusBadge } from '../../components/badges/StatusBadge';
import { Icon } from '../../components/icons/Icon';
import { colors, weight, mono } from '../../theme';
import { useWallet } from '../../hooks/useWallet';
import { useApiResource } from '../../hooks/useApiResource';
import { walletApi } from '../../services/api/walletApi';
import { useStore } from '../../store/AppStore';

const POLL_MS = 30_000;

function txnStatusLabel(status?: string): { label: string; color: string } {
  const s = (status || '').toLowerCase();
  if (s === 'completed' || s === 'paid' || s === 'success') {
    return { label: 'Paid', color: colors.primary };
  }
  if (s === 'pending' || s === 'processing' || s === 'approved') {
    return { label: 'Pending', color: colors.amber };
  }
  if (s === 'failed' || s === 'rejected') {
    return { label: 'Failed', color: colors.danger };
  }
  return { label: 'Paid', color: colors.primary };
}

export const PayoutsScreen: React.FC = () => {
  const navigation = useNavigation<{ navigate: (name: string) => void }>();
  const { state } = useStore();
  const wallet = useWallet({ pollBalance: true });
  const {
    data: txnsData,
    loading: txnsLoading,
    refetch: refetchTxns,
  } = useApiResource(() => walletApi.getTransactions(), [state.wallet.txNonce], { pollMs: POLL_MS });
  const [refreshing, setRefreshing] = useState(false);

  const balance = wallet.walletSummary;
  const payouts = txnsData ?? [];
  const loading = (wallet.loading && !balance) || (txnsLoading && !txnsData);
  const showError = !balance && !wallet.loading;

  const refetchBalance = wallet.refetchBalance;
  const refetch = useCallback(() => {
    refetchBalance();
    refetchTxns();
  }, [refetchBalance, refetchTxns]);

  useFocusEffect(
    useCallback(() => {
      refetch();
    }, [refetch]),
  );

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    refetch();
    setTimeout(() => setRefreshing(false), 600);
  }, [refetch]);

  return (
    <Screen scroll edges={['top']} onRefresh={onRefresh} refreshing={refreshing}>
      <AppHeader title="Payouts" />
      <View style={styles.body}>
        {loading && (
          <>
            <Skeleton height={180} style={styles.mb16} />
            <Skeleton height={120} style={styles.mb16} />
            <Skeleton height={80} />
          </>
        )}

        {showError && <ErrorState title="Couldn't load payouts" onRetry={refetch} />}

        {balance && (
          <>
            <View style={styles.payoutCard}>
              <Text style={styles.dim}>Current Month · {balance.month || '—'}</Text>
              <Text style={[styles.dim, styles.mt14]}>Net Payout</Text>
              <Text style={[styles.net, mono(38)]}>{balance.netPayout}</Text>
              <Text style={styles.dim}>Pay date: {balance.payDate || '—'}</Text>
              <View style={styles.hr} />
              <View style={styles.withdrawRow}>
                <View>
                  <Text style={styles.dimSmall}>Available to withdraw</Text>
                  <Text style={[styles.avail, mono(19)]}>{balance.available}</Text>
                </View>
                <Pressable
                  style={[styles.withdrawBtn, !wallet.canWithdraw && styles.withdrawBtnDisabled]}
                  onPress={wallet.openWithdraw}
                >
                  <Text style={[styles.withdrawLabel, weight(800)]}>Withdraw</Text>
                </Pressable>
              </View>
            </View>

            <View style={styles.verifyCard}>
              <Text style={[styles.verifyTitle, weight(800)]}>Bank &amp; UPI verification</Text>
              <Pressable
                style={[styles.verifyRow, styles.verifyDivider]}
                onPress={() => navigation.navigate('BankDetails')}
              >
                <Text style={styles.verifyLabel}>Bank account</Text>
                <View style={styles.verifyRight}>
                  <StatusBadge
                    label={balance.bankVerified ? 'Verified' : balance.bankLabel ? 'Pending' : 'Not added'}
                    tone={balance.bankVerified ? 'success' : 'warning'}
                    small
                  />
                  <Icon name="chevronRight" size={18} color={colors.inkMuted2} strokeWidth={2} />
                </View>
              </Pressable>
              <Pressable style={styles.verifyRow} onPress={() => navigation.navigate('UpiDetails')}>
                <Text style={styles.verifyLabel}>UPI</Text>
                <View style={styles.verifyRight}>
                  <StatusBadge
                    label={balance.upiVerified ? 'Verified' : 'Pending'}
                    tone={balance.upiVerified ? 'success' : 'warning'}
                    small
                  />
                  <Icon name="chevronRight" size={18} color={colors.inkMuted2} strokeWidth={2} />
                </View>
              </Pressable>
            </View>

            <Text style={[styles.historyTitle, weight(800)]}>Transaction history</Text>
            {!payouts.length ? (
              <EmptyState
                icon="file"
                title="No transaction history yet"
                subtitle="Your monthly payouts will appear here"
                compact
              />
            ) : (
              payouts.map((p, i) => {
                const st = txnStatusLabel(p.status);
                return (
                  <View key={p.id || `${i}-${p.month}-${p.amt}`} style={styles.txnRow}>
                    <View>
                      <Text style={[styles.txnMonth, weight(800)]}>{p.month}</Text>
                      <Text style={styles.txnMeta}>
                        {p.date} · {p.mode}
                      </Text>
                    </View>
                    <View style={styles.txnRight}>
                      <Text style={mono(16)}>{p.amt}</Text>
                      <Text style={[styles.paid, weight(800), { color: st.color }]}>{st.label}</Text>
                    </View>
                  </View>
                );
              })
            )}
          </>
        )}
      </View>
    </Screen>
  );
};

const styles = StyleSheet.create({
  body: { padding: 16, paddingBottom: 28 },
  mb16: { marginBottom: 16 },
  mt14: { marginTop: 14 },
  payoutCard: { backgroundColor: colors.inkGreen, borderRadius: 20, padding: 22, marginBottom: 16 },
  dim: { fontSize: 12.5, color: 'rgba(255,255,255,0.8)' },
  dimSmall: { fontSize: 11.5, color: 'rgba(255,255,255,0.7)' },
  net: { color: colors.gold, marginVertical: 2 },
  hr: { height: 1, backgroundColor: 'rgba(255,255,255,0.14)', marginVertical: 16 },
  withdrawRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  avail: { color: colors.white },
  withdrawBtn: { backgroundColor: colors.gold, borderRadius: 12, paddingHorizontal: 20, paddingVertical: 12 },
  withdrawBtnDisabled: { opacity: 0.55 },
  withdrawLabel: { color: colors.inkGreen, fontSize: 14 },
  verifyCard: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 16,
    padding: 18,
    marginBottom: 16,
  },
  verifyTitle: { fontSize: 15, marginBottom: 14 },
  verifyRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 11,
  },
  verifyDivider: { borderBottomWidth: 1, borderBottomColor: colors.borderHair },
  verifyLabel: { fontSize: 13.5, ...weight(600), color: colors.ink },
  verifyRight: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  historyTitle: { fontSize: 14, marginBottom: 12, paddingLeft: 2 },
  txnRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 15,
    marginBottom: 10,
  },
  txnMonth: { fontSize: 14 },
  txnMeta: { fontSize: 12, color: colors.inkMuted },
  txnRight: { alignItems: 'flex-end' },
  paid: { fontSize: 11, color: colors.primary },
});
