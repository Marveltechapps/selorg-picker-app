import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { colors, weight } from '../../../theme';
import { OutlineButton } from '../../../components/buttons/OutlineButton';
import { RadioCard } from '../../../components/inputs/RadioCard';
import { Skeleton } from '../../../components/feedback/Skeleton';
import { ErrorState } from '../../../components/feedback/ErrorState';
import { EmptyState } from '../../../components/feedback/EmptyState';
import { useOnboarding } from '../../../hooks/useOnboarding';
import { useApiResource } from '../../../hooks/useApiResource';
import { useStore } from '../../../store/AppStore';
import { onboardingApi } from '../../../services/api/onboardingApi';
import { getCurrentCoords, type DeviceCoords } from '../../../services/location/locationService';

export const Step3WorkLocation: React.FC = () => {
  const ob = useOnboarding();
  const { dispatch } = useStore();
  const [coords, setCoords] = useState<DeviceCoords | null>(null);
  const [locating, setLocating] = useState(false);
  const { data, loading, error, refetch } = useApiResource(
    () => onboardingApi.getLocations(coords ? { lat: coords.latitude, lng: coords.longitude } : undefined),
    [coords?.latitude, coords?.longitude],
  );
  const locations = data ?? [];

  const locateMe = async () => {
    if (locating) return;
    setLocating(true);
    try {
      const fix = await getCurrentCoords();
      if (!fix) {
        dispatch({
          type: 'ui/setToast',
          value: 'Could not get your location. Turn on GPS and allow location access.',
        });
        return;
      }
      setCoords(fix);
      dispatch({ type: 'ui/setToast', value: 'Showing facilities near you' });
    } finally {
      setLocating(false);
    }
  };

  return (
    <View>
      <Text style={[styles.title, weight(800)]}>Select your work location</Text>
      <Text style={styles.sub}>
        Finish this at the store. Location must match the store, so this step cannot be completed remotely.
      </Text>
      <OutlineButton
        label={locating ? 'Locating…' : 'Use my current location'}
        icon="pin"
        onPress={() => { void locateMe(); }}
        disabled={locating}
        height={46}
        style={styles.gpsBtn}
      />

      {loading && !data && (
        <>
          <Skeleton height={64} style={styles.mb10} />
          <Skeleton height={64} style={styles.mb10} />
          <Skeleton height={64} />
        </>
      )}

      {error && !data && <ErrorState title="Couldn't load locations" onRetry={refetch} />}

      {data && !locations.length ? (
        <EmptyState icon="pin" title="No locations nearby" subtitle="Try again or contact support" compact />
      ) : null}

      {locations.map(l => (
        <RadioCard key={l.id} title={l.title} sub={l.sub} selected={ob.location === l.id} onPress={() => ob.setLocation(l.id)} />
      ))}
    </View>
  );
};

const styles = StyleSheet.create({
  title: { fontSize: 15, marginBottom: 2 },
  sub: { fontSize: 12.5, color: colors.inkSecondary, marginBottom: 16 },
  gpsBtn: { marginBottom: 16 },
  mb10: { marginBottom: 10 },
});
