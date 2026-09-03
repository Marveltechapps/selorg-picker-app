import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { Screen } from '../../components/common/Screen';
import { AppHeader } from '../../components/common/AppHeader';
import { EmptyState } from '../../components/feedback/EmptyState';
import { StatusBadge } from '../../components/badges/StatusBadge';
import { Icon } from '../../components/icons/Icon';
import { colors, weight, mono } from '../../theme';
import { useWallet } from '../../hooks/useWallet';
import { useUI } from '../../hooks/useUI';
import { useApiResource } from '../../hooks/useApiResource';
import { walletApi } from '../../services/api/walletApi';
import { mockPayouts, mockWalletSummary } from '../../mock/payouts';

export const PayoutsScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const wallet = useWallet();
  const { dataState } = useUI();
  const { data: walletData } = useApiResource(() => walletApi.getBalance());
  const { data: txnsData } = useApiResource(() => walletApi.getTransactions());
  const w = walletData ?? mockWalletSummary;
  const payouts = txnsData ?? mockPayouts;
  const empty = dataState === 'empty';

  return (
    <Screen scroll edges={['top']}>
      <AppHeader title="Payouts" />
      <View style={styles.body}>
        <View style={styles.payoutCard}>
          <Text style={styles.dim}>Current Month · {w.month}</Text>
          <Text style={[styles.dim, styles.mt14]}>Net Payout</Text>
          <Text style={[styles.net, mono(38)]}>{w.netPayout}</Text>
          <Text style={styles.dim}>Pay date: {w.payDate}</Text>
          <View style={styles.hr} />
          <View style={styles.withdrawRow}>
            <View>
              <Text style={styles.dimSmall}>Available to withdraw</Text>
              <Text style={[styles.avail, mono(19)]}>{w.available}</Text>
            </View>
            <Pressable style={styles.withdrawBtn} onPress={wallet.openWithdraw}>
              <Text style={[styles.withdrawLabel, weight(800)]}>Withdraw</Text>
            </Pressable>
          </View>
        </View>

        <View style={styles.verifyCard}>
          <Text style={[styles.verifyTitle, weight(800)]}>Bank &amp; UPI verification</Text>
          <Pressable style={[styles.verifyRow, styles.verifyDivider]} onPress={() => navigation.navigate('BankDetails')}>
            <Text style={styles.verifyLabel}>Bank account</Text>
            <View style={styles.verifyRight}>
              <StatusBadge label="Verified" tone="success" small />
              <Icon name="chevronRight" size={18} color={colors.inkMuted2} strokeWidth={2} />
            </View>
          </Pressable>
          <Pressable style={styles.verifyRow} onPress={() => navigation.navigate('UpiDetails')}>
            <Text style={styles.verifyLabel}>UPI</Text>
            <View style={styles.verifyRight}>
              <StatusBadge label="Pending" tone="warning" small />
              <Icon name="chevronRight" size={18} color={colors.inkMuted2} strokeWidth={2} />
            </View>
          </Pressable>
        </View>

        <Text style={[styles.historyTitle, weight(800)]}>Transaction history</Text>
        {empty ? (
          <EmptyState icon="file" title="No transaction history yet" subtitle="Your monthly payouts will appear here" compact />
        ) : (
          payouts.map(p => (
            <View key={p.month} style={styles.txnRow}>
              <View>
                <Text style={[styles.txnMonth, weight(800)]}>{p.month}</Text>
                <Text style={styles.txnMeta}>
                  {p.date} · {p.mode}
                </Text>
              </View>
              <View style={styles.txnRight}>
                <Text style={mono(16)}>{p.amt}</Text>
                <Text style={[styles.paid, weight(800)]}>Paid</Text>
              </View>
            </View>
          ))
        )}
      </View>
    </Screen>
  );
};

const styles = StyleSheet.create({
  body: { padding: 16, paddingBottom: 28 },
  mt14: { marginTop: 14 },
  payoutCard: { backgroundColor: colors.inkGreen, borderRadius: 20, padding: 22, marginBottom: 16 },
  dim: { fontSize: 12.5, color: 'rgba(255,255,255,0.8)' },
  dimSmall: { fontSize: 11.5, color: 'rgba(255,255,255,0.7)' },
  net: { color: colors.gold, marginVertical: 2 },
  hr: { height: 1, backgroundColor: 'rgba(255,255,255,0.14)', marginVertical: 16 },
  withdrawRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  avail: { color: colors.white },
  withdrawBtn: { backgroundColor: colors.gold, borderRadius: 12, paddingHorizontal: 20, paddingVertical: 12 },
  withdrawLabel: { color: colors.inkGreen, fontSize: 14 },
  verifyCard: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: 16, padding: 18, marginBottom: 16 },
  verifyTitle: { fontSize: 15, marginBottom: 14 },
  verifyRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 11 },
  verifyDivider: { borderBottomWidth: 1, borderBottomColor: colors.borderHair },
  verifyLabel: { fontSize: 13.5, ...weight(600), color: colors.ink },
  verifyRight: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  historyTitle: { fontSize: 14, marginBottom: 12, paddingLeft: 2 },
  txnRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: 14, paddingHorizontal: 16, paddingVertical: 15, marginBottom: 10 },
  txnMonth: { fontSize: 14 },
  txnMeta: { fontSize: 12, color: colors.inkMuted },
  txnRight: { alignItems: 'flex-end' },
  paid: { fontSize: 11, color: colors.primary },
});
