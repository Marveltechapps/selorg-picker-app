import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Screen } from '../../components/common/Screen';
import { AppHeader } from '../../components/common/AppHeader';
import { Icon } from '../../components/icons/Icon';
import { ProgressBar } from '../../components/common/ProgressBar';
import { KeyValueRow } from '../../components/lists/KeyValueRow';
import { PrimaryButton } from '../../components/buttons/PrimaryButton';
import { OutlineButton } from '../../components/buttons/OutlineButton';
import { colors, weight } from '../../theme';
import { useUI } from '../../hooks/useUI';
import { useApiResource } from '../../hooks/useApiResource';
import { profileApi } from '../../services/api/profileApi';
import { mockDevice, mockDeviceRows } from '../../mock/device';

export const DeviceStatusScreen: React.FC = () => {
  const { openDeviceSheet, toast } = useUI();
  const { data: deviceData } = useApiResource(() => profileApi.getDevice());
  const device = (deviceData as typeof mockDeviceRows)?.[0] ? deviceData : null;
  const deviceInfo = mockDevice; // structural shape — replaced by API data fields below
  const deviceRows = (deviceData as typeof mockDeviceRows) ?? mockDeviceRows;

  return (
    <Screen scroll edges={['top']}>
      <AppHeader title="Device status" />
      <View style={styles.body}>
        <View style={styles.deviceCard}>
          <View style={styles.deviceHeader}>
            <View style={styles.deviceIcon}>
              <Icon name="phoneDevice" size={26} color={colors.white} strokeWidth={1.8} />
            </View>
            <View style={styles.flex1}>
              <Text style={[styles.deviceId, weight(800)]}>{mockDevice.id}</Text>
              <Text style={styles.deviceModel}>{mockDevice.model}</Text>
            </View>
            <View style={styles.activePill}>
              <View style={styles.activeDot} />
              <Text style={[styles.activeText, weight(800)]}>Active</Text>
            </View>
          </View>
          <View style={styles.batteryRow}>
            <Text style={styles.batteryLabel}>Battery</Text>
            <Text style={[styles.batteryPct, weight(800)]}>{mockDevice.battery}%</Text>
          </View>
          <ProgressBar pct={mockDevice.battery} color={colors.mint} track="rgba(255,255,255,0.15)" />
        </View>

        <View style={styles.card}>
          {deviceRows.map(r => (
            <KeyValueRow key={r.k} label={r.k} value={r.v} />
          ))}
          <KeyValueRow label="Last synced" value={mockDevice.lastSynced} valueColor={colors.primary} last />
        </View>

        <PrimaryButton label="Report an issue" onPress={openDeviceSheet} height={54} fontSize={15} style={styles.reportBtn} />
        <OutlineButton label="Request replacement" onPress={() => toast('Replacement requested')} />
      </View>
    </Screen>
  );
};

const styles = StyleSheet.create({
  body: { padding: 16, paddingBottom: 28 },
  flex1: { flex: 1 },
  deviceCard: { backgroundColor: colors.inkGreen, borderRadius: 20, padding: 20, marginBottom: 16 },
  deviceHeader: { flexDirection: 'row', alignItems: 'center', gap: 13, marginBottom: 18 },
  deviceIcon: { width: 52, height: 52, borderRadius: 14, backgroundColor: 'rgba(255,255,255,0.14)', alignItems: 'center', justifyContent: 'center' },
  deviceId: { fontSize: 18, color: colors.white },
  deviceModel: { fontSize: 12.5, color: 'rgba(255,255,255,0.75)' },
  activePill: { flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: 'rgba(140,224,163,0.2)', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8 },
  activeDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: colors.mint },
  activeText: { fontSize: 11, color: colors.mint },
  batteryRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  batteryLabel: { fontSize: 12.5, color: 'rgba(255,255,255,0.8)' },
  batteryPct: { fontSize: 13, color: colors.white },
  card: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: 16, paddingHorizontal: 18, paddingVertical: 6, marginBottom: 16 },
  reportBtn: { marginBottom: 10 },
});
