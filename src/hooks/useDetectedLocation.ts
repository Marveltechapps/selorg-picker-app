import { useCallback, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { useStore } from '../store/AppStore';
import { isApiError } from '../services/api/client';
import { locationApi } from '../services/api/locationApi';
import { shiftApi } from '../services/api/shiftApi';
import { openAppSettings, openLocationSettings, watchDeviceFix } from '../services/location/locationService';
import { detectedPlaceError, formatDetectedPlace, movedEnoughMeters } from '../utils/detectedPlace';
import {
  LOCATION_MESSAGES,
  failurePresence,
  presenceFromStatus,
  type DeviceFix,
  type LocationFailure,
} from '../utils/locationFix';

export type DetectedStatus = 'idle' | 'loading' | 'ready' | 'error';

export interface DetectedPlaceView {
  status: DetectedStatus;
  label: string;
  message: string | null;
  reason: LocationFailure | 'lookup' | null;
}

const initialPlace: DetectedPlaceView = { status: 'idle', label: '', message: null, reason: null };

/**
 * Home-screen GPS: request permission, watch the real device fix, and reverse-geocode
 * it when the picker moves. The label is only what the geocoder returned.
 */
export function useDetectedLocation() {
  const { dispatch } = useStore();
  const [place, setPlace] = useState<DetectedPlaceView>(initialPlace);
  const lastGeo = useRef<{ latitude: number; longitude: number } | null>(null);
  const labelRef = useRef('');
  const stopRef = useRef<(() => void) | null>(null);
  const lookupGen = useRef(0);

  const applyReadiness = useCallback(async (fix: DeviceFix, gen: number) => {
    try {
      const readiness = await shiftApi.readiness({
        lat: fix.latitude,
        lng: fix.longitude,
        accuracyM: Math.round(fix.accuracyM),
      });
      if (gen !== lookupGen.current) return;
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
    } catch {
      if (gen !== lookupGen.current) return;
      dispatch({ type: 'shift/setPresence', value: { fix, checkedAt: Date.now() } });
    }
  }, [dispatch]);

  const lookup = useCallback(async (fix: DeviceFix) => {
    // Same street does not need another reverse geocode, but the distance to the
    // dark store still has to be checked again. Refresh was keeping the old metres.
    if (!movedEnoughMeters(lastGeo.current, fix) && labelRef.current) {
      const gen = ++lookupGen.current;
      await applyReadiness(fix, gen);
      if (gen !== lookupGen.current) return;
      setPlace(prev => ({ ...prev, status: 'ready', label: labelRef.current, message: null, reason: null }));
      return;
    }
    const gen = ++lookupGen.current;
    setPlace(prev => ({ ...prev, status: 'loading', message: null, reason: null }));
    try {
      const geo = await locationApi.reverse(fix.latitude, fix.longitude);
      if (gen !== lookupGen.current) return;
      const label = formatDetectedPlace({
        street: geo.street,
        area: geo.area,
        city: geo.city,
        pincode: geo.pincode,
      });
      if (!label) {
        setPlace({
          status: 'error',
          label: '',
          message: LOCATION_MESSAGES.lookupFailed,
          reason: 'lookup',
        });
      } else {
        lastGeo.current = { latitude: fix.latitude, longitude: fix.longitude };
        labelRef.current = label;
        setPlace({ status: 'ready', label, message: null, reason: null });
      }
    } catch (error) {
      if (gen !== lookupGen.current) return;
      const lookupFailed = !isApiError(error)
        || error.status === 0
        || error.appCode === 'TIMEOUT'
        || error.appCode === 'NETWORK_UNAVAILABLE'
        || error.appCode === 'GEOCODE_UNAVAILABLE';
      setPlace({
        status: 'error',
        label: labelRef.current,
        message: lookupFailed ? LOCATION_MESSAGES.lookupFailed : LOCATION_MESSAGES.lookupFailed,
        reason: 'lookup',
      });
    }

    await applyReadiness(fix, gen);
  }, [applyReadiness, dispatch]);

  const start = useCallback(() => {
    stopRef.current?.();
    lookupGen.current += 1;
    setPlace(prev => ({ ...prev, status: 'loading', message: null, reason: null }));
    dispatch({ type: 'shift/setPresence', value: { kind: 'locating' } });
    stopRef.current = watchDeviceFix(fix => {
      void lookup(fix);
    }, reason => {
      setPlace({
        status: 'error',
        label: labelRef.current,
        message: detectedPlaceError(reason),
        reason,
      });
      dispatch({
        type: 'shift/setPresence',
        value: { kind: failurePresence(reason), checkedAt: Date.now() },
      });
    }, true);
  }, [dispatch, lookup]);

  useFocusEffect(useCallback(() => {
    start();
    const sub = AppState.addEventListener('change', next => {
      if (next === 'active') start();
    });
    return () => {
      sub.remove();
      stopRef.current?.();
      stopRef.current = null;
    };
  }, [start]));

  return {
    place,
    refresh: start,
    openSettings: openAppSettings,
    openGps: openLocationSettings,
  };
}
