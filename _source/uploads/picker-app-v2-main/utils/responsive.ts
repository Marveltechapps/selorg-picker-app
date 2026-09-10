/**
 * Responsive layout helpers for phones, foldables, and tablets.
 * Helpers bound via useResponsive() recompute on rotation / resize.
 */

import { useMemo } from "react";
import { Dimensions, useWindowDimensions } from "react-native";

/** Design baseline (iPhone 14 Pro logical width) */
export const BASE_WIDTH = 393;
export const BASE_HEIGHT = 852;

export const BREAKPOINTS = {
  smallPhone: 375,
  phone: 430,
  largePhone: 500,
  tablet: 768,
  largeTablet: 1024,
} as const;

function liveWidth(): number {
  return Dimensions.get("window").width;
}

function liveHeight(): number {
  return Dimensions.get("window").height;
}

export function scale(size: number, width?: number): number {
  const w = width ?? liveWidth();
  const raw = (w / BASE_WIDTH) * size;
  if (w >= BREAKPOINTS.largeTablet) return size * 1.3;
  if (w >= BREAKPOINTS.tablet) return size * 1.15;
  return raw;
}

export function verticalScale(size: number, height?: number): number {
  const h = height ?? liveHeight();
  const raw = (h / BASE_HEIGHT) * size;
  if (h >= 1100) return size * 1.2;
  if (h >= 900) return size * 1.1;
  return raw;
}

export function moderateScale(size: number, factor = 0.5, width?: number): number {
  return size + (scale(size, width) - size) * factor;
}

export function scaleFont(size: number, width?: number, min?: number, max?: number): number {
  const w = width ?? liveWidth();
  let scaled = moderateScale(size, 0.35, w);
  if (w >= BREAKPOINTS.largeTablet) scaled = size * 1.12;
  else if (w >= BREAKPOINTS.tablet) scaled = size * 1.06;
  if (min !== undefined && scaled < min) scaled = min;
  if (max !== undefined && scaled > max) scaled = max;
  return Math.min(scaled, max ?? size * 1.2);
}

export function wp(percentage: number, width?: number): number {
  return ((width ?? liveWidth()) * percentage) / 100;
}

export function hp(percentage: number, height?: number): number {
  return ((height ?? liveHeight()) * percentage) / 100;
}

/**
 * Centered content band width — never exceeds available width after horizontal padding.
 * Fixes the prior Math.max(..., 320) overflow on narrow phones.
 */
export function getContentWidth(
  screenWidth: number,
  options?: { horizontalPadding?: number; maxWidth?: number }
): number {
  const pad = options?.horizontalPadding ?? 16;
  const maxWidth = options?.maxWidth ?? (screenWidth >= BREAKPOINTS.tablet ? 480 : 420);
  const available = Math.max(0, screenWidth - pad * 2);
  return Math.min(available, maxWidth);
}

/** Symmetric horizontal page padding that scales gently by device class. */
export function getHorizontalPadding(screenWidth: number): number {
  if (screenWidth >= BREAKPOINTS.largeTablet) return 48;
  if (screenWidth >= BREAKPOINTS.tablet) return 32;
  if (screenWidth < BREAKPOINTS.smallPhone) return 16;
  return 20;
}

export function useResponsive() {
  const { width, height } = useWindowDimensions();

  return useMemo(() => {
    const landscape = width > height;
    const tablet = width >= BREAKPOINTS.tablet || (landscape && Math.min(width, height) >= 600);
    return {
      width,
      height,
      isTablet: tablet,
      isLargeTablet: width >= BREAKPOINTS.largeTablet,
      isSmallScreen: width < BREAKPOINTS.smallPhone,
      isLandscape: landscape,
      scale: (size: number) => scale(size, width),
      verticalScale: (size: number) => verticalScale(size, height),
      moderateScale: (size: number, factor?: number) => moderateScale(size, factor, width),
      scaleFont: (size: number, min?: number, max?: number) => scaleFont(size, width, min, max),
      wp: (pct: number) => wp(pct, width),
      hp: (pct: number) => hp(pct, height),
      spacing: (size: number) => moderateScale(size, 0.5, width),
      horizontalPadding: getHorizontalPadding(width),
      contentWidth: (maxWidth?: number) =>
        getContentWidth(width, {
          horizontalPadding: getHorizontalPadding(width),
          maxWidth,
        }),
    };
  }, [width, height]);
}
