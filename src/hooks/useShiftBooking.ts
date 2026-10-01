import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { useStore } from '../store/AppStore';
import { useShift } from './useShift';
import { shiftApi } from '../services/api/shiftApi';
import { profileApi } from '../services/api/profileApi';
import { shiftErrorMessage } from '../utils/shiftErrors';
import { nextShiftBoundaryMs, serverClockOffset } from '../utils/shiftState';
import { LIVE_REFRESH_MS } from './useLiveRefresh';
import type { Picker } from '../types';
import type { ShiftSlotDto } from '../types/api';

/** Re-read this long after a boundary so the server clock is surely past it. */
const BOUNDARY_MARGIN_MS = 1000;

/**
 * Attendance → Shift data: the authenticated picker's identity, the Picker-role
 * slots of their assigned dark store (resolved by the backend from the session),
 * booking and Start My Shift. Everything is re-read from the backend on focus,
 * app resume, booking and shift start, so a restart recovers the real state.
 */
export function useShiftBooking() {
  const { state, dispatch } = useStore();
  const shift = useShift();
  const [slots, setSlots] = useState<ShiftSlotDto[] | null>(null);
  const [identity, setIdentity] = useState<Picker | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notPicker, setNotPicker] = useState(false);
  const [bookingId, setBookingId] = useState<string | null>(null);
  const [offsetMs, setOffsetMs] = useState(0);
  const requestSeq = useRef(0);
  const hasData = useRef(false);

  const load = useCallback(async (mode: 'initial' | 'silent' | 'pull' = 'silent') => {
    const seq = ++requestSeq.current;
    if (mode === 'pull') setRefreshing(true);
    else if (mode === 'initial' || !hasData.current) setLoading(true);
    try {
      const profile = await profileApi.getProfile();
      if (seq !== requestSeq.current) return;
      setIdentity(profile);
      if (profile.workforceRole === 'rider') {
        setNotPicker(true);
        setSlots([]);
        setError(null);
        return;
      }
      setNotPicker(false);
      const list = await shiftApi.listAvailable({ view: 'upcoming' });
      const receivedAt = Date.now();
      if (seq !== requestSeq.current) return;
      const items = Array.isArray(list) ? list.filter(s => s.workforceRole !== 'rider') : [];
      if (items[0]?.serverNow) setOffsetMs(serverClockOffset(items[0].serverNow, receivedAt));
      setSlots(items);
      setError(null);
      hasData.current = true;
    } catch (e) {
      if (seq !== requestSeq.current) return;
      setError(shiftErrorMessage(e, 'load'));
    } finally {
      if (seq === requestSeq.current) {
        setLoading(false);
        setRefreshing(false);
      }
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      load(hasData.current ? 'silent' : 'initial');
    }, [load]),
  );

  useEffect(() => {
    const sub = AppState.addEventListener('change', next => {
      if (next === 'active') load('silent');
    });
    return () => sub.remove();
  }, [load]);

  // A start / checkout from the verification sheet or Home changes backend state.
  const firstNonce = useRef(state.shift.syncNonce);
  useEffect(() => {
    if (state.shift.syncNonce !== firstNonce.current) load('silent');
  }, [state.shift.syncNonce, load]);

  useEffect(() => {
    const refresh = setInterval(() => {
      if (AppState.currentState === 'active') load('silent');
    }, LIVE_REFRESH_MS);
    return () => clearInterval(refresh);
  }, [load]);

  // Re-read the backend right after the next start / end instant so Booked → Active
  // shows on time. The response decides the state; if it still says Booked, the new
  // slots re-arm this for the corrected boundary.
  useEffect(() => {
    if (!slots?.length) return undefined;
    const serverNow = Date.now() + offsetMs;
    const boundary = nextShiftBoundaryMs(slots, serverNow);
    if (boundary == null) return undefined;
    const delay = boundary - serverNow + BOUNDARY_MARGIN_MS;
    if (delay > 2 ** 31 - 1) return undefined;
    const id = setTimeout(() => {
      if (AppState.currentState === 'active') load('silent');
    }, delay);
    return () => clearTimeout(id);
  }, [slots, offsetMs, load]);

  // Keep the shared shift flag (Home timer, hours worked) in line with the backend,
  // in both directions: a slot the server auto-completed at its end stops the timer.
  const startedSlot = useMemo(() => slots?.find(s => s.bookingState === 'started') ?? null, [slots]);
  useEffect(() => {
    if (slots === null || notPicker) return;
    const startedAt = startedSlot?.myStartedAt ? Date.parse(startedSlot.myStartedAt) : NaN;
    const elapsed = Number.isFinite(startedAt) ? (Date.now() + offsetMs - startedAt) / 1000 : 0;
    dispatch({ type: 'shift/sync', active: Boolean(startedSlot), elapsed });
  }, [slots, startedSlot, notPicker, offsetMs, dispatch]);

  const book = useCallback(async (slot: ShiftSlotDto) => {
    if (bookingId) return;
    setBookingId(slot.id);
    try {
      const res = await shiftApi.select(slot.id);
      if (res?.shift) setSlots(prev => prev?.map(s => (s.id === res.shift.id ? res.shift : s)) ?? prev);
      dispatch({ type: 'ui/setToast', value: `${slot.label} booked` });
      await load('silent');
    } catch (e) {
      dispatch({ type: 'ui/setToast', value: shiftErrorMessage(e, 'book') });
      // Full / already booked / lost response: show what the server actually holds.
      await load('silent');
    } finally {
      setBookingId(null);
    }
  }, [bookingId, dispatch, load]);

  const start = useCallback((slot: ShiftSlotDto) => shift.startShiftFor(slot.id), [shift]);

  return {
    identity,
    slots,
    loading,
    refreshing,
    error,
    notPicker,
    bookingId,
    startBusy: shift.busy,
    startingShiftId: shift.busy ? shift.targetShiftId : null,
    refresh: () => load('pull'),
    retry: () => load('initial'),
    book,
    start,
  };
}
