/**
 * Responsive layout helpers — width/height driven, not device-model specific.
 * Recomputes on rotation / window resize via useWindowDimensions.
 *
 * Phones and tablets share one screen structure. A centered max-width column
 * left side gaps, and a 2–3 column reflow left the lower half of the iPad
 * empty. Pages stay the stacked mobile layout and grow with the window.
 */
import { useMemo } from 'react';
import { useWindowDimensions } from 'react-native';
import { spacing } from '../theme';

export const BREAKPOINTS = {
  compact: 360,
  phone: 430,
  largePhone: 600,
  tablet: 600,
  largeTablet: 800,
  xlTablet: 1024,
} as const;

/**
 * Kept for callers that size a single control. Do not use this as a page column.
 */
export const CONTENT_MAX_WIDTH = 560;

export type PickerLayout = ReturnType<typeof resolveLayout>;

/**
 * A window is a tablet when its shorter side is at least 600dp.
 * A phone rotated to landscape stays a phone (shorter side is still ~390).
 */
export function resolveLayout(width: number, height: number) {
  const w = Number.isFinite(width) ? Math.max(0, width) : 0;
  const h = Number.isFinite(height) ? Math.max(0, height) : 0;
  const shortest = Math.min(w, h);
  const landscape = w > h && h > 0;
  const isTablet = shortest >= BREAKPOINTS.tablet;
  const isCompact = w > 0 && w < BREAKPOINTS.compact;
  const horizontalPadding = isTablet
    ? w >= BREAKPOINTS.xlTablet
      ? spacing.xxxl
      : spacing.xxl
    : isCompact
      ? spacing.l
      : spacing.xxl;

  // Always 1. Screens branch on `columns >= 2` into a side-by-side tablet
  // layout. That is a different UI and is what left the empty bands on iPad.
  const columns = 1;

  return {
    width: w,
    height: h,
    shortest,
    isLandscape: landscape,
    isTablet,
    isLargeTablet: isTablet && (w >= BREAKPOINTS.xlTablet || h >= BREAKPOINTS.xlTablet),
    isCompact,
    horizontalPadding,
    /** Page column is the window. Safe-area and screen padding sit inside it. */
    contentMaxWidth: w,
    contentWidth: Math.max(0, w - horizontalPadding * 2),
    /** Same stack as the phone. Do not raise this to build a tablet grid. */
    columns,
    cappedSize: (preferred: number, fraction = 0.45) =>
      Math.min(preferred, Math.round(shortest * fraction)),
  };
}

/** Tab bar stays full width on phones and iPads. */
export function tabBarSideInset(_windowWidth?: number, _max = 720): number {
  return 0;
}

export function useLayout() {
  const { width, height } = useWindowDimensions();
  return useMemo(() => resolveLayout(width, height), [width, height]);
}
