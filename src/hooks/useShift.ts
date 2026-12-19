import { useCallback, useRef, useState } from 'react';
import { Alert } from 'react-native';
import { useStore } from '../store/AppStore';
import { formatElapsed } from '../utils/formatters';
import { shiftApi } from '../services/api/shiftApi';
import { ApiError, isApiError } from '../services/api/client';
import {
  acquireLocation,
  getCurrentCoords,
  openAppSettings,
  openLocationSettings,
  type AcquireOptions,
} from '../services/location/locationService';
import { isStaleShiftError, shiftErrorMessage } from '../utils/shiftErrors';
import {
  LOCATION_MESSAGES,
  failureMessage,
  failurePresence,
  isFreshFix,
  presenceFromStatus,
  type DeviceFix,
  type LocationFailure,
  type PresenceKind,
} from '../utils/locationFix';
import type { BreakStatusDto, ShiftReadinessDto } from '../types/api';
import type { ShiftStep } from '../types';
import type { ShiftBreak } from '../store/state';

export function breakFromDto(dto: BreakStatusDto): ShiftBreak {
  return { onBreak: dto.onBreak, allowance: dto.allowanceSeconds, used: dto.totalSeconds ?? dto.usedSeconds };
}

/** A fix older than this is re-acquired before the start request. */
const START_FIX_MAX_AGE_MS = 45_000;
const PASSIVE_ACQUIRE: AcquireOptions = { request: false, settleMs: 4000, deadlineMs: 12000 };
function isNetworkError(e: unknown): boolean {
  return isApiError(e) && (e.appCode === 'NETWORK_UNAVAILABLE' || e.appCode === 'TIMEOUT');
}

const PRESENCE_BY_CODE: Record<string, PresenceKind> = {
  OUTSIDE_GEOFENCE: 'off_site',
  GPS_ACCURACY_LOW: 'poor_accuracy',
  LOCATION_REQUIRED: 'unavailable',
  HUB_LOCATION_MISSING: 'hub_unconfigured',
};

export function useShift() {
  const { state, dispatch } = useStore();
  const { shift } = state;
  const busyRef = useRef(false);
  const [busy, setBusy] = useState(false);

  const runBusy = useCallback(async (fn: () => Promise<void>) => {
    if (busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    try {
      await fn();
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  }, []);

  const toast = useCallback((value: string | null) => dispatch({ type: 'ui/setToast', value }), [dispatch]);

  const reportFailure = useCallback((reason: LocationFailure) => {
    dispatch({ type: 'shift/setPresence', value: { kind: failurePresence(reason), checkedAt: Date.now() } });
    if (reason === 'gps_off') {
      toast(null);
      Alert.alert('Location is off', LOCATION_MESSAGES.gpsOff, [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Turn on', onPress: () => { openLocationSettings().catch(() => undefined); } },
      ]);
      return;
    }
    if (reason === 'permission_denied' || reason === 'permission_blocked') {
      toast(null);
      Alert.alert('Location permission', failureMessage(reason), [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Open Settings', onPress: () => { openAppSettings().catch(() => undefined); } },
      ]);
      return;
    }
    if (reason === 'unavailable') {
      toast(null);
      Alert.alert('Location unavailable', LOCATION_MESSAGES.unavailable, [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Location settings', onPress: () => { openLocationSettings().catch(() => undefined); } },
      ]);
      return;
    }
    toast(failureMessage(reason));
  }, [dispatch, toast]);

  const applyReadiness = useCallback((fix: DeviceFix, readiness: ShiftReadinessDto) => {
    dispatch({
      type: 'shift/setPresence',
      value: {
        kind: presenceFromStatus(readiness.locationStatus, readiness.onSite),
        fix,
        distanceM: readiness.distanceM ?? null,
        radiusM: readiness.geofenceM ?? null,
        hub: readiness.hub ?? null,
        checkedAt: Date.now(),
      },
    });
  }, [dispatch]);

  /** Location + readiness check, then opens the on-site confirmation sheet whose "Start work" starts `shiftId` (or today's booking). */
  const beginStart = useCallback(async (shiftId: string | null) => {
    await runBusy(async () => {
      dispatch({ type: 'shift/setTarget', shiftId });
      dispatch({ type: 'shift/setPresence', value: { kind: 'locating' } });
      toast(LOCATION_MESSAGES.locating);
      try {
        const located = await acquireLocation({ request: true });
        if (!located.ok) {
          reportFailure(located.reason);
          return;
        }
        const { fix } = located;
        const readiness = await shiftApi.readiness({
          lat: fix.latitude,
          lng: fix.longitude,
          accuracyM: Math.round(fix.accuracyM),
          shiftId: shiftId ?? undefined,
        });
        applyReadiness(fix, readiness);
        if (!readiness.ready) {
          if (readiness.locationStatus === 'poor_accuracy') {
            toast(null);
            if (!fix.precise) {
              Alert.alert('Precise location needed', LOCATION_MESSAGES.approximateOnly, [
                { text: 'Cancel', style: 'cancel' },
                { text: 'Open Settings', onPress: () => { openAppSettings().catch(() => undefined); } },
              ]);
            } else {
              toast(LOCATION_MESSAGES.poorAccuracy);
            }
            return;
          }
          if (readiness.locationStatus === 'no_location') {
            reportFailure('gps_off');
            return;
          }
          toast(readiness.blockers?.[0] || 'Unable to start this shift. Please refresh and try again.');
          return;
        }
        toast(null);
        dispatch({ type: 'shift/setStep', step: 'location' });
      } catch (e) {
        dispatch({ type: 'shift/setPresence', value: { kind: 'unknown' } });
        toast(shiftErrorMessage(e, 'start'));
      }
    });
  }, [dispatch, runBusy, toast, reportFailure, applyReadiness]);

  const startShift = useCallback(() => beginStart(null), [beginStart]);
  const startShiftFor = useCallback((shiftId: string) => beginStart(shiftId), [beginStart]);

  /**
   * Passive on-site check for the Home card. Never prompts for permission; the
   * explicit Start My Shift tap does that.
   */
  const refreshPresence = useCallback(async () => {
    if (busyRef.current) return;
    const located = await acquireLocation(PASSIVE_ACQUIRE);
    if (busyRef.current) return;
    if (!located.ok) {
      dispatch({ type: 'shift/setPresence', value: { kind: failurePresence(located.reason), checkedAt: Date.now() } });
      return;
    }
    try {
      const readiness = await shiftApi.readiness({
        lat: located.fix.latitude,
        lng: located.fix.longitude,
        accuracyM: Math.round(located.fix.accuracyM),
      });
      applyReadiness(located.fix, readiness);
    } catch {
      dispatch({ type: 'shift/setPresence', value: { fix: located.fix, checkedAt: Date.now() } });
    }
  }, [dispatch, applyReadiness]);

  const startWork = useCallback(async () => {
    await runBusy(async () => {
      try {
        let fix = shift.presence.fix;
        if (!fix || !isFreshFix(fix, Date.now(), START_FIX_MAX_AGE_MS)) {
          toast(LOCATION_MESSAGES.locating);
          const located = await acquireLocation({ request: true });
          if (!located.ok) {
            reportFailure(located.reason);
            return;
          }
          fix = located.fix;
          dispatch({ type: 'shift/setPresence', value: { fix } });
          toast(null);
        }
        await shiftApi.start({
          shiftId: shift.targetShiftId ?? undefined,
          latitude: fix.latitude,
          longitude: fix.longitude,
          accuracyM: Math.round(fix.accuracyM),
          mocked: fix.mocked,
        });
        dispatch({ type: 'shift/setPresence', value: { kind: 'on_site', checkedAt: Date.now() } });
        dispatch({ type: 'shift/startWork' });
      } catch (e) {
        const geofenceKind = isApiError(e) ? PRESENCE_BY_CODE[e.appCode || ''] : undefined;
        if (geofenceKind) {
          // Force a fresh fix on the next attempt (the picker may have moved).
          dispatch({ type: 'shift/setPresence', value: { fix: null, kind: geofenceKind } });
        }
        // Retrying cannot fix a too-early / expired / missing booking, so close the sheet for those.
        if (isStaleShiftError(e)) dispatch({ type: 'shift/setStep', step: 'none' });
        // The request may have reached the server before the connection dropped: re-read its state.
        if (isNetworkError(e) || isStaleShiftError(e)) dispatch({ type: 'shift/resync' });
        toast(shiftErrorMessage(e, 'start'));
      }
    });
  }, [dispatch, runBusy, toast, reportFailure, shift.presence.fix, shift.targetShiftId]);

  const checkout = useCallback(async () => {
    await runBusy(async () => {
      try {
        const coords = await getCurrentCoords();
        await shiftApi.end(
          coords
            ? { latitude: coords.latitude, longitude: coords.longitude }
            : undefined,
        );
        dispatch({ type: 'shift/checkout' });
      } catch (e) {
        if (isApiError(e) && e.appCode === 'SHIFT_NOT_STARTED') {
          // Already closed on the server (automatic checkout at shift end, or an earlier attempt).
          dispatch({ type: 'shift/checkout' });
          toast('Your shift has already ended');
          return;
        }
        if (isNetworkError(e)) dispatch({ type: 'shift/resync' });
        toast(e instanceof ApiError ? e.message : 'Could not end shift');
      }
    });
  }, [dispatch, runBusy, toast]);

  const toggleBreak = useCallback(async () => {
    await runBusy(async () => {
      const ending = shift.brk.onBreak;
      try {
        const status = ending ? await shiftApi.endBreak() : await shiftApi.startBreak();
        dispatch({ type: 'shift/setBreak', brk: breakFromDto(status) });
        toast(ending ? 'Break ended · shift resumed' : 'Break started · shift timer paused');
      } catch (e) {
        if (isApiError(e) && e.appCode === 'BREAK_LIMIT_REACHED') {
          dispatch({ type: 'shift/setBreak', brk: { ...shift.brk, onBreak: false, used: shift.brk.allowance } });
        }
        dispatch({ type: 'shift/resync' });
        toast(e instanceof ApiError ? e.message : ending ? 'Could not end break' : 'Could not start break');
      }
    });
  }, [dispatch, runBusy, toast, shift.brk]);

  const setStep = useCallback((step: ShiftStep) => dispatch({ type: 'shift/setStep', step }), [dispatch]);
  const closeSheet = useCallback(() => dispatch({ type: 'shift/setStep', step: 'none' }), [dispatch]);

  const breakRemaining = Math.max(0, shift.brk.allowance - shift.brk.used);
  const breakOverrun = Math.max(0, shift.brk.used - shift.brk.allowance);

  return {
    ...shift,
    timer: formatElapsed(shift.elapsed),
    onBreak: shift.active && shift.brk.onBreak,
    breakRemaining,
    breakTimer: formatElapsed(breakRemaining),
    breakOverrun,
    breakOverrunTimer: formatElapsed(breakOverrun),
    canBreak: shift.active && (shift.brk.onBreak || breakRemaining > 0),
    toggleBreak,
    busy,
    setStep,
    startShift,
    startShiftFor,
    startWork,
    refreshPresence,
    checkout,
    closeSheet,
  };
}
