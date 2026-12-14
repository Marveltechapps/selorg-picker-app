import React, { useCallback, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import type { MainTabScreenNavigation } from '../../navigation/navigationTypes';
import { hubChangeApi, type HubChangeStatus } from '../../services/api/hubChangeApi';
import { isApiError } from '../../services/api/client';
import { colors, weight } from '../../theme';

export function HubChangeBanner({ onChanged }: { onChanged?: () => void }) {
  const navigation = useNavigation<MainTabScreenNavigation<'Home'>>();
  const [status, setStatus] = useState<HubChangeStatus | null>(null);
  const [busy, setBusy] = useState(false);

  useFocusEffect(
    useCallback(() => {
      let cancelled = false;
      const run = async () => {
        try {
          const next = await hubChangeApi.get();
          if (!cancelled) setStatus(next);
        } catch {
          /* keep last known status */
        }
      };
      void run();
      const timer = setInterval(() => { void run(); }, 20000);
      return () => {
        cancelled = true;
        clearInterval(timer);
      };
    }, []),
  );

  const notice = status?.notice;
  const request = status?.request?.status === 'pending' ? status.request : null;
  if (!notice && !request) return null;

  return (
    <View style={styles.wrap}>
      {notice ? (
        <View style={styles.changed}>
          <Text style={[styles.title, weight(800)]}>Hub changed</Text>
          <Text style={styles.body}>
            {notice.fromHubName ? `${notice.fromHubName} → ` : ''}
            {notice.toHubName}. New orders come from this hub.
          </Text>
          <Pressable
            disabled={busy}
            onPress={async () => {
              setBusy(true);
              try {
                const next = await hubChangeApi.acknowledge();
                setStatus(next);
                onChanged?.();
              } catch (error) {
                if (!isApiError(error)) {
                  /* ignore */
                }
              } finally {
                setBusy(false);
              }
            }}
            style={styles.ack}
            accessibilityRole="button"
            accessibilityLabel="Confirm hub change"
          >
            {busy ? (
              <ActivityIndicator color={colors.primary} />
            ) : (
              <Text style={[styles.ackText, weight(800)]}>Got it</Text>
            )}
          </Pressable>
        </View>
      ) : null}
      {request ? (
        <Pressable
          onPress={() => navigation.navigate('HubChange')}
          style={styles.pending}
          accessibilityRole="button"
          accessibilityLabel="View hub change request"
        >
          <Text style={[styles.title, weight(800)]}>Hub change requested</Text>
          <Text style={styles.body}>Waiting for approval to move to {request.toHubName}.</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 10, marginBottom: 12 },
  changed: {
    backgroundColor: colors.primarySoftBg,
    borderRadius: 16,
    padding: 14,
    gap: 4,
    borderWidth: 1,
    borderColor: colors.primaryTintBorder,
  },
  pending: {
    backgroundColor: colors.amberBg,
    borderRadius: 16,
    padding: 14,
    gap: 4,
    borderWidth: 1,
    borderColor: colors.amberBorder,
  },
  title: { fontSize: 14, color: colors.ink },
  body: { fontSize: 13, color: colors.inkSecondary, fontWeight: '600' },
  ack: { alignSelf: 'flex-start', marginTop: 6, paddingVertical: 6 },
  ackText: { color: colors.primary, fontSize: 14 },
});
