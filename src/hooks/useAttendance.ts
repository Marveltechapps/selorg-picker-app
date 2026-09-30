import { useEffect, useRef, useState } from 'react';
import { useStore } from '../store/AppStore';
import { useApiResource } from './useApiResource';
import { useLiveRefresh } from './useLiveRefresh';
import { attendanceApi } from '../services/api/attendanceApi';
import { formatElapsed } from '../utils/formatters';
import type { AttendanceTab } from '../types';

export function useAttendance() {
  const { state, dispatch } = useStore();
  const resource = useApiResource(() => attendanceApi.getSummary());
  useLiveRefresh(resource.reload);

  // Hours worked counts on from the server's figure while on duty; every
  // refresh re-anchors it, and it stops once the backend reports a checkout.
  const present = resource.data?.present;
  const receivedAt = useRef(Date.now());
  useEffect(() => {
    receivedAt.current = Date.now();
  }, [resource.data]);

  const ticking = present?.state === 'on_duty';
  const [, setNow] = useState(0);
  useEffect(() => {
    if (!ticking) return undefined;
    const id = setInterval(() => setNow(n => n + 1), 1000);
    return () => clearInterval(id);
  }, [ticking]);

  const liveHours = present
    ? ticking
      ? formatElapsed((present.workedSeconds ?? 0) + Math.floor((Date.now() - receivedAt.current) / 1000))
      : present.hoursToday
    : undefined;

  return {
    ...resource,
    tab: state.attendance.tab,
    setTab: (tab: AttendanceTab) => dispatch({ type: 'attendance/setTab', tab }),
    liveHours,
    dataState: state.ui.dataState,
  };
}
