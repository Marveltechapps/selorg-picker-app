import React from 'react';
import { Image, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'react-native';
import { colors, weight, shadows } from '../../theme';
import { useAuth } from '../../hooks/useAuth';
import { useUI } from '../../hooks/useUI';
import { SegmentedControl } from '../../components/inputs/SegmentedControl';
import { Checkbox } from '../../components/inputs/Checkbox';
import { TextField } from '../../components/inputs/TextField';
import { PrimaryButton } from '../../components/buttons/PrimaryButton';

const logo = require('../../assets/images/selorg-logo.jpg');

export const LoginScreen: React.FC = () => {
  const auth = useAuth();
  const { toast } = useUI();

  return (
    <View style={styles.root}>
      <StatusBar barStyle="light-content" />
      <SafeAreaView style={styles.safe} edges={['top']}>
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
          <View style={styles.header}>
            <View style={styles.logoWrap}>
              <Image source={logo} style={styles.logo} />
            </View>
            <Text style={[styles.title, weight(800)]}>Selorg Picker</Text>
            <Text style={styles.subtitle}>Sign in to your workforce account</Text>
          </View>

          <View style={styles.body}>
            <View style={styles.card}>
              <Text style={styles.cardLabel}>Choose login method</Text>
              <View style={styles.segmentWrap}>
                <SegmentedControl
                  variant="pill"
                  value={auth.channel}
                  onChange={auth.setChannel}
                  options={[
                    { label: 'Mobile', value: 'mobile' },
                    { label: 'WhatsApp', value: 'whatsapp' },
                    { label: 'Email', value: 'email' },
                  ]}
                />
              </View>

              {auth.channel === 'email' ? (
                <TextField
                  label="Email address"
                  value={auth.loginEmail}
                  onChangeText={auth.setLoginEmail}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  placeholder="you@example.com"
                />
              ) : (
                <View>
                  <Text style={styles.fieldLabel}>Mobile number</Text>
                  <View style={styles.phoneRow}>
                    <View style={styles.prefix}>
                      <Text style={[styles.prefixText, weight(600)]}>🇮🇳 +91</Text>
                    </View>
                    <View style={styles.phoneInput}>
                      <TextField
                        value={auth.loginPhone}
                        onChangeText={auth.setLoginPhone}
                        keyboardType="number-pad"
                        maxLength={10}
                        placeholder="10-digit number"
                      />
                    </View>
                  </View>
                </View>
              )}

              <Checkbox checked={auth.agree} onToggle={auth.toggleAgree}>
                <Text style={styles.agreeText}>
                  I agree to the <Text style={styles.link}>Terms</Text> and <Text style={styles.link}>Privacy Policy</Text>
                </Text>
              </Checkbox>

              <PrimaryButton label="Send OTP" onPress={auth.sendOtp} disabled={!auth.canSend} style={styles.sendBtn} testID="send-otp" />
            </View>

            <Text style={styles.footer}>
              Need help? <Text style={styles.link} onPress={() => toast('Contact support (demo)')}>Contact support</Text>
            </Text>
          </View>
        </ScrollView>
      </SafeAreaView>
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.primary },
  safe: { flex: 1, backgroundColor: colors.screenBg },
  scroll: { flexGrow: 1, backgroundColor: colors.screenBg },
  header: {
    backgroundColor: colors.primary,
    paddingTop: 48,
    paddingBottom: 40,
    paddingHorizontal: 26,
    borderBottomLeftRadius: 30,
    borderBottomRightRadius: 30,
    alignItems: 'center',
  },
  logoWrap: { width: 96, height: 96, borderRadius: 24, overflow: 'hidden', marginBottom: 16, ...shadows.logo },
  logo: { width: '100%', height: '100%' },
  title: { fontSize: 23, color: colors.white, letterSpacing: -0.4 },
  subtitle: { fontSize: 14, color: 'rgba(255,255,255,0.85)', marginTop: 4 },
  body: { padding: 24, flex: 1 },
  card: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: 18, padding: 20 },
  cardLabel: { fontSize: 13, color: colors.inkSecondary, marginBottom: 10 },
  segmentWrap: { marginBottom: 20 },
  fieldLabel: { fontSize: 13, ...weight(600), marginBottom: 8, color: colors.ink },
  phoneRow: { flexDirection: 'row', gap: 8, alignItems: 'flex-start' },
  prefix: {
    height: 50,
    justifyContent: 'center',
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: colors.inputBorder,
    borderRadius: 12,
    backgroundColor: colors.surfaceAlt,
  },
  prefixText: { fontSize: 15 },
  phoneInput: { flex: 1 },
  agreeText: { fontSize: 12, color: colors.inkSecondary, lineHeight: 18, flex: 1 },
  link: { color: colors.primary, ...weight(600) },
  sendBtn: { marginTop: 16 },
  footer: { textAlign: 'center', fontSize: 12, color: colors.inkMuted, marginTop: 18 },
});
