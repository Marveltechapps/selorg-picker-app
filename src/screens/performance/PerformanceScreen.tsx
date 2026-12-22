import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Screen } from '../../components/common/Screen';
import { OfflineBanner } from '../../components/common/OfflineBanner';
import { Skeleton } from '../../components/feedback/Skeleton';
import { ErrorState } from '../../components/feedback/ErrorState';
import { EmptyState } from '../../components/feedback/EmptyState';
import { IconChip } from '../../components/cards/IconChip';
import { colors, weight, mono, shadows } from '../../theme';
import { useApiResource } from '../../hooks/useApiResource';
import { useLayout } from '../../hooks/useLayout';
import { useLiveRefresh } from '../../hooks/useLiveRefresh';
import { performanceApi } from '../../services/api/performanceApi';
import type { PerformancePeriodKey } from '../../types/api';

const BAR_MUTED = colors.trackMuted;

const PERIODS: { key: PerformancePeriodKey; label: string }[] = [
  { key: 'today', label: 'Today' },
  { key: 'week', label: 'This Week' },
  { key: 'month', label: 'This Month' },
];

export const PerformanceScreen: React.FC = () => {
  const [period, setPeriod] = useState<PerformancePeriodKey>('today');
  const { data, loading, error, refetch, reload } = useApiResource(
    () => performanceApi.getSummary({ period }),
    [period],
  );
  // Orders are completed on the HSD, so re-read on focus, resume and while open.
  useLiveRefresh(reload);
  // Never show the previous period's figures under a new selection.
  const p = data && (!data.period || data.period.key === period) ? data : null;
  const cards = p?.cards ?? [];
  const weekBars = p?.weekBars ?? [];
  const orderList = p?.completedOrderList ?? [];
  const weekHasHours = weekBars.some(b => (b.minutes ?? 0) > 0 || b.pct > 0);
  const layout = useLayout();
  const wide = layout.columns >= 2;
  const metricCols = layout.columns >= 3 ? 3 : 2;
  const tileWidth = metricCols === 3 ? '31.5%' : '48%';

  return (
    <Screen scroll contentStyle={styles.content}>
      <OfflineBanner />
      <View style={[styles.pad, { paddingHorizontal: layout.horizontalPadding }]}>
        <Text style={[styles.title, weight(800)]}>My Performance</Text>
        <Text style={styles.subtitle}>Orders, time, and accuracy metrics</Text>

        <View style={styles.periodRow}>
          {PERIODS.map(opt => {
            const active = opt.key === period;
            return (
              <Pressable
                key={opt.key}
                onPress={() => setPeriod(opt.key)}
                style={[styles.periodChip, active && styles.periodChipActive]}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
              >
                <Text style={[styles.periodText, active && styles.periodTextActive, weight(700)]}>{opt.label}</Text>
              </Pressable>
            );
          })}
        </View>

        {loading && !p && (
          <>
            <View style={styles.grid}>
              {Array.from({ length: metricCols * 2 }, (_, i) => (
                <Skeleton key={i} height={120} width={tileWidth} />
              ))}
            </View>
            <Skeleton height={96} style={styles.mt14} />
          </>
        )}

        {error && !loading && !p && <ErrorState title="Couldn't load performance" onRetry={refetch} />}

        {p && !cards.length && !weekBars.length ? (
          <EmptyState icon="trophy" title="No performance data yet" subtitle="Complete shifts to see your metrics" compact />
        ) : null}

        {p && (
          <>
            {cards.length > 0 && (
              <View style={styles.grid}>
                {cards.map(c => (
                  <View key={c.label} style={[styles.tile, { width: tileWidth, maxWidth: tileWidth }]}>
                    <IconChip name={c.icon} color={c.color} bg={c.bg} />
                    <Text style={[styles.tileValue, mono(26)]}>{c.value}</Text>
                    <Text style={styles.tileLabel}>{c.label}</Text>
                    {c.caption ? <Text style={styles.tileCaption}>{c.caption}</Text> : null}
                  </View>
                ))}
              </View>
            )}

            <View style={wide ? styles.bottomRow : undefined}>
            <View style={[styles.earnCard, wide && styles.earnWide]}>
              <Text style={styles.earnLabel}>Today's Earnings</Text>
              <Text style={[styles.earnValue, mono(34)]}>{p.todaysEarnings}</Text>
              <Text style={styles.earnHub}>Hub: {p.hub || 'No dark store assigned'}</Text>
              <Text style={styles.earnHub}>Shift pay is credited to your wallet at checkout</Text>
            </View>

            <View style={wide ? styles.bottomMain : undefined}>
            {p.summary?.hhdLinked ? (
              <View style={[styles.chartCard, styles.mb14]}>
                <View style={styles.chartHead}>
                  <Text style={[styles.chartTitle, weight(800)]}>Completed Orders</Text>
                  {p.period ? <Text style={[styles.chartTotal, weight(800)]}>{p.period.label}</Text> : null}
                </View>
                <Text style={styles.chartSub}>Orders counted in the cards above, with pick time</Text>
                {orderList.length === 0 ? (
                  <Text style={styles.chartEmpty}>No completed orders in this period</Text>
                ) : (
                  orderList.map((o, i) => (
                    <View key={o.orderId} style={[styles.orderRow, i > 0 && styles.orderRowBorder]}>
                      <View style={styles.orderMain}>
                        <Text style={[styles.orderId, weight(700)]} numberOfLines={1}>{o.orderId}</Text>
                        <Text style={styles.orderMeta}>
                          {o.completedLabel || ''}{o.units > 0 ? ` · ${o.units} item${o.units === 1 ? '' : 's'}` : ''}
                        </Text>
                      </View>
                      <Text style={[styles.orderDuration, mono(14)]}>{o.durationLabel}</Text>
                    </View>
                  ))
                )}
                {p.completedOrderListTruncated ? (
                  <Text style={styles.chartEmpty}>Showing the latest {orderList.length} orders</Text>
                ) : null}
              </View>
            ) : null}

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
                            { height: `${b.pct}%`, backgroundColor: b.highlight ? colors.primary : BAR_MUTED },
                          ]}
                        />
                      </View>
                      <Text style={styles.barLabel}>{b.d}</Text>
                    </View>
                  ))}
                </View>
              </View>
            )}
            </View>
            </View>
          </>
        )}
      </View>
    </Screen>
  );
};

const styles = StyleSheet.create({
  content: { paddingBottom: 24 },
  bottomRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 16 },
  earnWide: { flex: 0.85, marginBottom: 0 },
  bottomMain: { flex: 1.15, minWidth: 0, gap: 14 },
  pad: { padding: 16 },
  mt14: { marginTop: 14 },
  mb14: { marginBottom: 14 },
  periodRow: { flexDirection: 'row', gap: 8, marginBottom: 16 },
  periodChip: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 9,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  periodChipActive: { backgroundColor: colors.primarySoftBg, borderColor: colors.primary },
  periodText: { fontSize: 12.5, color: colors.inkSecondary },
  periodTextActive: { color: colors.primary },
  orderRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 10, gap: 12 },
  orderRowBorder: { borderTopWidth: 1, borderTopColor: colors.border },
  orderMain: { flex: 1 },
  orderId: { fontSize: 13.5 },
  orderMeta: { fontSize: 11.5, color: colors.inkMuted, marginTop: 2 },
  orderDuration: { color: colors.inkSecondary },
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
