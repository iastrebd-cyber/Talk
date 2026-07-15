import React, { useState } from 'react';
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
import { Mail, Send } from 'lucide-react-native';
import { supabase } from '../../api/supabase';
import { colors } from '../../theme/colors';
import { fonts } from '../../theme/typography';
import { strings } from '../../constants/strings';
import { RootStackParamList } from '../../types/navigation';

type Props = NativeStackScreenProps<RootStackParamList, 'EnterEmail'>;

export default function EnterEmailScreen({ navigation }: Props) {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);

  async function sendCode() {
    const normalized = email.trim().toLowerCase();
    if (!/^\S+@\S+\.\S+$/.test(normalized)) {
      Alert.alert(strings.appName, strings.auth.invalidEmail);
      return;
    }
    setLoading(true);
    // Access gating happens in the database (invites + RLS), not here.
    const { error } = await supabase.auth.signInWithOtp({
      email: normalized,
      options: { shouldCreateUser: true },
    });
    setLoading(false);
    if (error) {
      Alert.alert(strings.appName, error.message);
    } else {
      navigation.navigate('VerifyOtp', { email: normalized });
    }
  }

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={styles.container}
    >
      <Text style={styles.logo}>Talk</Text>
      <Text style={styles.title}>{strings.auth.welcomeTitle}</Text>
      <Text style={styles.subtitle}>{strings.auth.welcomeSubtitle}</Text>

      <View style={styles.inputContainer}>
        <Mail size={20} color={colors.textMuted} style={styles.icon} />
        <TextInput
          style={styles.input}
          placeholder={strings.auth.emailPlaceholder}
          placeholderTextColor={colors.textMuted}
          value={email}
          onChangeText={setEmail}
          autoCapitalize="none"
          autoComplete="email"
          keyboardType="email-address"
          editable={!loading}
          onSubmitEditing={sendCode}
        />
      </View>

      <TouchableOpacity style={styles.button} onPress={sendCode} disabled={loading}>
        {loading ? (
          <ActivityIndicator color={colors.white} />
        ) : (
          <View style={styles.buttonRow}>
            <Send size={18} color={colors.white} />
            <Text style={styles.buttonText}>{strings.auth.sendCode}</Text>
          </View>
        )}
      </TouchableOpacity>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'center', padding: 24, backgroundColor: colors.background },
  logo: {
    fontSize: 40,
    fontFamily: fonts.headingBold,
    color: colors.primary,
    textAlign: 'center',
    marginBottom: 16,
  },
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
  input: { flex: 1, height: 52, fontSize: 16, fontFamily: fonts.regular, color: colors.text },
  button: { backgroundColor: colors.primary, padding: 16, borderRadius: 12, alignItems: 'center' },
  buttonRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  buttonText: { color: colors.white, fontSize: 16, fontFamily: fonts.semiBold },
});
