import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, weight, shadows } from '../../../theme';
import { Icon } from '../../../components/icons/Icon';
import { Skeleton } from '../../../components/feedback/Skeleton';
import { ErrorState } from '../../../components/feedback/ErrorState';
import { EmptyState } from '../../../components/feedback/EmptyState';
import { useOnboarding } from '../../../hooks/useOnboarding';
import { useUI } from '../../../hooks/useUI';
import { useApiResource } from '../../../hooks/useApiResource';
import { onboardingApi } from '../../../services/api/onboardingApi';
import { pct } from '../../../utils/formatters';

export const Step5Training: React.FC = () => {
  const ob = useOnboarding();
  const { openVideo } = useUI();
  const { data, loading, error, refetch } = useApiResource(() => onboardingApi.getTraining());
  const modules = data ?? [];
  const doneCount = ob.trainDone.filter(Boolean).length;
  const total = modules.length;

  return (
    <View>
      {loading && !data && (
        <>
          <Skeleton height={84} style={styles.mb16} />
          <Skeleton height={64} style={styles.mb10} />
          <Skeleton height={64} />
        </>
      )}

      {error && !data && <ErrorState title="Couldn't load training" onRetry={refetch} />}

      {data && (
        <>
          <View style={styles.banner}>
            <View style={styles.bannerIcon}>
              <Icon name="book" size={26} color={colors.white} strokeWidth={1.8} />
            </View>
            <View>
              <Text style={[styles.bannerTitle, weight(800)]}>Complete all modules</Text>
              <Text style={styles.bannerSub}>
                {doneCount} of {total} done · {pct(doneCount, total)}
              </Text>
            </View>
          </View>

          {!modules.length ? (
            <EmptyState icon="book" title="No training modules" subtitle="Modules will appear here when available" compact />
          ) : (
            modules.map((m, i) => {
              const done = ob.trainDone[i];
              const label = m.name || m.title || 'Training module';
              return (
                <View key={m.videoId || label} style={[styles.row, { borderColor: done ? colors.primaryTintBorder : colors.border }]}>
                  <Pressable
                    style={[styles.mark, { backgroundColor: done ? colors.primary : colors.inkGreen }]}
                    onPress={() => openVideo('ob', i, label, m.videoId)}>
                    <Icon name={done ? 'check' : 'play'} size={17} color={colors.white} strokeWidth={2.6} />
                  </Pressable>
                  <View style={styles.info}>
                    <Text style={[styles.name, weight(800)]} numberOfLines={2}>
                      {label}
                    </Text>
                    <Text style={styles.dur}>{m.dur}</Text>
                  </View>
                  <Pressable
                    style={[styles.btn, { backgroundColor: done ? colors.primarySoftBg : colors.primary }]}
                    onPress={() => openVideo('ob', i, label, m.videoId)}>
                    <Text style={[styles.btnLabel, weight(800), { color: done ? colors.primary : colors.white }]}>
                      {done ? 'Rewatch' : 'Watch'}
                    </Text>
                  </Pressable>
                </View>
              );
            })
          )}
        </>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  mb16: { marginBottom: 16 },
  mb10: { marginBottom: 10 },
  banner: { flexDirection: 'row', alignItems: 'center', gap: 14, backgroundColor: colors.primarySoftBg, borderRadius: 16, padding: 16, marginBottom: 16 },
  bannerIcon: { width: 52, height: 52, borderRadius: 14, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  bannerTitle: { fontSize: 15, color: colors.primaryDeep },
  bannerSub: { fontSize: 12.5, color: colors.primaryDark },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 13,
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderRadius: 14,
    padding: 14,
    marginBottom: 10,
    ...shadows.card,
  },
  mark: { width: 44, height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  info: { flex: 1, minWidth: 120 },
  name: { fontSize: 14 },
  dur: { fontSize: 12, color: colors.inkMuted },
  btn: { borderRadius: 10, paddingHorizontal: 14, paddingVertical: 10, minHeight: 40, justifyContent: 'center' },
  btnLabel: { fontSize: 12.5 },
});
