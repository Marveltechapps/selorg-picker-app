import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Screen } from '../../components/common/Screen';
import { AppHeader } from '../../components/common/AppHeader';
import { PrimaryButton } from '../../components/buttons/PrimaryButton';
import { OutlineButton } from '../../components/buttons/OutlineButton';
import { StepTracker } from './steps/StepTracker';
import { Step1Profile } from './steps/Step1Profile';
import { Step2LocationType } from './steps/Step2LocationType';
import { Step3WorkLocation } from './steps/Step3WorkLocation';
import { Step4Shift } from './steps/Step4Shift';
import { Step5Training } from './steps/Step5Training';
import { Step6Kyc } from './steps/Step6Kyc';
import { Step7Face } from './steps/Step7Face';
import { Step8Bank } from './steps/Step8Bank';
import { useOnboarding } from '../../hooks/useOnboarding';

const STEP_VIEWS: Record<number, React.FC> = {
  1: Step1Profile,
  2: Step2LocationType,
  3: Step3WorkLocation,
  4: Step4Shift,
  5: Step5Training,
  6: Step6Kyc,
  7: Step7Face,
  8: Step8Bank,
};

export const OnboardingWizardScreen: React.FC = () => {
  const ob = useOnboarding();
  const StepView = STEP_VIEWS[ob.step] ?? Step1Profile;

  return (
    <Screen scroll edges={['top']}>
      <AppHeader title="Complete your profile" onBack={ob.back} flush />
      <View style={styles.body}>
        <StepTracker phase={ob.phase} />
        <StepView />
        <View style={styles.navRow}>
          <OutlineButton label={ob.backLabel} onPress={ob.back} color="#16231B" height={54} style={styles.backBtn} />
          <PrimaryButton label={ob.continueLabel} onPress={ob.next} style={styles.nextBtn} testID="ob-continue" />
        </View>
      </View>
    </Screen>
  );
};

const styles = StyleSheet.create({
  body: { padding: 22, paddingBottom: 28 },
  navRow: { flexDirection: 'row', gap: 10, marginTop: 18, alignItems: 'stretch' },
  backBtn: { paddingHorizontal: 16, flexShrink: 0 },
  nextBtn: { flex: 1 },
});
