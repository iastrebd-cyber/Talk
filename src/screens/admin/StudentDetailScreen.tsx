import React from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { format, parseISO } from 'date-fns';
import { ArrowLeft } from 'lucide-react-native';
import Card from '../../components/Card';
import StatusPill from '../../components/StatusPill';
import { useAttendance } from '../../hooks/useAttendance';
import { colors } from '../../theme/colors';
import { fonts } from '../../theme/typography';
import { strings } from '../../constants/strings';
import { AdminStackParamList } from '../../types/navigation';

type Props = NativeStackScreenProps<AdminStackParamList, 'StudentDetail'>;

export default function StudentDetailScreen({ route, navigation }: Props) {
  const { studentId, name } = route.params;
  const { records, stats, loading } = useAttendance(studentId);

  const counts = {
    present: records.filter((r) => r.status === 'present').length,
    absent: records.filter((r) => r.status === 'absent').length,
    late: records.filter((r) => r.status === 'late').length,
    excused: records.filter((r) => r.status === 'excused').length,
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
          <ArrowLeft size={24} color={colors.text} />
        </TouchableOpacity>
        <Text style={styles.title} numberOfLines={1}>
          {name}
        </Text>
        <View style={{ width: 24 }} />
      </View>

      <FlatList
        data={records}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        ListHeaderComponent={
          <Card style={styles.summaryCard}>
            <Text style={styles.summaryTitle}>{strings.admin.summary}</Text>
            <View style={styles.summaryRow}>
              <View style={styles.summaryItem}>
                <Text style={[styles.summaryNumber, { color: colors.success }]}>{counts.present}</Text>
                <Text style={styles.summaryCaption}>{strings.status.present}</Text>
              </View>
              <View style={styles.summaryItem}>
                <Text style={[styles.summaryNumber, { color: colors.danger }]}>{counts.absent}</Text>
                <Text style={styles.summaryCaption}>{strings.status.absent}</Text>
              </View>
              <View style={styles.summaryItem}>
                <Text style={[styles.summaryNumber, { color: colors.accent }]}>{counts.late}</Text>
                <Text style={styles.summaryCaption}>{strings.status.late}</Text>
              </View>
              <View style={styles.summaryItem}>
                <Text style={[styles.summaryNumber, { color: colors.primary }]}>{counts.excused}</Text>
                <Text style={styles.summaryCaption}>{strings.status.excused}</Text>
              </View>
            </View>
            <View style={styles.rateRow}>
              <Text style={styles.rateLabel}>{strings.dashboard.attendanceRate}</Text>
              <Text style={styles.rateValue}>{stats.attendedRate}%</Text>
            </View>
          </Card>
        }
        ListEmptyComponent={
          loading ? null : <Text style={styles.empty}>{strings.profile.noHistory}</Text>
        }
        renderItem={({ item }) => (
          <Card style={styles.row}>
            <Text style={styles.date}>{format(parseISO(item.class_date), 'EEE, MMM d, yyyy')}</Text>
            <StatusPill status={item.status} />
          </Card>
        )}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 16,
    gap: 12,
  },
  title: { fontSize: 20, fontFamily: fonts.headingBold, color: colors.text, flex: 1, textAlign: 'center' },
  list: { paddingHorizontal: 20, paddingBottom: 32 },
  summaryCard: { marginBottom: 20 },
  summaryTitle: { fontSize: 16, fontFamily: fonts.heading, color: colors.text, marginBottom: 14 },
  summaryRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 14 },
  summaryItem: { alignItems: 'center', flex: 1 },
  summaryNumber: { fontSize: 22, fontFamily: fonts.headingBold },
  summaryCaption: { fontSize: 12, fontFamily: fonts.regular, color: colors.textMuted },
  rateRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: colors.background,
    paddingTop: 12,
  },
  rateLabel: { fontSize: 14, fontFamily: fonts.regular, color: colors.textMuted },
  rateValue: { fontSize: 18, fontFamily: fonts.headingBold, color: colors.primary },
  empty: { fontSize: 14, fontFamily: fonts.regular, color: colors.textMuted },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 14,
    marginBottom: 10,
  },
  date: { fontSize: 15, fontFamily: fonts.medium, color: colors.text },
});
