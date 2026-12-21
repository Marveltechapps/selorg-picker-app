import React, { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Screen } from '../../components/common/Screen';
import { AppHeader } from '../../components/common/AppHeader';
import { OfflineBanner } from '../../components/common/OfflineBanner';
import { hubChangeApi, type HubChangeStatus, type HubOption } from '../../services/api/hubChangeApi';
import { isApiError } from '../../services/api/client';
import { colors, weight, shadows } from '../../theme';

export const HubChangeScreen: React.FC = () => {
  const [status, setStatus] = useState<HubChangeStatus | null>(null);
  const [hubs, setHubs] = useState<HubOption[]>([]);
  const [hubId, setHubId] = useState('');
  const [reason, setReason] = useState('');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [sent, setSent] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [mine, list] = await Promise.all([hubChangeApi.get(), hubChangeApi.hubs()]);
      setStatus(mine);
      if (mine.request?.status === 'pending') setHubId(mine.request.toHubKey);
      setHubs(
        (Array.isArray(list) ? list : []).flatMap((hub) => {
          const id = String(hub.id || '').trim();
          if (!id) return [];
          return [{ id, name: hub.name || id, address: hub.address || null }];
        }),
      );
    } catch (err) {
      setError(isApiError(err) ? err.message : "Couldn't load hub options.");
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  const pending = status?.request?.status === 'pending' ? status.request : null;
  const rejected = status?.request?.status === 'rejected' ? status.request : null;

  async function submit() {
    setError('');
    setSent('');
    if (!hubId) {
      setError('Choose a hub.');
      return;
    }
    if (reason.trim().length < 5) {
      setError('Tell us why you want to move, in at least 5 characters.');
      return;
    }
    setBusy(true);
    try {
      const next = await hubChangeApi.requestChange(hubId, reason.trim());
      setStatus(next);
      setSent('Request sent. Your hub stays the same until it is approved.');
      setReason('');
    } catch (err) {
      setError(isApiError(err) ? err.message : "Couldn't send the request.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen scroll edges={['top', 'bottom']}>
      <AppHeader title="Change hub" />
      <OfflineBanner />
      <View style={styles.body}>
        {loading ? (
          <ActivityIndicator style={styles.loader} color={colors.primary} />
        ) : (
          <View style={styles.stack}>
            <Text style={[styles.current, weight(800)]}>
              Current hub: {status?.current.name || 'Not assigned'}
            </Text>

            {status?.notice ? (
              <View style={styles.changed}>
                <Text style={[styles.cardTitle, weight(800)]}>Hub changed</Text>
                <Text style={styles.cardBody}>
                  {status.notice.fromHubName ? `${status.notice.fromHubName} → ` : ''}
                  {status.notice.toHubName}
                </Text>
              </View>
            ) : null}

            {pending ? (
              <View style={styles.pending}>
                <Text style={[styles.cardTitle, weight(800)]}>Waiting for approval</Text>
                <Text style={styles.cardBody}>
                  Move to {pending.toHubName}. {pending.reason}
                </Text>
              </View>
            ) : null}

            {rejected ? (
              <View style={styles.rejected}>
                <Text style={[styles.cardTitle, weight(800)]}>Last request was declined</Text>
                <Text style={styles.cardBody}>
                  {rejected.toHubName}
                  {rejected.decisionNote ? ` · ${rejected.decisionNote}` : ''}
                </Text>
              </View>
            ) : null}

            {!status?.locked ? (
              <Text style={styles.cardBody}>
                You can still choose your hub during signup. After approval, request a move here.
              </Text>
            ) : pending ? null : (
              <>
                <Text style={[styles.label, weight(700)]}>New hub</Text>
                {hubs
                  .filter((hub) => hub.id !== status?.current.id)
                  .map((hub) => (
                    <Pressable
                      key={hub.id}
                      onPress={() => setHubId(hub.id)}
                      style={[styles.hub, hubId === hub.id && styles.hubOn]}
                      accessibilityRole="button"
                      accessibilityState={{ selected: hubId === hub.id }}
                    >
                      <Text style={[styles.hubName, weight(800)]}>{hub.name}</Text>
                      {hub.address ? <Text style={styles.hubAddress}>{hub.address}</Text> : null}
                    </Pressable>
                  ))}

                <Text style={[styles.label, weight(700)]}>Why do you want to move?</Text>
                <TextInput
                  value={reason}
                  onChangeText={setReason}
                  placeholder="Closer to home, shift timing…"
                  placeholderTextColor={colors.inkDisabled}
                  multiline
                  maxLength={300}
                  style={styles.input}
                />

                {error ? <Text style={[styles.error, weight(700)]}>{error}</Text> : null}
                {sent ? <Text style={[styles.sent, weight(700)]}>{sent}</Text> : null}

                <Pressable
                  onPress={() => {
                    void submit();
                  }}
                  disabled={busy}
                  style={[styles.button, busy && styles.buttonBusy]}
                  accessibilityRole="button"
                  accessibilityLabel="Request hub change"
                >
                  {busy ? (
                    <ActivityIndicator color={colors.white} />
                  ) : (
                    <Text style={[styles.buttonText, weight(800)]}>Request hub change</Text>
                  )}
                </Pressable>
              </>
            )}

            {!loading && error && !status ? (
              <Text style={[styles.error, weight(700)]}>{error}</Text>
            ) : null}
          </View>
        )}
      </View>
    </Screen>
  );
};

const styles = StyleSheet.create({
  body: { paddingHorizontal: 16, paddingTop: 8, paddingBottom: 28 },
  loader: { marginTop: 40 },
  stack: { marginTop: 8, gap: 10 },
  current: { fontSize: 15, color: colors.ink },
  label: { marginTop: 8, fontSize: 13, color: colors.inkSecondary },
  hub: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 16,
    padding: 12,
    backgroundColor: colors.surface,
    ...shadows.card,
  },
  hubOn: {
    borderColor: colors.primary,
    backgroundColor: colors.primarySoftBg,
  },
  hubName: { fontSize: 14, color: colors.ink },
  hubAddress: { marginTop: 2, fontSize: 12, color: colors.inkMuted },
  input: {
    minHeight: 88,
    borderWidth: 1,
    borderColor: colors.inputBorder,
    borderRadius: 16,
    padding: 12,
    textAlignVertical: 'top',
    color: colors.ink,
    fontSize: 14,
    backgroundColor: colors.inputFill,
  },
  button: {
    marginTop: 6,
    backgroundColor: colors.primaryFill,
    borderRadius: 16,
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonBusy: { opacity: 0.7 },
  buttonText: { color: colors.onPrimaryFill, fontSize: 15 },
  error: { color: colors.danger },
  sent: { color: colors.primary },
  changed: {
    backgroundColor: colors.primarySoftBg,
    borderRadius: 16,
    padding: 12,
    gap: 4,
    borderWidth: 1,
    borderColor: colors.primaryTintBorder,
  },
  pending: {
    backgroundColor: colors.amberBg,
    borderRadius: 16,
    padding: 12,
    gap: 4,
    borderWidth: 1,
    borderColor: colors.amberBorder,
  },
  rejected: {
    backgroundColor: colors.dangerBg,
    borderRadius: 16,
    padding: 12,
    gap: 4,
    borderWidth: 1,
    borderColor: colors.dangerBorder,
  },
  cardTitle: { fontSize: 14, color: colors.ink },
  cardBody: { fontSize: 13, color: colors.inkSecondary, fontWeight: '600' },
});
