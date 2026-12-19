import React, { useCallback, useRef } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import type { MainTabScreenNavigation } from '../../navigation/navigationTypes';
import { Screen } from '../../components/common/Screen';
import { OfflineBanner } from '../../components/common/OfflineBanner';
import { Avatar } from '../../components/common/Avatar';
import { IconChip } from '../../components/cards/IconChip';
import { Icon } from '../../components/icons/Icon';
import { OutlineButton } from '../../components/buttons/OutlineButton';
import { Skeleton } from '../../components/feedback/Skeleton';
import { ErrorState } from '../../components/feedback/ErrorState';
import { colors, weight, shadows } from '../../theme';
import { useUI } from '../../hooks/useUI';
import { useApiResource } from '../../hooks/useApiResource';
import { profileApi } from '../../services/api/profileApi';
import { initialsFromName } from '../../services/api/mappers';
import { profileMenu } from '../../constants/profileMenu';
import { deviceTonePalette } from '../../constants/deviceTone';
import { useLayout } from '../../hooks/useLayout';
import type { IconName } from '../../types';

export const ProfileScreen: React.FC = () => {
  const navigation = useNavigation<MainTabScreenNavigation<'Profile'>>();
  const { setConfirmLogout } = useUI();
  const { data: profile, loading, error, refetch, reload: reloadProfile } = useApiResource(() => profileApi.getProfile());
  const { data: overview, reload: reloadOverview } = useApiResource(() => profileApi.getOverview());

  const firstFocus = useRef(true);
  useFocusEffect(
    useCallback(() => {
      if (firstFocus.current) {
        firstFocus.current = false;
        return;
      }
      reloadProfile();
      reloadOverview();
    }, [reloadProfile, reloadOverview]),
  );
  const { data: deviceData } = useApiResource(() => profileApi.getDevice(), [], { pollMs: 30000 });
  const device = deviceData?.device ?? null;
  const deviceTone = deviceTonePalette[device?.tone ?? 'offline'];

  const name = profile?.name || '—';
  const phone = profile?.phone || '—';
  const employeeId = profile?.employeeId ?? profile?.id ?? null;
  const status = profile?.status || '—';
  const memberSince = profile?.memberSince || '—';
  const initials = initialsFromName(profile?.name);
  const layout = useLayout();
  const wide = layout.columns >= 2;
  const menuBasis = layout.columns >= 3 ? '31%' : '48%';

  return (
    <Screen scroll contentStyle={styles.content}>
      <OfflineBanner />
      <View style={[styles.pad, { paddingHorizontal: layout.horizontalPadding }]}>
        <Text style={[styles.title, weight(800)]}>Profile</Text>

        {loading && !profile && <Skeleton height={160} style={styles.mb16} />}
        {error && !profile && <ErrorState title="Couldn't load profile" onRetry={refetch} />}

        <View style={wide ? styles.heroRow : undefined}>
        {profile && (
          <View style={[styles.profileCard, wide && styles.heroCard]}>
            <View style={styles.profileTop}>
              <Avatar
                initials={initials}
                uri={profile?.photoUri}
                size={60}
                radius={18}
                bg="rgba(255,255,255,0.16)"
                fontSize={22}
              />
              <View style={styles.flex1}>
                <Text style={[styles.name, weight(800)]} numberOfLines={1}>
                  {name}
                </Text>
                <Text style={styles.sub} numberOfLines={1}>
                  {phone} · {employeeId ? `ID ${employeeId}` : 'Employee ID not assigned'}
                </Text>
              </View>
              <Pressable style={styles.editBtn} onPress={() => navigation.navigate('EditProfile')}>
                <Icon name="edit" size={15} color={colors.white} strokeWidth={1.8} />
                <Text style={[styles.editLabel, weight(700)]}>Edit</Text>
              </Pressable>
            </View>
            <View style={styles.statRow}>
              <View style={styles.statChip}>
                <Text style={styles.statLabel}>Account Status</Text>
                <Text style={[styles.statValue, weight(800), { color: colors.mint }]}>{status}</Text>
              </View>
              <View style={styles.statChip}>
                <Text style={styles.statLabel}>Member Since</Text>
                <Text style={[styles.statValue, weight(800)]}>{memberSince}</Text>
              </View>
            </View>
          </View>
        )}

        {deviceData && (
          <Pressable style={[styles.deviceCard, wide && styles.heroCard]} onPress={() => navigation.navigate('DeviceStatus')}>
            <View style={styles.deviceIcon}>
              <Icon name="phoneDevice" size={22} color={colors.white} strokeWidth={1.8} />
            </View>
            <View style={styles.flex1}>
              <Text style={styles.statLabel}>HSD device</Text>
              <Text style={[styles.deviceName, weight(800)]} numberOfLines={1}>
                {device ? device.id : 'Not signed in'}
              </Text>
              <Text style={styles.deviceMeta} numberOfLines={1}>
                {device
                  ? [device.battery != null ? `Battery ${device.battery}%` : null, device.lastSynced ? `Seen ${device.lastSynced}` : null]
                      .filter(Boolean)
                      .join(' · ') || device.model
                  : 'Sign in on the handheld to link it'}
              </Text>
            </View>
            <View style={[styles.devicePill, { backgroundColor: deviceTone.bg }]}>
              <View style={[styles.deviceDot, { backgroundColor: deviceTone.fg }]} />
              <Text style={[styles.devicePillText, weight(800), { color: deviceTone.fg }]}>
                {device ? device.status : 'Offline'}
              </Text>
            </View>
          </Pressable>
        )}
        </View>

        <View style={wide ? styles.menuGrid : styles.menu}>
          {profileMenu.map((m, i) => (
            <Pressable
              key={m.title}
              style={[
                wide ? styles.menuCard : styles.menuRow,
                wide && { width: menuBasis, maxWidth: menuBasis, flexBasis: menuBasis },
                !wide && i < profileMenu.length - 1 && styles.menuDivider,
              ]}
              onPress={() => {
                const screen = m.target;
                (navigation.navigate as (name: typeof screen) => void)(screen);
              }}>
              <IconChip name={m.icon as IconName} color={m.color} bg={m.bg} />
              <View style={styles.flex1}>
                <Text style={[styles.menuTitle, weight(700)]}>{m.title}</Text>
                <Text style={styles.menuSub}>{overview?.menu?.[m.key] || m.emptySub}</Text>
              </View>
              <Icon name="chevronRight" size={18} color={colors.inkDisabled} strokeWidth={2} />
            </Pressable>
          ))}
        </View>

        <OutlineButton label="Logout" icon="logout" color={colors.danger} onPress={() => setConfirmLogout(true)} style={styles.logout} />
      </View>
    </Screen>
  );
};

const styles = StyleSheet.create({
  content: { paddingBottom: 24 },
  pad: { padding: 16 },
  mb16: { marginBottom: 16 },
  flex1: { flex: 1, minWidth: 100 },
  title: { fontSize: 22, marginBottom: 16 },
  heroRow: { flexDirection: 'row', alignItems: 'stretch', gap: 16, marginBottom: 16 },
  heroCard: { flex: 1, marginBottom: 0 },
  menuGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  menuCard: {
    flexGrow: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 13,
    padding: 14,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 18,
    ...shadows.card,
  },
  profileCard: { backgroundColor: colors.inkGreen, borderRadius: 20, padding: 20, marginBottom: 16 },
  profileTop: { flexDirection: 'row', alignItems: 'center', gap: 14, marginBottom: 16, flexWrap: 'wrap' },
  name: { fontSize: 19, color: colors.white },
  sub: { fontSize: 12.5, color: 'rgba(255,255,255,0.75)' },
  editBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(255,255,255,0.16)',
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: 10,
    minHeight: 40,
  },
  editLabel: { color: colors.white, fontSize: 12.5 },
  statRow: { flexDirection: 'row', gap: 12 },
  statChip: { flex: 1, backgroundColor: 'rgba(255,255,255,0.1)', borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10 },
  statLabel: { fontSize: 10.5, color: 'rgba(255,255,255,0.7)' },
  statValue: { fontSize: 13, color: colors.white },
  deviceCard: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: colors.inkGreen, borderRadius: 18, padding: 14, marginBottom: 16 },
  deviceIcon: { width: 44, height: 44, borderRadius: 12, backgroundColor: 'rgba(255,255,255,0.14)', alignItems: 'center', justifyContent: 'center' },
  deviceName: { fontSize: 15, color: colors.white },
  deviceMeta: { fontSize: 11.5, color: 'rgba(255,255,255,0.7)' },
  devicePill: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8 },
  deviceDot: { width: 6, height: 6, borderRadius: 3 },
  devicePillText: { fontSize: 11 },
  menu: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: 18, overflow: 'hidden', ...shadows.card },
  menuRow: { flexDirection: 'row', alignItems: 'center', gap: 13, padding: 14 },
  menuDivider: { borderBottomWidth: 1, borderBottomColor: colors.borderHair },
  menuTitle: { fontSize: 14.5, color: colors.ink },
  menuSub: { fontSize: 12, color: colors.inkMuted },
  logout: { marginTop: 16, borderColor: colors.dangerBorder },
});
