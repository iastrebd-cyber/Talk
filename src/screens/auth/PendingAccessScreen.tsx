import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ActivityIndicator } from 'react-native';
import { Hourglass, RefreshCw, LogOut } from 'lucide-react-native';
import { useAuth } from '../../context/AuthContext';
import { colors } from '../../theme/colors';
import { fonts } from '../../theme/typography';
import { strings } from '../../constants/strings';

// Shown to signed-in students whose email has not been linked to a group by an admin yet.
export default function PendingAccessScreen() {
  const { refreshProfile, signOut } = useAuth();
  const [refreshing, setRefreshing] = useState(false);

  async function checkAgain() {
    setRefreshing(true);
    await refreshProfile();
    setRefreshing(false);
  }

  return (
    <View style={styles.container}>
      <Hourglass size={56} color={colors.primary} />
      <Text style={styles.title}>{strings.pending.title}</Text>
      <Text style={styles.message}>{strings.pending.message}</Text>

      <TouchableOpacity style={styles.button} onPress={checkAgain} disabled={refreshing}>
        {refreshing ? (
          <ActivityIndicator color={colors.white} />
        ) : (
          <View style={styles.buttonRow}>
            <RefreshCw size={18} color={colors.white} />
            <Text style={styles.buttonText}>{strings.pending.refresh}</Text>
          </View>
        )}
      </TouchableOpacity>

      <TouchableOpacity style={styles.signOut} onPress={signOut}>
        <View style={styles.buttonRow}>
          <LogOut size={18} color={colors.danger} />
          <Text style={styles.signOutText}>{strings.pending.signOut}</Text>
        </View>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 32,
    backgroundColor: colors.background,
  },
  title: {
    fontSize: 24,
    fontFamily: fonts.heading,
    color: colors.text,
    marginTop: 24,
    marginBottom: 12,
  },
  message: {
    fontSize: 15,
    fontFamily: fonts.regular,
    color: colors.textMuted,
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 32,
  },
  button: {
    backgroundColor: colors.primary,
    paddingVertical: 14,
    paddingHorizontal: 32,
    borderRadius: 12,
    minWidth: 200,
    alignItems: 'center',
  },
  buttonRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  buttonText: { color: colors.white, fontSize: 16, fontFamily: fonts.semiBold },
  signOut: { marginTop: 20 },
  signOutText: { color: colors.danger, fontSize: 15, fontFamily: fonts.medium },
});
