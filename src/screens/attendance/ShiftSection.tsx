import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { StatusBadge } from '../../components/badges/StatusBadge';
import { PrimaryButton } from '../../components/buttons/PrimaryButton';
import { EmptyState } from '../../components/feedback/EmptyState';
import { ErrorState } from '../../components/feedback/ErrorState';
import { Skeleton } from '../../components/feedback/Skeleton';
import { Icon } from '../../components/icons/Icon';
import { colors, weight, shadows } from '../../theme';
import { useShiftBooking } from '../../hooks/useShiftBooking';
import { breakLabel, deriveShiftCardState, durationLabel } from '../../utils/shiftState';
import type { ShiftSlotDto } from '../../types/api';
import { brandConfig } from '../../brands';

const MY_KINDS = new Set(['started', 'booked_ready', 'booked_waiting', 'completed', 'expired']);

const Row: React.FC<{ icon: 'pin' | 'cal' | 'clock' | 'zap'; text: string }> = ({ icon, text }) => (
  <View style={styles.row}>
    <Icon name={icon} size={15} color={colors.inkMuted} strokeWidth={2} />
    <Text style={styles.rowText}>{text}</Text>
  </View>
);

function windowLine(slot: ShiftSlotDto): string {
  const duration = durationLabel(slot.durationMinutes);
  if (slot.durationMinutes === 24 * 60) return `${slot.timeDisplay} · 24-hour shift`;
  if (slot.isOvernight) return `${slot.timeDisplay} · ends ${slot.endDisplay || 'next day'}`;
  return duration ? `${slot.timeDisplay} · ${duration}` : slot.timeDisplay;
}

const ShiftCard: React.FC<{
  slot: ShiftSlotDto;
  booking: boolean;
  bookDisabled: boolean;
  starting: boolean;
  startDisabled: boolean;
  onBook: () => void;
  onStart: () => void;
}> = ({ slot, booking, bookDisabled, starting, startDisabled, onBook, onStart }) => {
  const ui = deriveShiftCardState(slot);
  return (
    <View style={[styles.card, ui.kind === 'started' && styles.cardLive]} testID={`shift-card-${slot.id}`}>
      <View style={styles.cardHead}>
        <Text style={[styles.cardTitle, weight(800)]} numberOfLines={1}>{slot.label}</Text>
        <StatusBadge label={ui.badge} tone={ui.tone} small />
      </View>
      <Row icon="pin" text={slot.hubName || '—'} />
      <Row icon="cal" text={slot.dateDisplay} />
      <Row icon="clock" text={windowLine(slot)} />
      <Row icon="zap" text={`Break: ${breakLabel(slot.breakMinutes)}`} />

      {!MY_KINDS.has(ui.kind) && (
        <View style={styles.capRow}>
          <Text style={styles.capText}>
            Available: <Text style={weight(800)}>{slot.remainingSlots} / {slot.capacity}</Text>
          </Text>
          <Text style={styles.capText}>Booked: {slot.bookedCount}</Text>
        </View>
      )}

      {ui.kind === 'available' && (
        <PrimaryButton
          label="Book Shift"
          onPress={onBook}
          loading={booking}
          disabled={bookDisabled}
          height={46}
          fontSize={14.5}
          style={styles.cta}
          testID={`book-shift-${slot.id}`}
        />
      )}
      {ui.kind === 'full' && (
        <View style={[styles.note, styles.noteDanger]}>
          <Text style={[styles.noteTitle, weight(800), { color: colors.danger }]}>Shift Full</Text>
          <Text style={styles.noteText}>This shift is already fully booked.</Text>
        </View>
      )}
      {ui.kind === 'closed' && (
        <View style={styles.note}>
          <Text style={styles.noteText}>Booking for this shift is closed.</Text>
        </View>
      )}

      {(ui.kind === 'booked_waiting' || ui.kind === 'booked_ready') && (
        <>
          <PrimaryButton
            label="Start My Shift"
            onPress={onStart}
            loading={starting}
            disabled={!ui.canStart || startDisabled}
            height={48}
            fontSize={15}
            style={styles.cta}
            testID={`start-shift-${slot.id}`}
          />
          {ui.kind === 'booked_waiting' && (
            <Text style={styles.hint}>
              Scheduled · your shift has not started yet. Start My Shift unlocks at {slot.startOpensDisplay || slot.timeDisplay}.
            </Text>
          )}
          {ui.kind === 'booked_ready' && (
            <Text style={styles.hint}>Your shift is active. Start it on site to go on duty and receive orders.</Text>
          )}
        </>
      )}

      {ui.kind === 'started' && (
        <View style={[styles.note, styles.noteLive]}>
          <View style={styles.liveRow}>
            <View style={styles.liveDot} />
            <Text style={[styles.noteTitle, weight(800), { color: colors.primaryText }]}>Shift Started · ON SHIFT</Text>
          </View>
          <Text style={styles.noteText}>Started At: {slot.myStartedAtDisplay || '—'}</Text>
        </View>
      )}
      {ui.kind === 'expired' && (
        <View style={[styles.note, styles.noteWarn]}>
          <Text style={styles.noteText}>This shift has expired.</Text>
        </View>
      )}
      {ui.kind === 'completed' && (
        <View style={styles.note}>
          <Text style={styles.noteText}>Shift completed.</Text>
        </View>
      )}
    </View>
  );
};

export const ShiftSection: React.FC = () => {
  const s = useShiftBooking();

  if (s.loading && !s.slots) {
    return (
      <>
        <Skeleton height={70} style={styles.mb12} />
        <Skeleton height={190} style={styles.mb12} />
        <Skeleton height={190} />
      </>
    );
  }

  if (s.error && !s.slots) return <ErrorState title="Couldn't load shifts" message={s.error} onRetry={s.retry} />;

  if (s.notPicker) {
    return (
      <EmptyState
        icon="shield"
        title="Shifts are only available for Pickers"
        subtitle={`This account is not registered as a Picker. Please use the correct ${brandConfig.name} app.`}
      />
    );
  }

  const slots = s.slots ?? [];
  const withState = slots.map(slot => ({ slot, kind: deriveShiftCardState(slot).kind }));
  const mine = withState.filter(x => MY_KINDS.has(x.kind));
  const open = withState.filter(x => !MY_KINDS.has(x.kind));
  const hasActive = mine.some(x => x.kind === 'started');

  const renderCard = ({ slot }: { slot: ShiftSlotDto }) => (
    <ShiftCard
      key={slot.id}
      slot={slot}
      booking={s.bookingId === slot.id}
      bookDisabled={Boolean(s.bookingId)}
      starting={s.startingShiftId === slot.id}
      startDisabled={s.startBusy || hasActive}
      onBook={() => s.book(slot)}
      onStart={() => s.start(slot)}
    />
  );

  return (
    <View>
      <View style={styles.identity}>
        <View style={styles.flex1}>
          <Text style={[styles.identityName, weight(800)]}>{s.identity?.name || '—'}</Text>
          {s.identity?.role || s.identity?.id ? (
            <Text style={styles.identitySub}>
              {[s.identity?.role, s.identity?.id ? `ID ${s.identity.id}` : null].filter(Boolean).join(' · ')}
            </Text>
          ) : null}
          <Text style={styles.identitySub}>{s.identity?.hub || 'No Dark Store assigned'}</Text>
        </View>
        <Pressable onPress={s.refresh} style={styles.refresh} disabled={s.refreshing} testID="refresh-shifts">
          <Text style={[styles.refreshText, weight(700)]}>{s.refreshing ? 'Refreshing…' : 'Refresh'}</Text>
        </Pressable>
      </View>

      {s.error ? <Text style={styles.staleNote}>{s.error}</Text> : null}

      {mine.length > 0 && (
        <>
          <Text style={[styles.section, weight(800)]}>My Shift</Text>
          {mine.map(renderCard)}
        </>
      )}

      <Text style={[styles.section, weight(800)]}>Available Shifts</Text>
      {open.length === 0 ? (
        <EmptyState
          icon="cal"
          title="No shifts available"
          subtitle={s.identity?.hub ? `New shifts for ${s.identity.hub} will appear here.` : undefined}
          compact
        />
      ) : (
        open.map(renderCard)
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  flex1: { flex: 1 },
  mb12: { marginBottom: 12 },
  identity: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: 16, padding: 16, marginBottom: 6, ...shadows.card },
  identityName: { fontSize: 15.5, marginBottom: 2 },
  identitySub: { fontSize: 12.5, color: colors.inkSecondary },
  refresh: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 10, backgroundColor: colors.primarySoftBg },
  refreshText: { fontSize: 12.5, color: colors.primaryText },
  staleNote: { fontSize: 12, color: colors.amberText, marginTop: 8 },
  section: { fontSize: 14, marginTop: 16, marginBottom: 10 },
  card: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: 16, padding: 16, marginBottom: 12, ...shadows.card },
  cardLive: { borderColor: colors.primaryTintBorder },
  cardHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10, marginBottom: 10 },
  cardTitle: { fontSize: 15.5, flex: 1 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 6 },
  rowText: { fontSize: 13, color: colors.inkSecondary, flex: 1 },
  capRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 6, paddingTop: 10, borderTopWidth: 1, borderTopColor: colors.borderSoft },
  capText: { fontSize: 13, color: colors.ink },
  cta: { marginTop: 12 },
  hint: { fontSize: 12, color: colors.inkMuted, marginTop: 8, textAlign: 'center' },
  note: { marginTop: 12, borderRadius: 12, padding: 12, backgroundColor: colors.neutralGreenBg },
  noteDanger: { backgroundColor: colors.dangerBg },
  noteWarn: { backgroundColor: colors.amberBg },
  noteLive: { backgroundColor: colors.primarySoftBg },
  noteTitle: { fontSize: 14, marginBottom: 2 },
  noteText: { fontSize: 12.5, color: colors.inkSecondary },
  liveRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  liveDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.primary },
});
