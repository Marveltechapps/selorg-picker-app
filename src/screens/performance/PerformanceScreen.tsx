import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Screen } from '../../components/common/Screen';
import { OfflineBanner } from '../../components/common/OfflineBanner';
import { Skeleton } from '../../components/feedback/Skeleton';
import { ErrorState } from '../../components/feedback/ErrorState';
import { EmptyState } from '../../components/feedback/EmptyState';
import { IconChip } from '../../components/cards/IconChip';
import { colors, weight, mono, shadows } from '../../theme';
import { useApiResource } from '../../hooks/useApiResource';
import { useLiveRefresh } from '../../hooks/useLiveRefresh';
import { performanceApi } from '../../services/api/performanceApi';

export const PerformanceScreen: React.FC = () => {
  const { data: p, loading, error, refetch, reload } = useApiResource(() => performanceApi.getSummary());
  // Orders are completed on the HSD, so re-read on focus, resume and while open.
  useLiveRefresh(reload);
  const cards = p?.cards ?? [];
  const weekBars = p?.weekBars ?? [];
  const weekHasHours = weekBars.some(b => (b.minutes ?? 0) > 0 || b.pct > 0);

  return (
    <Screen scroll contentStyle={styles.content}>
      <OfflineBanner />
      <View style={styles.pad}>
        <Text style={[styles.title, weight(800)]}>My Performance</Text>
        <Text style={styles.subtitle}>Orders, time, and accuracy metrics</Text>

        {loading && !p && (
          <>
            <View style={styles.grid}>
              {[0, 1, 2, 3].map(i => (
                <Skeleton key={i} height={120} width="48%" />
              ))}
            </View>
            <Skeleton height={96} style={styles.mt14} />
          </>
        )}

        {error && !p && <ErrorState title="Couldn't load performance" onRetry={refetch} />}

        {p && !cards.length && !weekBars.length ? (
          <EmptyState icon="trophy" title="No performance data yet" subtitle="Complete shifts to see your metrics" compact />
        ) : null}

        {p && (
          <>
            {cards.length > 0 && (
              <View style={styles.grid}>
                {cards.map(c => (
                  <View key={c.label} style={styles.tile}>
                    <IconChip name={c.icon} color={c.color} bg={c.bg} />
                    <Text style={[styles.tileValue, mono(26)]}>{c.value}</Text>
                    <Text style={styles.tileLabel}>{c.label}</Text>
                    {c.caption ? <Text style={styles.tileCaption}>{c.caption}</Text> : null}
                  </View>
                ))}
              </View>
            )}

            <View style={styles.earnCard}>
              <Text style={styles.earnLabel}>Today's Earnings</Text>
              <Text style={[styles.earnValue, mono(34)]}>{p.todaysEarnings}</Text>
              <Text style={styles.earnHub}>Hub: {p.hub || 'No dark store assigned'}</Text>
              <Text style={styles.earnHub}>Shift pay is credited to your wallet at checkout</Text>
            </View>

            {weekBars.length > 0 && (
              <View style={styles.chartCard}>
                <View style={styles.chartHead}>
                  <Text style={[styles.chartTitle, weight(800)]}>Weekly Hours</Text>
                  {p.weekTotalLabel ? <Text style={[styles.chartTotal, weight(800)]}>{p.weekTotalLabel}</Text> : null}
                </View>
                <Text style={styles.chartSub}>Hours worked vs a full shift, this week</Text>
                {!weekHasHours ? (
                  <Text style={styles.chartEmpty}>No attendance recorded this week</Text>
                ) : null}
                <View style={styles.bars}>
                  {weekBars.map(b => (
                    <View key={b.date || b.d} style={styles.barCol}>
                      <Text style={styles.barValue} numberOfLines={1}>{b.label || ''}</Text>
                      <View style={styles.barTrack}>
                        <View
                          style={[
                            styles.bar,
                            { height: `${b.pct}%`, backgroundColor: b.highlight ? colors.primary : '#CDE7D5' },
                          ]}
                        />
                      </View>
                      <Text style={styles.barLabel}>{b.d}</Text>
                    </View>
                  ))}
                </View>
              </View>
            )}
          </>
        )}
      </View>
    </Screen>
  );
};

const styles = StyleSheet.create({
  content: { paddingBottom: 24 },
  pad: { padding: 16 },
  mt14: { marginTop: 14 },
  title: { fontSize: 22, marginBottom: 2 },
  subtitle: { fontSize: 13, color: colors.inkSecondary, marginBottom: 18 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginBottom: 14 },
  tile: {
    width: '48%',
    flexGrow: 1,
    maxWidth: '48%',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 16,
    padding: 16,
    ...shadows.card,
  },
  tileValue: { marginTop: 12 },
  tileLabel: { fontSize: 12.5, color: colors.inkSecondary, ...weight(600) },
  tileCaption: { fontSize: 11, color: colors.inkMuted, marginTop: 4 },
  earnCard: { backgroundColor: colors.inkGreen, borderRadius: 18, padding: 20, marginBottom: 14 },
  earnLabel: { fontSize: 13, color: 'rgba(255,255,255,0.8)' },
  earnValue: { color: colors.gold, marginTop: 4 },
  earnHub: { fontSize: 12, color: 'rgba(255,255,255,0.7)', marginTop: 4 },
  chartCard: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: 18, padding: 18, ...shadows.card },
  chartHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' },
  chartTitle: { fontSize: 15, marginBottom: 4 },
  chartTotal: { fontSize: 13, color: colors.primary },
  chartSub: { fontSize: 12.5, color: colors.inkSecondary, marginBottom: 18 },
  chartEmpty: { fontSize: 12.5, color: colors.inkMuted, marginBottom: 10 },
  barValue: { fontSize: 9.5, color: colors.inkSecondary, ...weight(700) },
  bars: { flexDirection: 'row', alignItems: 'flex-end', gap: 8, minHeight: 100, height: '18%', maxHeight: 160 },
  barCol: { flex: 1, alignItems: 'center', gap: 6, height: '100%', justifyContent: 'flex-end' },
  barTrack: { width: '100%', flex: 1, justifyContent: 'flex-end' },
  bar: { width: '100%', borderTopLeftRadius: 6, borderTopRightRadius: 6 },
  barLabel: { fontSize: 10.5, color: colors.inkMuted, ...weight(600) },
});
