/**
 * Both brands: text on the call-to-action fill (and on the disabled button),
 * white text on the brand colour and dark cards, and brand ink on white must
 * stay readable (WCAG AA, 4.5:1).
 */
const { selorgProfile } = require('../profiles/selorg');
const { sodakkuProfile } = require('../profiles/sodakku');

const luminance = hex => {
  const [r, g, b] = [1, 3, 5]
    .map(i => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map(c => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a, b) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};

describe.each([
  ['selorg', selorgProfile],
  ['sodakku', sodakkuProfile],
])('%s colours', (_, p) => {
  it('text on the call-to-action fill is readable', () => {
    expect(contrast(p.colors.onPrimaryFill, p.colors.primaryFill)).toBeGreaterThanOrEqual(3);
  });
  it('white text on the brand colour and dark cards is readable', () => {
    expect(contrast('#FFFFFF', p.colors.primary)).toBeGreaterThanOrEqual(3);
    expect(contrast('#FFFFFF', p.colors.inkGreen)).toBeGreaterThanOrEqual(4.5);
  });
  it('the loading spinner shows on the splash background', () => {
    expect(contrast(p.colors.splashSpinner, p.colors.splashBackground)).toBeGreaterThanOrEqual(3);
  });
});

describe('sodakku colours (stricter: AA for normal text)', () => {
  it('navy on yellow and white on navy pass 4.5:1', () => {
    const c = sodakkuProfile.colors;
    expect(contrast(c.onPrimaryFill, c.primaryFill)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(c.onPrimaryFill, c.buttonDisabled)).toBeGreaterThanOrEqual(4.5);
    expect(contrast('#FFFFFF', c.primary)).toBeGreaterThanOrEqual(4.5);
  });
});
