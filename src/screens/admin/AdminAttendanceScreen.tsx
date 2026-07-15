import React, { useCallback, useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  ScrollView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { format, addDays } from 'date-fns';
import { ChevronLeft, ChevronRight, ArrowLeft } from 'lucide-react-native';
import Card from '../../components/Card';
import { supabase } from '../../api/supabase';
import { useAuth } from '../../context/AuthContext';
import { AttendanceStatus, Group, Profile } from '../../types/db';
import { colors } from '../../theme/colors';
import { fonts } from '../../theme/typography';
import { strings } from '../../constants/strings';
import { AdminStackParamList } from '../../types/navigation';

type Props = NativeStackScreenProps<AdminStackParamList, 'AdminAttendance'>;

const STATUS_CYCLE: AttendanceStatus[] = ['present', 'absent', 'late', 'excused'];

const STATUS_STYLE: Record<AttendanceStatus, { bg: string; fg: string }> = {
  present: { bg: colors.successLight, fg: colors.success },
  absent: { bg: colors.dangerLight, fg: colors.danger },
  late: { bg: colors.accentLight, fg: colors.accent },
  excused: { bg: colors.primaryLight, fg: colors.primary },
};

export default function AdminAttendanceScreen({ navigation }: Props) {
  const { profile: me } = useAuth();
  const [groups, setGroups] = useState<Group[]>([]);
  const [groupId, setGroupId] = useState<string | null>(null);
  const [date, setDate] = useState(new Date());
  const [roster, setRoster] = useState<Profile[]>([]);
  const [marks, setMarks] = useState<Record<string, AttendanceStatus>>({});
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  const dateStr = format(date, 'yyyy-MM-dd');

  useEffect(() => {
    supabase
      .from('groups')
      .select('id, name, level')
      .order('name')
      .then(({ data }) => {
        const gs = (data as Group[]) ?? [];
        setGroups(gs);
        if (gs.length > 0) setGroupId((prev) => prev ?? gs[0].id);
      });
  }, []);

  const loadRoster = useCallback(async () => {
    if (!groupId) return;
    setLoading(true);
    const [rosterRes, marksRes] = await Promise.all([
      supabase
        .from('profiles')
        .select('id, email, full_name, role, level, group_id')
        .eq('group_id', groupId)
        .eq('role', 'student')
        .order('full_name'),
      supabase
        .from('attendance')
        .select('student_id, status')
        .eq('class_date', dateStr),
    ]);
    const students = (rosterRes.data as Profile[]) ?? [];
    setRoster(students);
    const existing: Record<string, AttendanceStatus> = {};
    for (const row of (marksRes.data as { student_id: string; status: AttendanceStatus }[]) ?? []) {
      if (students.some((s) => s.id === row.student_id)) {
        existing[row.student_id] = row.status;
      }
    }
    setMarks(existing);
    setLoading(false);
  }, [groupId, dateStr]);

  useEffect(() => {
    loadRoster();
  }, [loadRoster]);

  function cycleStatus(studentId: string) {
    setMarks((prev) => {
      const current = prev[studentId];
      const next =
        STATUS_CYCLE[(STATUS_CYCLE.indexOf(current ?? 'excused') + 1) % STATUS_CYCLE.length];
      return { ...prev, [studentId]: current === undefined ? 'present' : next };
    });
  }

  async function save() {
    const rows = Object.entries(marks).map(([student_id, status]) => ({
      student_id,
      class_date: dateStr,
      status,
      marked_by: me?.id,
      updated_at: new Date().toISOString(),
    }));
    if (rows.length === 0) return;
    setSaving(true);
    const { error } = await supabase
      .from('attendance')
      .upsert(rows, { onConflict: 'student_id,class_date' });
    setSaving(false);
    if (error) Alert.alert(strings.appName, error.message);
    else Alert.alert(strings.appName, strings.admin.saved);
  }

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
          <ArrowLeft size={24} color={colors.text} />
        </TouchableOpacity>
        <Text style={styles.title}>{strings.admin.markAttendance}</Text>
        <View style={{ width: 24 }} />
      </View>

      <Text style={styles.label}>{strings.admin.selectGroup}</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipsRow} contentContainerStyle={styles.chips}>
        {groups.map((g) => (
          <TouchableOpacity
            key={g.id}
            style={[styles.chip, groupId === g.id && styles.chipActive]}
            onPress={() => setGroupId(g.id)}
          >
            <Text style={[styles.chipText, groupId === g.id && styles.chipTextActive]}>{g.name}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      <View style={styles.dateRow}>
        <TouchableOpacity onPress={() => setDate((d) => addDays(d, -1))} style={styles.dateArrow}>
          <ChevronLeft size={22} color={colors.primary} />
        </TouchableOpacity>
        <Text style={styles.dateText}>{format(date, 'EEE, MMM d, yyyy')}</Text>
        <TouchableOpacity onPress={() => setDate((d) => addDays(d, 1))} style={styles.dateArrow}>
          <ChevronRight size={22} color={colors.primary} />
        </TouchableOpacity>
      </View>

      {loading ? (
        <ActivityIndicator style={styles.loader} color={colors.primary} />
      ) : (
        <FlatList
          data={roster}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.list}
          ListEmptyComponent={<Text style={styles.empty}>{strings.admin.noStudents}</Text>}
          renderItem={({ item }) => {
            const status = marks[item.id];
            const style = status ? STATUS_STYLE[status] : null;
            return (
              <Card style={styles.row}>
                <Text style={styles.name}>{item.full_name ?? item.email}</Text>
                <TouchableOpacity
                  style={[styles.statusButton, style && { backgroundColor: style.bg }]}
                  onPress={() => cycleStatus(item.id)}
                >
                  <Text style={[styles.statusText, style && { color: style.fg }]}>
                    {status ? strings.status[status] : '—'}
                  </Text>
                </TouchableOpacity>
              </Card>
            );
          }}
        />
      )}

      <View style={styles.footer}>
        <TouchableOpacity
          style={[styles.saveButton, Object.keys(marks).length === 0 && styles.saveDisabled]}
          onPress={save}
          disabled={saving || Object.keys(marks).length === 0}
        >
          {saving ? (
            <ActivityIndicator color={colors.white} />
          ) : (
            <Text style={styles.saveText}>{strings.admin.save}</Text>
          )}
        </TouchableOpacity>
      </View>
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
  },
  title: { fontSize: 20, fontFamily: fonts.headingBold, color: colors.text },
  label: {
    fontSize: 14,
    fontFamily: fonts.medium,
    color: colors.textMuted,
    paddingHorizontal: 20,
    marginBottom: 8,
  },
  chipsRow: { flexGrow: 0 },
  chips: { paddingHorizontal: 20, gap: 8 },
  chip: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
  },
  chipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  chipText: { fontSize: 14, fontFamily: fonts.medium, color: colors.text },
  chipTextActive: { color: colors.white },
  dateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 16,
    paddingVertical: 16,
  },
  dateArrow: { padding: 6 },
  dateText: { fontSize: 16, fontFamily: fonts.semiBold, color: colors.text, minWidth: 180, textAlign: 'center' },
  loader: { marginTop: 40 },
  list: { paddingHorizontal: 20, paddingBottom: 16 },
  empty: { fontSize: 14, fontFamily: fonts.regular, color: colors.textMuted, textAlign: 'center', marginTop: 24 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    marginBottom: 10,
  },
  name: { fontSize: 15, fontFamily: fonts.medium, color: colors.text, flex: 1 },
  statusButton: {
    minWidth: 96,
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 999,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
  },
  statusText: { fontSize: 13, fontFamily: fonts.semiBold, color: colors.textMuted },
  footer: { padding: 20, paddingTop: 8 },
  saveButton: {
    backgroundColor: colors.primary,
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  saveDisabled: { opacity: 0.5 },
  saveText: { color: colors.white, fontSize: 16, fontFamily: fonts.semiBold },
});
