import React, { useCallback } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, RefreshControl } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { format, parseISO } from 'date-fns';
import { LogOut } from 'lucide-react-native';
import ScreenHeader from '../components/ScreenHeader';
import Card from '../components/Card';
import StatusPill from '../components/StatusPill';
import { useAuth } from '../context/AuthContext';
import { useAttendance } from '../hooks/useAttendance';
import { colors } from '../theme/colors';
import { fonts } from '../theme/typography';
import { strings } from '../constants/strings';

export default function ProfileScreen() {
  const { profile, signOut } = useAuth();
  const { records, loading, refetch } = useAttendance(profile?.id);

  useFocusEffect(
    useCallback(() => {
      refetch();
    }, [refetch])
  );

  const rows = [
    { label: strings.profile.fullName, value: profile?.full_name ?? '—' },
    { label: strings.profile.email, value: profile?.email ?? '—' },
    { label: strings.profile.level, value: profile?.level ?? profile?.groups?.level ?? '—' },
    { label: strings.profile.group, value: profile?.groups?.name ?? '—' },
  ];

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScreenHeader title={strings.profile.title} />
      <FlatList
        data={records}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        refreshControl={<RefreshControl refreshing={loading} onRefresh={refetch} />}
        ListHeaderComponent={
          <>
            <Card style={styles.infoCard}>
              {rows.map((row, i) => (
                <View key={row.label} style={[styles.row, i === rows.length - 1 && styles.rowLast]}>
                  <Text style={styles.label}>{row.label}</Text>
                  <Text style={styles.value}>{row.value}</Text>
                </View>
              ))}
            </Card>
            <Text style={styles.sectionTitle}>{strings.profile.history}</Text>
            {!loading && records.length === 0 && (
              <Text style={styles.empty}>{strings.profile.noHistory}</Text>
            )}
          </>
        }
        renderItem={({ item }) => (
          <Card style={styles.historyCard}>
            <Text style={styles.historyDate}>
              {format(parseISO(item.class_date), 'EEE, MMM d, yyyy')}
            </Text>
            <StatusPill status={item.status} />
          </Card>
        )}
        ListFooterComponent={
          <TouchableOpacity style={styles.signOutButton} onPress={signOut}>
            <LogOut size={20} color={colors.white} />
            <Text style={styles.signOutText}>{strings.profile.signOut}</Text>
          </TouchableOpacity>
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  list: { paddingHorizontal: 20, paddingBottom: 32 },
  infoCard: { marginBottom: 24 },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.background,
  },
  rowLast: { borderBottomWidth: 0 },
  label: { fontSize: 15, fontFamily: fonts.regular, color: colors.textMuted },
  value: { fontSize: 15, fontFamily: fonts.semiBold, color: colors.text },
  sectionTitle: { fontSize: 17, fontFamily: fonts.heading, color: colors.text, marginBottom: 12 },
  empty: { fontSize: 14, fontFamily: fonts.regular, color: colors.textMuted, marginBottom: 16 },
  historyCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 14,
    marginBottom: 10,
  },
  historyDate: { fontSize: 15, fontFamily: fonts.medium, color: colors.text },
  signOutButton: {
    flexDirection: 'row',
    backgroundColor: colors.danger,
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 16,
  },
  signOutText: { color: colors.white, fontSize: 16, fontFamily: fonts.semiBold },
});
