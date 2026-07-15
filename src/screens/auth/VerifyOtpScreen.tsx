import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
} from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { KeyRound } from 'lucide-react-native';
import { supabase } from '../../api/supabase';
import { colors } from '../../theme/colors';
import { fonts } from '../../theme/typography';
import { strings } from '../../constants/strings';
import { RootStackParamList } from '../../types/navigation';

type Props = NativeStackScreenProps<RootStackParamList, 'VerifyOtp'>;

const RESEND_COOLDOWN = 60; // Supabase rate-limits OTP emails to one per 60s per address

export default function VerifyOtpScreen({ route }: Props) {
  const { email } = route.params;
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [cooldown, setCooldown] = useState(RESEND_COOLDOWN);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  async function verify() {
    const token = code.trim();
    if (!/^\d{6}$/.test(token)) {
      Alert.alert(strings.appName, strings.auth.invalidCode);
      return;
    }
    setLoading(true);
    const { error } = await supabase.auth.verifyOtp({
      email,
      token,
      type: 'email', // exactly 'email' — 'magiclink'/'signup' are legacy
    });
    setLoading(false);
    if (error) Alert.alert(strings.appName, error.message);
    // Success: onAuthStateChange fires and AppNavigator switches stacks.
  }

  async function resend() {
    setCooldown(RESEND_COOLDOWN);
    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: { shouldCreateUser: true },
    });
    if (error) Alert.alert(strings.appName, error.message);
  }

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={styles.container}
    >
      <Text style={styles.title}>{strings.auth.codeTitle}</Text>
      <Text style={styles.subtitle}>
        {strings.auth.codeSubtitle} {email}
      </Text>

      <View style={styles.inputContainer}>
        <KeyRound size={20} color={colors.textMuted} style={styles.icon} />
        <TextInput
          style={styles.input}
          placeholder={strings.auth.codePlaceholder}
          placeholderTextColor={colors.textMuted}
          value={code}
          onChangeText={setCode}
          keyboardType="number-pad"
          maxLength={6}
          autoComplete="one-time-code"
          editable={!loading}
          onSubmitEditing={verify}
        />
      </View>

      <TouchableOpacity style={styles.button} onPress={verify} disabled={loading}>
        {loading ? (
          <ActivityIndicator color={colors.white} />
        ) : (
          <Text style={styles.buttonText}>{strings.auth.verify}</Text>
        )}
      </TouchableOpacity>

      <TouchableOpacity onPress={resend} disabled={cooldown > 0} style={styles.resendButton}>
        <Text style={[styles.resendText, cooldown > 0 && styles.resendDisabled]}>
          {cooldown > 0 ? strings.auth.resendIn(cooldown) : strings.auth.resend}
        </Text>
      </TouchableOpacity>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'center', padding: 24, backgroundColor: colors.background },
  title: {
    fontSize: 24,
    fontFamily: fonts.heading,
    textAlign: 'center',
    color: colors.text,
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 15,
    fontFamily: fonts.regular,
    textAlign: 'center',
    color: colors.textMuted,
    marginBottom: 32,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.card,
    paddingHorizontal: 15,
    borderRadius: 12,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: colors.border,
  },
  icon: { marginRight: 10 },
  input: {
    flex: 1,
    height: 52,
    fontSize: 20,
    fontFamily: fonts.semiBold,
    color: colors.text,
    letterSpacing: 6,
  },
  button: { backgroundColor: colors.primary, padding: 16, borderRadius: 12, alignItems: 'center' },
  buttonText: { color: colors.white, fontSize: 16, fontFamily: fonts.semiBold },
  resendButton: { marginTop: 24, alignItems: 'center' },
  resendText: { color: colors.primary, fontSize: 15, fontFamily: fonts.medium },
  resendDisabled: { color: colors.textMuted },
});
