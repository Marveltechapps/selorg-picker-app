/**
 * Phase 6: upload-box borders and muted bars / ring tracks follow the brand.
 */
const fs = require('fs');
const path = require('path');
const { selorgProfile } = require('../profiles/selorg');
const { sodakkuProfile } = require('../profiles/sodakku');

const root = path.join(__dirname, '..', '..', '..');
const read = p => fs.readFileSync(path.join(root, p), 'utf8');

describe('Phase 6 picker tokens', () => {
  it('keep the old Selorg literals', () => {
    expect(selorgProfile.colors.dashedBorder).toBe('#9AC7A6');
    expect(selorgProfile.colors.trackMuted).toBe('#CDE7D5');
  });

  it('use existing approved Sodakku palette values', () => {
    const { dashedBorder, trackMuted, ...rest } = sodakkuProfile.colors;
    const palette = Object.values(rest);
    expect(palette).toContain(dashedBorder);
    expect(palette).toContain(trackMuted);
  });

  it.each([
    'src/components/buttons/OutlineButton.tsx',
    'src/screens/onboarding/steps/Step1Profile.tsx',
    'src/screens/onboarding/steps/Step6Kyc.tsx',
    'src/screens/onboarding/steps/Step7Face.tsx',
    'src/screens/performance/PerformanceScreen.tsx',
    'src/screens/profile/TrainingScreen.tsx',
  ])('%s has no hard-coded Selorg green left', file => {
    expect(read(file)).not.toMatch(/#(9AC7A6|CDE7D5)\b/i);
  });
});
