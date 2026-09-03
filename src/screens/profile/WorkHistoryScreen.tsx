import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Screen } from '../../components/common/Screen';
import { AppHeader } from '../../components/common/AppHeader';
import { StatusBadge } from '../../components/badges/StatusBadge';
import { colors, weight } from '../../theme';
import { useApiResource } from '../../hooks/useApiResource';
import { profileApi } from '../../services/api/profileApi';
import { mockWorkHistory } from '../../mock/workHistory';

export const WorkHistoryScreen: React.FC = () => {
  const { data } = useApiResource(() => profileApi.getWorkHistory());
  const wh = data ?? mockWorkHistory;
  return (
    <Screen scroll edges={['top']}>
      <AppHeader title="Work history" />
      <View style={styles.body}>
        <View style={styles.pager}>
          <Text style={styles.arrow}>‹</Text>
          <Text style={[styles.month, weight(800)]}>{wh.month}</Text>
          <Text style={styles.arrow}>›</Text>
        </View>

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

        {wh.rows.map(r => (
          <View key={r.date} style={styles.row}>
            <View>
              <Text style={[styles.date, weight(800)]}>{r.date}</Text>
              <Text style={styles.meta}>
                {r.hub} · {r.hrs}
              </Text>
            </View>
            <StatusBadge label={r.badge} tone={r.tone} />
          </View>
        ))}
      </View>
    </Screen>
  );
};

const styles = StyleSheet.create({
  body: { padding: 16, paddingBottom: 28 },
  pager: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: 12, paddingHorizontal: 16, paddingVertical: 14, marginBottom: 18 },
  arrow: { fontSize: 22, color: colors.inkMuted2 },
  month: { fontSize: 15 },
  tiles: { flexDirection: 'row', gap: 10, marginBottom: 18 },
  tile: { flex: 1, borderRadius: 14, padding: 14 },
  tileNum: { fontSize: 24, fontWeight: '800' },
  tileLabel: { fontSize: 11.5, ...weight(600) },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: 14, padding: 16, marginBottom: 10 },
  date: { fontSize: 14 },
  meta: { fontSize: 12, color: colors.inkMuted },
});
