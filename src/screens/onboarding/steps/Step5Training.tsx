import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, weight } from '../../../theme';
import { Icon } from '../../../components/icons/Icon';
import { useOnboarding } from '../../../hooks/useOnboarding';
import { useUI } from '../../../hooks/useUI';
import { useApiResource } from '../../../hooks/useApiResource';
import { onboardingApi } from '../../../services/api/onboardingApi';
import { mockOnboardingTraining } from '../../../mock/onboarding';
import { pct } from '../../../utils/formatters';

export const Step5Training: React.FC = () => {
  const ob = useOnboarding();
  const { openVideo } = useUI();
  const { data } = useApiResource(() => onboardingApi.getTraining());
  const modules = data ?? mockOnboardingTraining;
  const doneCount = ob.trainDone.filter(Boolean).length;
  const total = modules.length;

  return (
    <View>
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

      {modules.map((m, i) => {
        const done = ob.trainDone[i];
        return (
          <View key={m.name} style={[styles.row, { borderColor: done ? colors.primaryTintBorder : colors.border }]}>
            <Pressable style={[styles.mark, { backgroundColor: done ? colors.primary : colors.inkGreen }]} onPress={() => openVideo('ob', i, m.name)}>
              <Icon name={done ? 'check' : 'play'} size={17} color={colors.white} strokeWidth={2.6} />
            </Pressable>
            <View style={styles.info}>
              <Text style={[styles.name, weight(800)]}>{m.name}</Text>
              <Text style={styles.dur}>{m.dur}</Text>
            </View>
            <Pressable
              style={[styles.btn, { backgroundColor: done ? colors.primarySoftBg : colors.primary }]}
              onPress={() => openVideo('ob', i, m.name)}>
              <Text style={[styles.btnLabel, weight(800), { color: done ? colors.primary : colors.white }]}>
                {done ? 'Rewatch' : 'Watch'}
              </Text>
            </Pressable>
          </View>
        );
      })}
    </View>
  );
};

const styles = StyleSheet.create({
  banner: { flexDirection: 'row', alignItems: 'center', gap: 14, backgroundColor: colors.primarySoftBg, borderRadius: 16, padding: 16, marginBottom: 16 },
  bannerIcon: { width: 52, height: 52, borderRadius: 14, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  bannerTitle: { fontSize: 15, color: colors.primaryDeep },
  bannerSub: { fontSize: 12.5, color: colors.primaryDark },
  row: { flexDirection: 'row', alignItems: 'center', gap: 13, backgroundColor: colors.surface, borderWidth: 1.5, borderRadius: 14, padding: 14, marginBottom: 10 },
  mark: { width: 44, height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  info: { flex: 1 },
  name: { fontSize: 14 },
  dur: { fontSize: 12, color: colors.inkMuted },
  btn: { borderRadius: 10, paddingHorizontal: 14, paddingVertical: 8 },
  btnLabel: { fontSize: 12.5 },
});
