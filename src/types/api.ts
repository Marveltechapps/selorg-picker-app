import type {
  AppNotification,
  DocItem,
  Faq,
  IconName,
  KeyValue,
  Payout,
  PerfCard,
  Picker,
  PickerStatus,
  ShiftOption,
  TrainingModule,
  WeekBar,
  WorkDay,
  WorkLocation,
} from './index';

/** Standard service envelope (unwrapped by `request`). */
export interface ApiSuccessEnvelope<T> {
  success: true;
  message: string;
  data: T;
  pagination?: PaginationMeta | null;
}

export interface PaginationMeta {
  total: number;
  page: number;
  limit: number;
  pages: number;
  hasNextPage: boolean;
  hasPrevPage: boolean;
}

export type OnboardingStateValue = 'ONBOARDING' | 'ACTIVE' | 'REJECTED' | 'BLOCKED' | 'SUSPENDED';

export type NextScreen = 'main' | 'onboarding' | 'pending_review' | 'rejected' | 'suspended';

export interface VerifyOtpResult {
  token: string;
  expiresAt?: string;
  isNewUser: boolean;
  nextScreen?: NextScreen;
  onboardingStatus?: 'ONBOARDING_REQUIRED' | 'ONBOARDING_COMPLETED';
  user?: Partial<Picker> & {
    id?: string;
    status?: string;
    role?: string;
    workforceRole?: 'picker' | 'rider' | null;
    loginMethod?: 'mobile' | 'whatsapp' | 'email' | null;
  };
}

export type ApplicationNextAction = 'bank_details' | 'enter_app';

export interface VerificationStepDto {
  key: string;
  label: string;
  status: 'Done' | 'Verifying' | 'Pending' | string;
  done: boolean;
}

export interface OnboardingStateDto {
  state: OnboardingStateValue;
  step?: number;
  completedSteps?: number[];
  submittedForReviewAt?: string | null;
  rejectionReason?: string | null;
  status?: string;
  accountStatus?: string;
  statusMessage?: string | null;
  verification?: VerificationStepDto[];
  nextAction?: ApplicationNextAction | null;
  bankDetailsComplete?: boolean;
  onboardingComplete?: boolean;
  missingSteps?: Array<{ step: string; wizardStep: number; reason: string }>;
  canEnterApp?: boolean;
  deviceCollected?: boolean;
  canReapply?: boolean;
  documents?: Array<{ type?: string; status?: string; rejectionReason?: string | null }>;
  requiredItems?: string[];
  infoRequestMessage?: string | null;
}

export interface HubDto {
  id: string;
  name?: string;
  title?: string;
  sub?: string;
  address?: string | null;
  type?: string;
  distanceKm?: number | null;
  distanceDisplay?: string | null;
  coordinates?: { latitude: number | null; longitude: number | null };
  dispatchBays?: number | null;
  isActive?: boolean;
}

export type DeviceTone = 'online' | 'idle' | 'offline';

export interface HsdSessionDto {
  linked: boolean;
  loggedIn: boolean;
  online: boolean;
  lastActiveAt: string | null;
}

export interface AssignedDeviceDto {
  device: {
    id: string;
    model: string;
    status: string;
    tone?: DeviceTone;
    assigned?: boolean;
    battery: number | null;
    lastSynced: string | null;
    hsd?: HsdSessionDto;
  } | null;
  rows: KeyValue[];
}

export interface WalletBalanceDto {
  month: string;
  netPayout: string;
  payDate: string;
  available: string;
  availableAmount: number;
  pending?: string;
  pendingAmount?: number;
  currency?: string;
  bankLabel?: string | null;
  bankVerified?: boolean;
  bankStatus?: PayoutMethodStatus;
  bankSubmittedAt?: string | null;
  bankRejectionReason?: string | null;
  upiVerified?: boolean;
  upiStatus?: PayoutMethodStatus;
  upiSubmittedAt?: string | null;
  upiRejectionReason?: string | null;
  minWithdrawal?: number;
}

/** `none` means nothing submitted yet; everything else mirrors the admin review state. */
export type PayoutMethodStatus = 'none' | 'pending' | 'verified' | 'rejected';

export type AttendancePresentState = 'on_duty' | 'on_break' | 'completed' | 'booked' | 'none';

/** Worked ÷ scheduled: < 50% ABSENT, 50% to < 80% HALF_DAY, ≥ 80% FULL_DAY. */
export type AttendanceClass = 'ABSENT' | 'HALF_DAY' | 'FULL_DAY';

export interface AttendanceSummaryDto {
  present: {
    window: string | null;
    /** Backend-derived state of today's attendance / booking. */
    state: AttendancePresentState;
    statusLabel: string;
    /** An attendance record is open, or one was punched in today (hub timezone). */
    punchedIn: boolean;
    /** Checked in and not yet checked out (manually or automatically at shift end). */
    onDuty: boolean;
    onBreak: boolean;
    punchedInOnTime: boolean;
    hoursToday: string;
    /** Worked seconds (breaks excluded) as of the response. */
    workedSeconds: number;
    pct: number;
    /** Server check-in / checkout instants (ISO). */
    checkInAt: string | null;
    checkOutAt: string | null;
    checkoutType: 'manual' | 'auto_shift_end' | null;
    /** Scheduled window of today's shift (ISO), overnight / 24h aware. */
    shiftStartAt: string | null;
    shiftEndAt: string | null;
    scheduledMinutes: number | null;
    /** Punch-in + scheduled duration (ISO); the backend auto-checks-out at this instant. */
    expectedCheckOutAt?: string | null;
    workedMinutes?: number;
    workedPercentage?: number | null;
    /** Persisted by the backend at checkout; null while on duty. */
    attendanceStatus?: AttendanceClass | null;
    attendanceStatusLabel?: string | null;
    autoCheckedOut?: boolean;
    /** Today's business-day totals across all shifts, split by the backend. */
    regularMinutes?: number;
    overtimeMinutes?: number;
    totalWorkedMinutes?: number;
    regularLabel?: string;
    overtimeLabel?: string;
    totalWorkedLabel?: string;
    shifts?: AttendanceShiftRowDto[];
  };
  detailsRows: KeyValue[];
  /** Empty `weeks` means no overtime in the month. */
  ot: {
    totalHrs: string;
    totalMinutes?: number;
    rate: string;
    totalEarnings: string;
    /** Extra minutes past the shift only count once they exceed this. */
    graceMinutes?: number;
    weeks: { week: string; range: string; hrs: string; amt: string; minutes?: number }[];
  };
  history: {
    month: string;
    /** `YYYY-MM` of the month returned. */
    monthKey?: string;
    dow: string[];
    cells: { n: string; tone: 'present' | 'half' | 'absent' | 'none' | 'empty'; selected: boolean }[];
    presentDays: number;
    halfDays: number;
    absentDays?: number;
  };
  stats: {
    presentDays: number;
    halfDays: number;
    absentDays?: number;
    otHours: number;
    regularMinutes?: number;
    overtimeMinutes?: number;
    totalWorkedMinutes?: number;
  };
}

/** One attendance record (booked shift) today. `overtime` = worked entirely past the day's regular hours. */
export interface AttendanceShiftRowDto {
  id: string;
  label: string;
  window: string | null;
  punchIn: string | null;
  punchOut: string | null;
  open: boolean;
  autoCheckedOut: boolean;
  workedMinutes: number;
  regularMinutes: number;
  overtimeMinutes: number;
  regularLabel: string;
  overtimeLabel: string;
  kind: 'regular' | 'overtime' | 'mixed';
}

/** GET /user/profile/overview — menu values are null when the backend has no record. */
export interface ProfileOverviewDto {
  profile: { id: string; name: string | null; status: string; hub: string | null; role: string | null };
  menu: Partial<Record<
    'device' | 'hub' | 'personalInfo' | 'workHistory' | 'documents' | 'bank' | 'payouts' | 'training' | 'support',
    string | null
  >>;
}

export interface WorkHistoryDto {
  month: string;
  monthKey?: string;
  summary: { present: string; overtime: string; total: string };
  rows: WorkDay[];
}

export type PerformancePeriodKey = 'today' | 'week' | 'month' | 'custom';

/** Backend-computed totals for the selected period. Null averages mean nothing to divide by. */
export interface PerformanceSummaryDto {
  hhdLinked: boolean;
  completedOrders: number;
  timedOrders: number;
  unitsPicked: number;
  totalPickSeconds: number;
  totalPickMinutes: number;
  averageCompletionSeconds: number | null;
  averageCompletionMinutes: number | null;
  /** Business-day attendance totals for the period: regular + overtime = total worked. */
  totalWorkedMinutes: number;
  regularMinutes: number;
  overtimeMinutes: number;
  ordersPerHour: number | null;
  itemsPerHour: number | null;
}

/** One completed order credited to this picker; `durationSeconds` null when the HSD recorded no pick time. */
export interface PerformanceOrderDto {
  orderId: string;
  assignedAt: string | null;
  startedAt: string | null;
  completedAt: string;
  completedLabel: string | null;
  durationSeconds: number | null;
  durationLabel: string;
  units: number;
}

export interface PerformanceDto {
  period?: { key: PerformancePeriodKey; label: string; from: string; to: string };
  summary?: PerformanceSummaryDto;
  completedOrderList?: PerformanceOrderDto[];
  completedOrderListTruncated?: boolean;
  cards: PerfCard[];
  todaysEarnings: string;
  todaysEarningsAmount?: number;
  hub: string | null;
  weekBars: WeekBar[];
  weekTotalMinutes?: number;
  weekTotalLabel?: string | null;
  home?: HomePerformanceDto;
}

/** `accuracy` / `rank` / `speedLabel` are null until the picker has HSD scans / timed picks. */
export interface HomePerformanceDto {
  rank: string | null;
  accuracy: number | null;
  speedLabel: string | null;
  speedPct: number;
  completedToday?: number;
}

export interface HomeSummaryDto {
  /** `id` is the Employee ID from the workforce record; null until one is assigned. */
  picker: { id: string | null; name: string | null; initials: string | null; role: string | null };
  hub: {
    name: string | null;
    address: string | null;
    accuracy: string | null;
    onSite: boolean;
  };
  shift: {
    window: string | null;
    /** Checked in (booking STARTED). */
    active: boolean;
    /** Today's booking status from server time; older backends omit it. */
    status?: PickerShiftStatus | 'NONE';
    shiftId?: string | null;
    startAt?: string | null;
    startedAt: string | null;
    /** Worked seconds since check-in, excluding breaks. */
    elapsedSeconds: number;
    onBreak: boolean;
    /** Older backends omit it. */
    break?: BreakStatusDto;
    /** When Start My Shift unlocks for today's booking (shift start, server clock). */
    startOpensAt?: string | null;
    startOpensDisplay?: string | null;
    endAt?: string | null;
    serverNow?: string;
  };
  balance: { available: string; pending: string; availableAmount: number };
  /** `count` / `completedToday`: this picker's HSD orders completed today. `pending`: hub pick queue. */
  orders: {
    count: number;
    completedToday?: number;
    pending: number;
    hubOpen?: number;
    syncedLabel: string | null;
    progress: number;
  };
  metrics: { todaysEarnings: string | null; incentivesToday: string | null };
  performance: HomePerformanceDto;
  device: { collected: boolean; id: string | null; copy: string | null };
  unreadNotifications: number;
}

/** Caller-centric slot state computed by selorg-service (`bookingState`). */
export type ShiftBookingState = 'available' | 'full' | 'booked' | 'started' | 'completed' | 'expired' | 'closed';

/**
 * The picker's own booking, computed by selorg-service from server time:
 * BOOKED (start not reached) → ACTIVE (start reached, Start My Shift unlocked)
 * → STARTED (checked in) → COMPLETED. EXPIRED = ended without a check-in.
 */
export type PickerShiftStatus = 'BOOKED' | 'ACTIVE' | 'STARTED' | 'COMPLETED' | 'EXPIRED';

/** GET /shifts/available item. All times are pre-formatted in the hub timezone by the backend. */
export interface ShiftSlotDto {
  id: string;
  label: string;
  date: string;
  dateDisplay: string;
  startTime: string;
  endTime: string;
  timeDisplay: string;
  endDisplay: string | null;
  startAt: string | null;
  endAt: string | null;
  durationMinutes: number | null;
  isOvernight: boolean;
  breakMinutes: number;
  capacity: number;
  bookedCount: number;
  remainingSlots: number;
  hubId: string | null;
  hubName: string | null;
  workforceRole: 'picker' | 'rider' | null;
  bookingState: ShiftBookingState;
  /** Null when the slot is not booked by the caller; older backends omit it. */
  shiftStatus?: PickerShiftStatus | null;
  myStatus: 'ASSIGNED' | 'STARTED' | 'COMPLETED' | null;
  myStartedAt: string | null;
  myStartedAtDisplay: string | null;
  startOpensAt: string | null;
  startOpensDisplay: string | null;
  canBook: boolean;
  canStart: boolean;
  serverNow: string;
  timezone: string;
}

export interface ShiftBookingResultDto {
  assignmentId: string;
  shift: ShiftSlotDto;
}

/** Break allowance of the running shift; all durations in seconds. */
export interface BreakStatusDto {
  onBreak: boolean;
  allowanceSeconds: number;
  /** All break time, including overrun. */
  totalSeconds: number;
  /** Break time within the allowance (counts as shift time). */
  usedSeconds: number;
  remainingSeconds: number;
  /** Break time past the allowance (not counted as shift time). */
  overrunSeconds: number;
  currentBreakStartedAt: string | null;
  breaksTaken: number;
}

export interface ShiftReadinessDto {
  ready: boolean;
  accuracyM: number;
  onSite: boolean;
  distanceM?: number | null;
  geofenceM?: number;
  maxAccuracyM?: number;
  locationStatus?: import('../utils/locationFix').GeofenceStatus;
  locationMessage?: string | null;
  hub?: string | null;
  blockers?: string[];
  shiftId?: string | null;
  startOpensAt?: string | null;
  startOpensDisplay?: string | null;
  shiftStatus?: PickerShiftStatus | null;
  serverNow?: string;
}

export interface BankAccountDto {
  id: string;
  accountHolderName: string;
  bankName: string | null;
  accountNumberMasked: string;
  ifscCode: string;
  branchName?: string | null;
  isVerified: boolean;
  isPrimary: boolean;
  verificationStatus?: PayoutMethodStatus;
  rejectionReason?: string | null;
  submittedAt?: string | null;
  reviewedAt?: string | null;
  label: string;
}

export interface TrainingModuleDto extends TrainingModule {
  videoId?: string;
  url?: string | null;
  title?: string;
  thumbnailUrl?: string | null;
  durationSeconds?: number | null;
}

export interface ChatThreadDto {
  conversationId: string;
  status: string;
  agentOnline: boolean;
  messages: {
    id: string;
    me: boolean;
    text: string;
    senderName?: string | null;
    createdAt: string;
    readAt?: string | null;
  }[];
  unreadCount: number;
}

export interface PreferencesDto {
  pushNotifications: boolean;
  locationSharing: boolean;
  orderSoundAlerts: boolean;
  language: string;
  shiftReminders?: boolean;
  payoutAlerts?: boolean;
  incentiveUpdates?: boolean;
  push?: boolean;
  shiftRem?: boolean;
  payout?: boolean;
  incentive?: boolean;
  sound?: boolean;
  updatedAt?: string;
}

/** KYC document types accepted by `POST /documents`. */
export type KycDocumentType = 'aadhar' | 'pan' | 'dl' | 'rc' | 'ins';
export type KycDocumentSide = 'front' | 'back';

export interface DocumentDto {
  _id?: string;
  id?: string;
  type: string;
  side?: KycDocumentSide | null;
  /** Data URI or remote URL — prefer Base64-backed data URI from API. */
  url?: string;
  base64?: string;
  mimeType?: string;
  fileName?: string;
  status: string;
  documentNumber?: string;
  rejectionReason?: string | null;
  reviewedAt?: string | null;
  createdAt?: string;
  uploadedAt?: string;
}

export type {
  AppNotification,
  DocItem,
  Faq,
  IconName,
  KeyValue,
  Payout,
  PerfCard,
  Picker,
  PickerStatus,
  ShiftOption,
  TrainingModule,
  WeekBar,
  WorkDay,
  WorkLocation,
};
