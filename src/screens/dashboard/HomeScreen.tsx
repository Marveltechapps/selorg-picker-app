import React, { useCallback, useEffect, useMemo } from 'react';
import { ActivityIndicator, AppState, Pressable, StyleSheet, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { MainTabScreenNavigation } from '../../navigation/navigationTypes';
import { Screen } from '../../components/common/Screen';
import { OfflineBanner } from '../../components/common/OfflineBanner';
import { Skeleton } from '../../components/feedback/Skeleton';
import { ErrorState } from '../../components/feedback/ErrorState';
import { Avatar } from '../../components/common/Avatar';
import { Icon } from '../../components/icons/Icon';
import { ProgressBar } from '../../components/common/ProgressBar';
import { PrimaryButton } from '../../components/buttons/PrimaryButton';
import { Toggle } from '../../components/inputs/Toggle';
import { HubChangeBanner } from '../../components/hub/HubChangeBanner';
import { colors, weight, mono, shadows } from '../../theme';
import { breakFromDto, useShift } from '../../hooks/useShift';
import { useStore } from '../../store/AppStore';
import { useApiResource } from '../../hooks/useApiResource';
import { useLiveRefresh } from '../../hooks/useLiveRefresh';
import { homeApi } from '../../services/api/homeApi';
import { initialsFromName } from '../../services/api/mappers';
import { formatAccuracy, formatDistance, presenceLabel } from '../../utils/locationFix';
import { serverClockOffset } from '../../utils/shiftState';
import { useDetectedLocation } from '../../hooks/useDetectedLocation';
import { useLayout } from '../../hooks/useLayout';

export const HomeScreen: React.FC = () => {
  const navigation = useNavigation<MainTabScreenNavigation<'Home'>>();
  const shift = useShift();
  const { state, dispatch } = useStore();
  const fetchHome = useCallback(async () => homeApi.getSummary(), []);
  const { data: home, loading, error, refetch, reload } = useApiResource(fetchHome);
  useLiveRefresh(reload);
  const presence = state.shift.presence;
  const detected = useDetectedLocation();
  const layout = useLayout();
  const wide = layout.columns >= 2;

  // The backend decides whether a shift is running (including automatic checkout
  // at shift end); the local timer only ticks between refreshes. A start/checkout
  // bumps syncNonce, which re-fetches and supersedes any in-flight stale summary.
  useEffect(() => {
    if (!home) return;
    dispatch({
      type: 'shift/sync',
      active: Boolean(home.shift?.active),
      elapsed: home.shift?.elapsedSeconds ?? 0,
      brk: home.shift?.break ? breakFromDto(home.shift.break) : undefined,
    });
  }, [home, dispatch]);

  // Booked vs Active comes from the backend. Just after the start instant (server
  // clock) the summary is re-read; the response, not this timer, unlocks the button.
  const shiftStatus = home?.shift?.status;
  const offsetMs = useMemo(() => serverClockOffset(home?.shift?.serverNow, Date.now()), [home]);
  const startAtMs = Date.parse(home?.shift?.startOpensAt || home?.shift?.startAt || '');
  useEffect(() => {
    if (shiftStatus !== 'BOOKED' || !Number.isFinite(startAtMs)) return undefined;
    const delay = startAtMs - (Date.now() + offsetMs) + 1000;
    if (delay <= 0 || delay > 2 ** 31 - 1) return undefined;
    const id = setTimeout(() => {
      if (AppState.currentState === 'active') reload();
    }, delay);
    return () => clearTimeout(id);
  }, [shiftStatus, startAtMs, offsetMs, reload]);
  const startLocked = shiftStatus === 'BOOKED';
  const overrunning = shift.onBreak && shift.breakOverrun > 0;

  const picker = home?.picker;
  const firstName = (picker?.name || '').trim().split(/\s+/)[0];
  const initials = picker?.initials || initialsFromName(picker?.name);
  const roleLabel = [picker?.role, picker?.id ? `ID ${picker.id}` : null].filter(Boolean).join(' · ');

  return (
    <Screen scroll contentStyle={styles.content}>
      <OfflineBanner />
      <View style={[styles.pad, { paddingHorizontal: layout.horizontalPadding }]}>
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <Avatar initials={initials} />
            <View>
              <Text style={[styles.hi, weight(800)]}>{firstName ? `Hi, ${firstName}` : 'Hi'}</Text>
              {roleLabel ? <Text style={styles.role}>{roleLabel}</Text> : null}
            </View>
          </View>
          <Pressable style={styles.bell} onPress={() => navigation.navigate('Notifications')}>
            <Icon name="bell" size={21} color={colors.ink} strokeWidth={1.8} />
            {(home?.unreadNotifications ?? 0) > 0 ? <View style={styles.bellDot} /> : null}
          </Pressable>
        </View>

        {loading && !home && (
          <>
            <Skeleton height={150} style={styles.mb14} />
            <Skeleton height={96} style={styles.mb14} />
            <Skeleton height={120} style={styles.mb14} />
          </>
        )}

        {error && !home && (
          <ErrorState message={error || 'Check your connection and try again.'} onRetry={refetch} />
        )}

        <HubChangeBanner onChanged={reload} />

        {home && (
          <View style={wide ? styles.split : undefined}>
            <View style={wide ? styles.splitCol : undefined}>
            <View style={styles.hubCard}>
              <View style={styles.hubHeader}>
                <View style={styles.hubTitleRow}>
                  <Text style={[styles.hubName, weight(800)]}>{home.hub?.name || 'No dark store assigned'}</Text>
                  {shift.active && (
                    <View style={styles.livePill}>
                      <View style={styles.liveDot} />
                      <Text style={[styles.liveText, weight(800)]}>LIVE</Text>
                    </View>
                  )}
                </View>
                <Icon name="pin" size={19} color={colors.inkMuted2} strokeWidth={2} />
              </View>
              <Text style={styles.hubAddress}>{home.hub?.address || '—'}</Text>
              <View style={styles.detected}>
                <View style={styles.detectedHead}>
                  <Text style={styles.statLabel}>Your location</Text>
                  {detected.place.status === 'loading' ? (
                    <ActivityIndicator size="small" color={colors.primary} />
                  ) : (
                    <Pressable onPress={detected.refresh} hitSlop={8} testID="refresh-location">
                      <Text style={[styles.refresh, weight(700)]}>Refresh location</Text>
                    </Pressable>
                  )}
                </View>
                {detected.place.status === 'loading' && !detected.place.label ? (
                  <Text style={styles.detectedLabel}>Finding your location…</Text>
                ) : null}
                {detected.place.label ? (
                  <Text style={styles.detectedLabel} testID="detected-location">{detected.place.label}</Text>
                ) : null}
                {detected.place.status === 'error' && detected.place.message ? (
                  <Text style={styles.detectedError}>{detected.place.message}</Text>
                ) : null}
                {detected.place.reason === 'permission_denied' || detected.place.reason === 'permission_blocked' ? (
                  <Pressable onPress={() => { detected.openSettings().catch(() => undefined); }} hitSlop={8}>
                    <Text style={[styles.refresh, weight(700)]}>Open Settings</Text>
                  </Pressable>
                ) : null}
                {detected.place.reason === 'gps_off' ? (
                  <Pressable onPress={() => { detected.openGps().catch(() => undefined); }} hitSlop={8}>
                    <Text style={[styles.refresh, weight(700)]}>Turn on GPS</Text>
                  </Pressable>
                ) : null}
              </View>
              <View style={styles.hubStats}>
                <View style={styles.flex1}>
                  <Text style={styles.statLabel}>GPS accuracy</Text>
                  <Text style={[styles.statValue, weight(700)]}>{formatAccuracy(presence.fix?.accuracyM)}</Text>
                </View>
                <View style={styles.flex1}>
                  <Text style={styles.statLabel}>Status</Text>
                  <Text
                    style={[
                      styles.statValue,
                      weight(700),
                      { color: presence.kind === 'on_site' ? colors.primary : colors.amber },
                    ]}
                  >
                    {presence.kind === 'on_site' ? 'On site ✓' : presenceLabel(presence.kind)}
                    {presence.kind === 'off_site' && presence.distanceM != null
                      ? ` · ${formatDistance(presence.distanceM)}`
                      : ''}
                  </Text>
                </View>
              </View>
              <View style={styles.divider} />

              {shift.active ? (
                <>
                  <View style={[styles.activeRow, shift.onBreak && styles.breakRow, overrunning && styles.overrunRow]}>
                    <View style={styles.activeLeft}>
                      <View style={[styles.activeDot, shift.onBreak && styles.breakDot, overrunning && styles.overrunDot]} />
                      <Text style={[styles.activeLabel, shift.onBreak && styles.breakLabel, overrunning && styles.overrunText, weight(800)]}>
                        {overrunning ? 'Break Over Limit' : shift.onBreak ? 'On Break' : 'Shift Active'}
                      </Text>
                    </View>
                    <Text style={[styles.timerPill, mono(15, 700)]}>{shift.timer}</Text>
                  </View>
                  {shift.brk.allowance > 0 ? (
                    <View style={styles.breakInfo}>
                      <Icon
                        name="clock"
                        size={14}
                        color={overrunning ? colors.danger : shift.onBreak ? colors.amberText : colors.inkMuted}
                        strokeWidth={2}
                      />
                      <Text style={[styles.breakInfoText, shift.onBreak && styles.breakInfoLive, overrunning && styles.overrunText]}>
                        {overrunning
                          ? `Over by ${shift.breakOverrunTimer} · not counted as shift time · turn off break now`
                          : shift.onBreak
                            ? `Break left ${shift.breakTimer} · turn off break to resume`
                            : shift.breakOverrun > 0
                              ? `Break overrun ${Math.ceil(shift.breakOverrun / 60)} min this shift`
                              : shift.breakRemaining > 0
                                ? `Break available · ${Math.ceil(shift.breakRemaining / 60)} of ${Math.round(shift.brk.allowance / 60)} min left`
                                : 'Break time used for this shift'}
                      </Text>
                    </View>
                  ) : null}
                  <View style={styles.actionRow}>
                    <PrimaryButton
                      label="CHECK OUT"
                      onPress={shift.checkout}
                      loading={shift.busy}
                      disabled={shift.busy}
                      danger
                      height={52}
                      fontSize={15}
                      style={styles.flex1}
                    />
                    <BreakToggle
                      on={shift.onBreak}
                      disabled={shift.busy || !shift.canBreak}
                      onToggle={shift.toggleBreak}
                    />
                  </View>
                  <View style={styles.hubFooter}>
                    <Text style={styles.hubFooterText}>
                      {shift.onBreak ? 'Turn the break off to resume your shift' : 'Stay on site · checkout when your shift ends'}
                    </Text>
                  </View>
                </>
              ) : (
                <>
                  <View style={styles.inactiveRow}>
                    <View style={styles.activeLeft}>
                      <View style={styles.clockChip}>
                        <Icon name="clock" size={18} color={colors.primary} strokeWidth={2} />
                      </View>
                      <Text style={[styles.todayShift, weight(700)]}>Today's Shift</Text>
                      {shiftStatus === 'BOOKED' || shiftStatus === 'ACTIVE' ? (
                        <Text style={[styles.statusChip, shiftStatus === 'ACTIVE' && styles.statusChipLive, weight(800)]}>
                          {shiftStatus === 'ACTIVE' ? 'ACTIVE' : 'BOOKED'}
                        </Text>
                      ) : null}
                    </View>
                    <Text style={[styles.shiftWindow, weight(800)]}>{home.shift?.window || 'No shift scheduled today'}</Text>
                  </View>
                  <View style={styles.actionRow}>
                    <PrimaryButton
                      label="START MY SHIFT"
                      onPress={shift.startShift}
                      loading={shift.busy}
                      disabled={shift.busy || startLocked}
                      height={52}
                      fontSize={15}
                      testID="start-shift"
                      style={styles.flex1}
                    />
                    <BreakToggle on={false} disabled onToggle={shift.toggleBreak} />
                  </View>
                  <View style={styles.hubFooter}>
                    <Text style={styles.hubFooterText}>
                      {startLocked
                        ? `Shift booked · not started yet · unlocks at ${home.shift?.startOpensDisplay || home.shift?.window || 'shift start'}`
                        : shiftStatus === 'ACTIVE'
                          ? 'Your shift is active · on-site only'
                          : 'On-site only'}
                    </Text>
                  </View>
                </>
              )}
            </View>
            </View>

            <View style={wide ? styles.splitCol : undefined}>
            <View style={styles.ordersCard}>
              <View style={styles.ordersIcon}>
                <Icon name="package" size={26} color={colors.teal} strokeWidth={1.8} />
              </View>
              <View style={styles.flex1}>
                <View style={styles.ordersTop}>
                  <Text style={[styles.ordersCount, weight(800)]}>
                    {home.orders?.completedToday ?? home.orders?.count ?? 0}
                  </Text>
                  <Text style={styles.ordersUnit}>completed today</Text>
                  <Text style={[styles.ordersPending, weight(800)]}>{home.orders?.pending ?? 0} in queue</Text>
                </View>
                {home.orders?.syncedLabel ? <Text style={styles.ordersSync}>{home.orders.syncedLabel}</Text> : null}
                <ProgressBar pct={home.orders?.progress ?? 0} color={colors.teal} />
              </View>
            </View>

            <View style={styles.row12}>
              <View style={styles.metricTile}>
                <View style={[styles.metricIcon, { backgroundColor: colors.primary }]}>
                  <Icon name="zap" size={22} color={colors.white} />
                </View>
                <Text style={[styles.metricValue, mono(24)]}>{home.metrics?.incentivesToday || '—'}</Text>
                <Text style={styles.metricLabel}>Incentives Today</Text>
              </View>
            </View>

            <View style={styles.perfCard}>
              <View style={styles.perfHeader}>
                <Text style={[styles.perfTitle, weight(800)]}>Performance Metrics</Text>
                <Text style={[styles.perfPill, weight(800)]}>{home.performance?.rank || '—'}</Text>
              </View>
              <View style={styles.perfRow}>
                <Text style={styles.perfLabel}>Pick accuracy</Text>
                <Text style={[styles.perfValue, weight(800)]}>
                  {home.performance?.accuracy != null ? `${home.performance.accuracy}%` : '—'}
                </Text>
              </View>
              <ProgressBar pct={home.performance?.accuracy ?? 0} color={colors.primary} />
              <View style={[styles.perfRow, styles.mt16]}>
                <Text style={styles.perfLabel}>Speed (orders within target)</Text>
                <Text style={[styles.perfValue, weight(800)]}>{home.performance?.speedLabel || '—'}</Text>
              </View>
              <ProgressBar pct={home.performance?.speedPct ?? 0} color={colors.amber} />
            </View>
            </View>
          </View>
        )}
      </View>
    </Screen>
  );
};

const BreakToggle: React.FC<{ on: boolean; disabled: boolean; onToggle: () => void }> = ({ on, disabled, onToggle }) => (
  <Pressable
    style={[styles.breakTile, on && styles.breakTileOn, disabled && styles.breakTileDisabled]}
    onPress={onToggle}
    disabled={disabled}
    testID="break-toggle"
  >
    <Text style={[styles.breakTileLabel, on && styles.breakTileLabelOn, weight(800)]}>BREAK</Text>
    <Toggle value={on} onToggle={onToggle} disabled={disabled} />
  </Pressable>
);

const styles = StyleSheet.create({
  content: { paddingBottom: 24 },
  split: { flexDirection: 'row', alignItems: 'flex-start', gap: 16 },
  splitCol: { flex: 1, minWidth: 0 },
  actionRow: { flexDirection: 'row', alignItems: 'stretch', gap: 10 },
  breakTile: { height: 52, borderRadius: 14, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface, paddingHorizontal: 10, alignItems: 'center', justifyContent: 'center', gap: 2 },
  breakTileOn: { borderColor: colors.amberBorder, backgroundColor: colors.amberBg },
  breakTileDisabled: { opacity: 0.6 },
  breakTileLabel: { fontSize: 10, color: colors.inkSecondary, letterSpacing: 0.6 },
  breakTileLabelOn: { color: colors.amberText },
  breakRow: { backgroundColor: colors.amberBg },
  breakDot: { backgroundColor: colors.amber },
  breakLabel: { color: colors.amberText },
  overrunRow: { backgroundColor: colors.dangerBg },
  overrunDot: { backgroundColor: colors.danger },
  overrunText: { color: colors.danger },
  breakInfo: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 10, paddingHorizontal: 2 },
  breakInfoText: { fontSize: 12, color: colors.inkMuted, ...weight(600) },
  breakInfoLive: { color: colors.amberText },
  pad: { padding: 16 },
  mb14: { marginBottom: 14 },
  mt16: { marginTop: 16 },
  row12: { flexDirection: 'row', gap: 12, marginBottom: 14 },
  flex1: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 },
  headerLeft: { flexDirection: 'row', alignItems: 'center', gap: 11 },
  hi: { fontSize: 17 },
  role: { fontSize: 12, color: colors.inkSecondary, ...weight(600) },
  bell: { width: 42, height: 42, borderRadius: 12, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' },
  bellDot: { position: 'absolute', top: 8, right: 9, width: 9, height: 9, borderRadius: 5, backgroundColor: colors.danger, borderWidth: 2, borderColor: colors.surface },

  hubCard: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: 20, paddingHorizontal: 18, paddingTop: 18, paddingBottom: 14, marginBottom: 14, ...shadows.card },
  hubHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 6 },
  hubTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 9, flex: 1 },
  hubName: { fontSize: 18 },
  livePill: { flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: colors.primarySoftBg, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 7 },
  liveDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: colors.primary },
  liveText: { fontSize: 10.5, color: colors.primary },
  hubAddress: { fontSize: 13, color: colors.inkSecondary, marginBottom: 10 },
  detected: { marginBottom: 12 },
  detectedHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 },
  detectedLabel: { fontSize: 13.5, color: colors.ink, lineHeight: 19 },
  detectedError: { fontSize: 12.5, color: colors.amberText, marginTop: 4, lineHeight: 18 },
  refresh: { fontSize: 12.5, color: colors.primary },
  hubStats: { flexDirection: 'row', gap: 20, marginBottom: 14 },
  statLabel: { fontSize: 11.5, color: colors.inkMuted, ...weight(600) },
  statValue: { fontSize: 14, marginTop: 2 },
  divider: { height: 1, backgroundColor: colors.borderSoft, marginBottom: 12 },
  activeRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: colors.primarySoftBg, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 12, marginBottom: 10 },
  activeLeft: { flexDirection: 'row', alignItems: 'center', gap: 9 },
  activeDot: { width: 11, height: 11, borderRadius: 6, backgroundColor: colors.primary },
  activeLabel: { fontSize: 15, color: colors.primary },
  timerPill: { color: colors.primaryDark, backgroundColor: colors.white, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 8, overflow: 'hidden' },
  inactiveRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  clockChip: { width: 34, height: 34, borderRadius: 10, backgroundColor: colors.neutralGreenBg, alignItems: 'center', justifyContent: 'center' },
  todayShift: { fontSize: 14 },
  statusChip: { fontSize: 10.5, color: colors.inkSecondary, backgroundColor: colors.neutralGreenBg, paddingHorizontal: 7, paddingVertical: 2, borderRadius: 6, overflow: 'hidden' },
  statusChipLive: { color: colors.primary, backgroundColor: colors.primarySoftBg },
  shiftWindow: { fontSize: 14, color: colors.primary },
  hubFooter: { marginTop: 10, paddingTop: 10, borderTopWidth: 1, borderTopColor: colors.borderSoft },
  hubFooterText: { fontSize: 12, color: colors.inkMuted, textAlign: 'center', ...weight(600) },

  ordersCard: { flexDirection: 'row', alignItems: 'center', gap: 14, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: 18, padding: 16, marginBottom: 14, ...shadows.card },
  ordersIcon: { width: 54, height: 54, borderRadius: 14, backgroundColor: colors.tealBg, alignItems: 'center', justifyContent: 'center' },
  ordersTop: { flexDirection: 'row', alignItems: 'baseline', gap: 5 },
  ordersCount: { fontSize: 30 },
  ordersUnit: { fontSize: 14, color: colors.inkSecondary, ...weight(600) },
  ordersPending: { marginLeft: 'auto', fontSize: 13, color: colors.amber },
  ordersSync: { fontSize: 12, color: colors.inkSecondary, marginVertical: 4 },

  metricTile: { flex: 1, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: 16, padding: 15, ...shadows.card },
  metricIcon: { width: 42, height: 42, borderRadius: 12, alignItems: 'center', justifyContent: 'center', marginBottom: 12 },
  metricValue: {},
  metricLabel: { fontSize: 12, color: colors.inkSecondary, ...weight(600) },

  perfCard: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: 18, padding: 18, ...shadows.card },
  perfHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  perfTitle: { fontSize: 16 },
  perfPill: { backgroundColor: colors.primarySoftBg, color: colors.primary, fontSize: 11.5, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8, overflow: 'hidden' },
  perfRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 7 },
  perfLabel: { fontSize: 13.5, color: colors.inkSecondary, ...weight(600) },
  perfValue: { fontSize: 14 },
});
