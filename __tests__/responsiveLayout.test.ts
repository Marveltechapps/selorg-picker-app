import { resolveLayout, tabBarSideInset } from '../src/hooks/useLayout';

const WINDOWS = [
  { label: '4.0in', width: 320, height: 568 },
  { label: '6.1in', width: 390, height: 844 },
  { label: '6.7in', width: 430, height: 932 },
  { label: '7in portrait', width: 600, height: 960 },
  { label: '8.7in', width: 800, height: 1280 },
  { label: '10.5in', width: 834, height: 1194 },
  { label: '12.4in landscape', width: 1180, height: 820 },
  { label: '13in landscape', width: 1366, height: 1024 },
];

describe('picker responsive layout', () => {
  it.each(WINDOWS)('$label content width fits the window', ({ width, height }) => {
    const layout = resolveLayout(width, height);
    expect(layout.contentWidth).toBeLessThanOrEqual(width);
    expect(layout.contentWidth).toBeGreaterThan(0);
    expect(layout.contentMaxWidth).toBeLessThanOrEqual(width);
  });

  it('treats a 7-inch portrait window as a tablet that still fills the pane', () => {
    const seven = resolveLayout(600, 960);
    expect(seven.isTablet).toBe(true);
    expect(seven.contentMaxWidth).toBe(600);
    expect(seven.columns).toBe(1);
  });

  it('does not mark a portrait phone as a tablet', () => {
    expect(resolveLayout(390, 844).isTablet).toBe(false);
    expect(resolveLayout(390, 844).columns).toBe(1);
    expect(resolveLayout(430, 932).contentMaxWidth).toBe(430);
  });

  it('fills a 13-inch portrait pane without opening a second column', () => {
    const portrait = resolveLayout(1032, 1376);
    expect(portrait.isTablet).toBe(true);
    expect(portrait.contentMaxWidth).toBe(1032);
    expect(portrait.contentWidth).toBe(1032 - portrait.horizontalPadding * 2);
    expect(portrait.columns).toBe(1);
    expect(portrait.horizontalPadding).toBeLessThanOrEqual(24);
    const ten = resolveLayout(834, 1194);
    expect(ten.contentMaxWidth).toBe(834);
    expect(ten.columns).toBe(1);
    const twelve = resolveLayout(1180, 820);
    expect(twelve.contentMaxWidth).toBe(1180);
    expect(twelve.columns).toBe(1);
  });

  it('fills landscape tablets and keeps a rotated phone on the phone layout', () => {
    const landscape = resolveLayout(1366, 1024);
    expect(landscape.contentMaxWidth).toBe(1366);
    expect(landscape.columns).toBe(1);
    const phoneLandscape = resolveLayout(844, 390);
    expect(phoneLandscape.isTablet).toBe(false);
    expect(phoneLandscape.columns).toBe(1);
    expect(phoneLandscape.contentMaxWidth).toBe(844);
    expect(tabBarSideInset(390)).toBe(0);
    expect(tabBarSideInset(1366)).toBe(0);
  });
});
