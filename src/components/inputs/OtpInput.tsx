import React, { useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, TextInput, useWindowDimensions, View } from 'react-native';
import { colors, fontFamily } from '../../theme';

interface Props {
  value: string;
  onChangeText: (t: string) => void;
  length?: number;
  letterSpacing?: number;
}

/**
 * The code lives in this field, not in the app store.
 * The store re-renders every second for the resend timer. A TextInput whose
 * `value` comes from that store is reset mid-keystroke on Android, so the last
 * digit never lands and Verify submits a short code.
 */
export const OtpInput: React.FC<Props> = ({ value, onChangeText, length = 4 }) => {
  const { width: windowWidth } = useWindowDimensions();
  const capBoxes = windowWidth >= 600;
  const inputRef = useRef<TextInput>(null);
  const previous = useRef(value);
  const [digits, setDigits] = useState(() => value.replace(/\D/g, '').slice(0, length));

  useEffect(() => {
    const incoming = value.replace(/\D/g, '').slice(0, length);
    const prior = previous.current.replace(/\D/g, '').slice(0, length);
    previous.current = value;
    // Resend clears the store. An empty store value on the way in must not
    // wipe digits the field already accepted.
    if (prior && !incoming) setDigits('');
  }, [value, length]);

  const commit = (text: string) => {
    const next = String(text ?? '').replace(/\D/g, '').slice(0, length);
    setDigits(next);
    onChangeText(next);
  };

  return (
    <View style={[styles.row, capBoxes && styles.rowCapped]}>
      <TextInput
        ref={inputRef}
        value={digits}
        onChangeText={commit}
        keyboardType="number-pad"
        inputMode="numeric"
        maxLength={length}
        caretHidden
        autoFocus
        autoComplete="sms-otp"
        textContentType="oneTimeCode"
        importantForAutofill="yes"
        style={styles.capture}
        accessibilityLabel="One-time passcode"
      />
      {Array.from({ length }, (_, index) => {
        const filled = Boolean(digits[index]);
        return (
          <View key={index} pointerEvents="none" style={[styles.box, capBoxes && styles.boxCapped, filled && styles.boxFilled]}>
            <Text style={styles.digit}>{digits[index] || ''}</Text>
          </View>
        );
      })}
    </View>
  );
};

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 10, position: 'relative' },
  rowCapped: { justifyContent: 'center' },
  box: {
    flex: 1,
    height: 64,
    borderWidth: 2,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 2,
  },
  boxCapped: { flex: 0, width: 76, maxWidth: 76 },
  boxFilled: { borderColor: colors.primary },
  digit: {
    fontSize: 26,
    fontWeight: '800',
    fontFamily: fontFamily.mono,
    color: colors.ink,
  },
  capture: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
    zIndex: 1,
    color: 'transparent',
    fontSize: 1,
    padding: 0,
  },
});
