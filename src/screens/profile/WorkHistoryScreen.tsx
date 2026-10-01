import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Screen } from '../../components/common/Screen';
import { AppHeader } from '../../components/common/AppHeader';
import { MonthPager } from '../../components/common/MonthPager';
import { StatusBadge } from '../../components/badges/StatusBadge';
import { Skeleton } from '../../components/feedback/Skeleton';
import { ErrorState } from '../../components/feedback/ErrorState';
import { EmptyState } from '../../components/feedback/EmptyState';
import { colors, weight, shadows } from '../../theme';
import { useApiResource } from '../../hooks/useApiResource';
import { profileApi } from '../../services/api/profileApi';
import { monthKey } from '../../utils/formatters';

export const WorkHistoryScreen: React.FC = () => {
  const [monthOffset, setMonthOffset] = useState(0);
  const { data: wh, loading, error, refetch } = useApiResource(
    () => profileApi.getWorkHistory(monthOffset === 0 ? undefined : { month: monthKey(monthOffset) }),
    [monthOffset],
  );
  const rows = wh?.rows ?? [];

  return (
    <Screen scroll edges={['top']}>
      <AppHeader title="Work history" />
      <View style={styles.body}>
        {loading && !wh && (
          <>
            <Skeleton height={48} style={styles.mb18} />
            <Skeleton height={80} style={styles.mb18} />
            <Skeleton height={64} />
          </>
        )}

        {error && !wh && <ErrorState title="Couldn't load work history" onRetry={refetch} />}

        {wh && (
          <>
            <MonthPager
              month={wh.month || '—'}
              onPrev={() => setMonthOffset(o => o - 1)}
              onNext={() => setMonthOffset(o => Math.min(0, o + 1))}
              canNext={monthOffset < 0}
            />

            <View style={styles.tiles}>
              <View style={[styles.tile, { backgroundColor: colors.primarySoftBg }]}>
                <Text style={[styles.tileNum, { color: colors.primaryDeep }]}>{wh.summary.present}</Text>
                <Text style={[styles.tileLabel, { color: colors.primaryDark }]}>Present</Text>
              </View>
              <View style={[styles.tile, { backgroundColor: colors.amberBg }]}>
                <Text style={[styles.tileNum, { color: colors.amberText2 }]}>{wh.summary.overtime}</Text>
                <Text style={[styles.tileLabel, { color: colors.amberText }]}>Overtime</Text>
              </View>
              <View style={[styles.tile, { backgroundColor: colors.tealBg }]}>
                <Text style={[styles.tileNum, { color: colors.tealDeep }]}>{wh.summary.total}</Text>
                <Text style={[styles.tileLabel, { color: colors.tealDeep }]}>Total</Text>
              </View>
            </View>

            {!rows.length ? (
              <EmptyState icon="cal" title="No work history yet" subtitle="Completed shifts will appear here" compact />
            ) : (
              rows.map((r, i) => (
                <View key={`${r.date}-${i}`} style={styles.row}>
                  <View>
                    <Text style={[styles.date, weight(800)]}>{r.date}</Text>
                    <Text style={styles.meta}>
                      {r.hub} · {r.hrs}
                    </Text>
                  </View>
                  <StatusBadge label={r.badge} tone={r.tone} />
                </View>
              ))
            )}
          </>
        )}
      </View>
    </Screen>
  );
};

const styles = StyleSheet.create({
  body: { padding: 16, paddingBottom: 28 },
  mb18: { marginBottom: 18 },
  tiles: { flexDirection: 'row', gap: 10, marginBottom: 18 },
  tile: { flex: 1, borderRadius: 14, padding: 14 },
  tileNum: { fontSize: 24, fontWeight: '800' },
  tileLabel: { fontSize: 11.5, ...weight(600) },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: 14, padding: 16, marginBottom: 10, ...shadows.card },
  date: { fontSize: 14 },
  meta: { fontSize: 12, color: colors.inkMuted },
});
