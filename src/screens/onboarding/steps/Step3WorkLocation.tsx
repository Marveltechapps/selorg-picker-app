import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { colors, weight } from '../../../theme';
import { OutlineButton } from '../../../components/buttons/OutlineButton';
import { RadioCard } from '../../../components/inputs/RadioCard';
import { useOnboarding } from '../../../hooks/useOnboarding';
import { useApiResource } from '../../../hooks/useApiResource';
import { onboardingApi } from '../../../services/api/onboardingApi';
import { mockWorkLocations } from '../../../mock/onboarding';

export const Step3WorkLocation: React.FC = () => {
  const ob = useOnboarding();
  const { data } = useApiResource(() => onboardingApi.getLocations());
  const locations = data ?? mockWorkLocations;
  return (
    <View>
      <Text style={[styles.title, weight(800)]}>Select your work location</Text>
      <Text style={styles.sub}>Nearest facilities to you.</Text>
      <OutlineButton label="Use my current location" icon="pin" onPress={ob.upload} height={46} style={styles.gpsBtn} />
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
});
