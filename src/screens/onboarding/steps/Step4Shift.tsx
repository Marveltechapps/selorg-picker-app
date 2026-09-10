import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { colors, weight } from '../../../theme';
import { RadioCard } from '../../../components/inputs/RadioCard';
import { Skeleton } from '../../../components/feedback/Skeleton';
import { ErrorState } from '../../../components/feedback/ErrorState';
import { EmptyState } from '../../../components/feedback/EmptyState';
import { useOnboarding } from '../../../hooks/useOnboarding';
import { useApiResource } from '../../../hooks/useApiResource';
import { onboardingApi } from '../../../services/api/onboardingApi';

export const Step4Shift: React.FC = () => {
  const ob = useOnboarding();
  const { data, loading, error, refetch } = useApiResource(() => onboardingApi.getShifts());
  const shifts = data ?? [];

  return (
    <View>
      <Text style={[styles.title, weight(800)]}>Choose a shift</Text>
      <Text style={styles.sub}>Available shifts at your selected location.</Text>

      {loading && !data && (
        <>
          <Skeleton height={64} style={styles.mb10} />
          <Skeleton height={64} style={styles.mb10} />
          <Skeleton height={64} />
        </>
      )}

      {error && !data && <ErrorState title="Couldn't load shifts" onRetry={refetch} />}

      {data && !shifts.length ? (
        <EmptyState icon="clock" title="No shifts available" subtitle="Try another location or check back later" compact />
      ) : null}

      {shifts.map(s => (
        <RadioCard key={s.id} title={s.title} sub={s.sub} selected={ob.shift === s.id} onPress={() => ob.setShift(s.id)} />
      ))}
    </View>
  );
};

const styles = StyleSheet.create({
  title: { fontSize: 15, marginBottom: 2 },
  sub: { fontSize: 12.5, color: colors.inkSecondary, marginBottom: 16 },
  mb10: { marginBottom: 10 },
});
