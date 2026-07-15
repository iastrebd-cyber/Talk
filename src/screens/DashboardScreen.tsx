import React, { useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, RefreshControl } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { format, parseISO } from 'date-fns';
import { GraduationCap } from 'lucide-react-native';
import ScreenHeader from '../components/ScreenHeader';
import Card from '../components/Card';
import StatusPill from '../components/StatusPill';
import { useAuth } from '../context/AuthContext';
import { useAttendance } from '../hooks/useAttendance';
import { colors } from '../theme/colors';
import { fonts } from '../theme/typography';
import { strings } from '../constants/strings';

export default function DashboardScreen() {
  const { profile } = useAuth();
  const { records, stats, loading, refetch } = useAttendance(profile?.id);

  useFocusEffect(
    useCallback(() => {
      refetch();
    }, [refetch])
  );

  const firstName = profile?.full_name?.split(' ')[0] ?? 'there';
  const recent = records.slice(0, 5);

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScreenHeader title={strings.dashboard.title} />
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={loading} onRefresh={refetch} />}
      >
        <Text style={styles.greeting}>{strings.dashboard.greeting(firstName)}</Text>

        <Card style={styles.groupCard}>
          <View style={styles.groupRow}>
            <GraduationCap size={28} color={colors.primary} />
            <View style={styles.groupInfo}>
              <Text style={styles.groupLabel}>{strings.dashboard.yourGroup}</Text>
              <Text style={styles.groupName}>{profile?.groups?.name ?? '—'}</Text>
            </View>
            <View style={styles.levelBadge}>
              <Text style={styles.levelText}>{profile?.level ?? profile?.groups?.level ?? '—'}</Text>
            </View>
          </View>
        </Card>

        <Card style={styles.statsCard}>
          <Text style={styles.statLabel}>{strings.dashboard.attendanceRate}</Text>
          <Text style={styles.statValue}>{stats.attendedRate}%</Text>
          <View style={styles.progressBar}>
            <View style={[styles.progressFill, { width: `${stats.attendedRate}%` }]} />
          </View>
          <View style={styles.statRow}>
            <View style={styles.statItem}>
              <Text style={styles.statNumber}>{stats.total}</Text>
              <Text style={styles.statCaption}>{strings.dashboard.classesTotal}</Text>
            </View>
            <View style={styles.statItem}>
              <Text style={[styles.statNumber, stats.absencesThisMonth > 0 && styles.statDanger]}>
                {stats.absencesThisMonth}
              </Text>
              <Text style={styles.statCaption}>{strings.dashboard.absencesThisMonth}</Text>
            </View>
          </View>
        </Card>

        <Text style={styles.sectionTitle}>{strings.dashboard.recent}</Text>
        {recent.length === 0 ? (
          <Text style={styles.empty}>{strings.dashboard.noAttendance}</Text>
        ) : (
          recent.map((r) => (
            <Card key={r.id} style={styles.recentCard}>
              <Text style={styles.recentDate}>
                {format(parseISO(r.class_date), 'EEE, MMM d, yyyy')}
              </Text>
              <StatusPill status={r.status} />
            </Card>
          ))
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { paddingHorizontal: 20, paddingBottom: 32 },
  greeting: { fontSize: 20, fontFamily: fonts.heading, color: colors.text, marginBottom: 16 },
  groupCard: { marginBottom: 16 },
  groupRow: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  groupInfo: { flex: 1 },
  groupLabel: { fontSize: 13, fontFamily: fonts.regular, color: colors.textMuted },
  groupName: { fontSize: 18, fontFamily: fonts.semiBold, color: colors.text },
  levelBadge: {
    backgroundColor: colors.primaryLight,
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 999,
  },
  levelText: { color: colors.primary, fontFamily: fonts.semiBold, fontSize: 14 },
  statsCard: { marginBottom: 24 },
  statLabel: { fontSize: 14, fontFamily: fonts.regular, color: colors.textMuted, marginBottom: 4 },
  statValue: { fontSize: 34, fontFamily: fonts.headingBold, color: colors.primary, marginBottom: 10 },
  progressBar: { height: 8, backgroundColor: colors.border, borderRadius: 4, marginBottom: 18 },
  progressFill: { height: 8, backgroundColor: colors.primary, borderRadius: 4 },
  statRow: { flexDirection: 'row', gap: 24 },
  statItem: { flex: 1 },
  statNumber: { fontSize: 22, fontFamily: fonts.headingBold, color: colors.text },
  statDanger: { color: colors.danger },
  statCaption: { fontSize: 12, fontFamily: fonts.regular, color: colors.textMuted },
  sectionTitle: { fontSize: 17, fontFamily: fonts.heading, color: colors.text, marginBottom: 12 },
  empty: { fontSize: 14, fontFamily: fonts.regular, color: colors.textMuted, lineHeight: 20 },
  recentCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 14,
    marginBottom: 10,
  },
  recentDate: { fontSize: 15, fontFamily: fonts.medium, color: colors.text },
});
