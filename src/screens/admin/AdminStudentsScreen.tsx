import React, { useCallback, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  TextInput,
  Alert,
  Modal,
  RefreshControl,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { UserPlus, ClipboardCheck, ChevronRight, MailPlus, X } from 'lucide-react-native';
import ScreenHeader from '../../components/ScreenHeader';
import Card from '../../components/Card';
import { supabase } from '../../api/supabase';
import { Group, Invite, Profile } from '../../types/db';
import { colors } from '../../theme/colors';
import { fonts } from '../../theme/typography';
import { strings } from '../../constants/strings';
import { AdminStackParamList } from '../../types/navigation';

type Props = NativeStackScreenProps<AdminStackParamList, 'AdminStudents'>;

export default function AdminStudentsScreen({ navigation }: Props) {
  const [students, setStudents] = useState<Profile[]>([]);
  const [invites, setInvites] = useState<Invite[]>([]);
  const [groups, setGroups] = useState<Group[]>([]);
  const [loading, setLoading] = useState(true);

  const [inviteVisible, setInviteVisible] = useState(false);
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteName, setInviteName] = useState('');
  const [inviteLevel, setInviteLevel] = useState('');
  const [inviteGroupId, setInviteGroupId] = useState<string | null>(null);
  const [sending, setSending] = useState(false);

  const fetchAll = useCallback(async () => {
    const [studentsRes, invitesRes, groupsRes] = await Promise.all([
      supabase
        .from('profiles')
        .select('id, email, full_name, role, level, group_id, groups(name, level)')
        .eq('role', 'student')
        .order('full_name'),
      supabase.from('invites').select('id, email, full_name, level, group_id, claimed_at').is('claimed_at', null),
      supabase.from('groups').select('id, name, level').order('name'),
    ]);
    setStudents((studentsRes.data as unknown as Profile[]) ?? []);
    setInvites((invitesRes.data as Invite[]) ?? []);
    setGroups((groupsRes.data as Group[]) ?? []);
    setLoading(false);
  }, []);

  useFocusEffect(
    useCallback(() => {
      fetchAll();
    }, [fetchAll])
  );

  async function createInvite() {
    const email = inviteEmail.trim().toLowerCase();
    if (!/^\S+@\S+\.\S+$/.test(email)) {
      Alert.alert(strings.appName, strings.auth.invalidEmail);
      return;
    }
    setSending(true);
    const { error } = await supabase.from('invites').insert({
      email,
      full_name: inviteName.trim() || null,
      level: inviteLevel.trim() || null,
      group_id: inviteGroupId,
    });
    setSending(false);
    if (error) {
      Alert.alert(strings.appName, error.message);
    } else {
      setInviteVisible(false);
      setInviteEmail('');
      setInviteName('');
      setInviteLevel('');
      setInviteGroupId(null);
      Alert.alert(strings.appName, strings.admin.inviteSuccess);
      fetchAll();
    }
  }

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScreenHeader title={strings.admin.title} />

      <View style={styles.actions}>
        <TouchableOpacity style={styles.actionButton} onPress={() => setInviteVisible(true)}>
          <UserPlus size={18} color={colors.white} />
          <Text style={styles.actionText}>{strings.admin.invite}</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.actionButton, styles.actionSecondary]}
          onPress={() => navigation.navigate('AdminAttendance')}
        >
          <ClipboardCheck size={18} color={colors.primary} />
          <Text style={[styles.actionText, styles.actionTextSecondary]}>
            {strings.admin.markAttendance}
          </Text>
        </TouchableOpacity>
      </View>

      <FlatList
        data={students}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        refreshControl={<RefreshControl refreshing={loading} onRefresh={fetchAll} />}
        ListHeaderComponent={<Text style={styles.sectionTitle}>{strings.admin.students}</Text>}
        ListEmptyComponent={
          loading ? null : <Text style={styles.empty}>{strings.admin.noStudents}</Text>
        }
        renderItem={({ item }) => (
          <TouchableOpacity
            onPress={() =>
              navigation.navigate('StudentDetail', {
                studentId: item.id,
                name: item.full_name ?? item.email,
              })
            }
          >
            <Card style={styles.studentCard}>
              <View style={styles.studentInfo}>
                <Text style={styles.studentName}>{item.full_name ?? item.email}</Text>
                <Text style={styles.studentMeta}>
                  {item.groups?.name ?? '—'}
                  {item.level ? ` · ${item.level}` : ''}
                </Text>
              </View>
              <ChevronRight size={20} color={colors.textMuted} />
            </Card>
          </TouchableOpacity>
        )}
        ListFooterComponent={
          invites.length > 0 ? (
            <>
              <Text style={styles.sectionTitle}>{strings.admin.pendingInvites}</Text>
              {invites.map((inv) => (
                <Card key={inv.id} style={styles.inviteCard}>
                  <MailPlus size={18} color={colors.accent} />
                  <Text style={styles.inviteEmail}>{inv.email}</Text>
                </Card>
              ))}
            </>
          ) : null
        }
      />

      <Modal visible={inviteVisible} animationType="slide" transparent>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.modalOverlay}
        >
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>{strings.admin.invite}</Text>
              <TouchableOpacity onPress={() => setInviteVisible(false)}>
                <X size={24} color={colors.text} />
              </TouchableOpacity>
            </View>

            <TextInput
              style={styles.input}
              placeholder={strings.admin.inviteEmail}
              placeholderTextColor={colors.textMuted}
              value={inviteEmail}
              onChangeText={setInviteEmail}
              autoCapitalize="none"
              keyboardType="email-address"
            />
            <TextInput
              style={styles.input}
              placeholder={strings.admin.inviteName}
              placeholderTextColor={colors.textMuted}
              value={inviteName}
              onChangeText={setInviteName}
            />
            <TextInput
              style={styles.input}
              placeholder={strings.admin.inviteLevel}
              placeholderTextColor={colors.textMuted}
              value={inviteLevel}
              onChangeText={setInviteLevel}
              autoCapitalize="characters"
            />

            <Text style={styles.groupLabel}>{strings.admin.inviteGroup}</Text>
            <View style={styles.groupChips}>
              {groups.map((g) => (
                <TouchableOpacity
                  key={g.id}
                  style={[styles.chip, inviteGroupId === g.id && styles.chipActive]}
                  onPress={() => setInviteGroupId(inviteGroupId === g.id ? null : g.id)}
                >
                  <Text style={[styles.chipText, inviteGroupId === g.id && styles.chipTextActive]}>
                    {g.name}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <TouchableOpacity style={styles.submitButton} onPress={createInvite} disabled={sending}>
              {sending ? (
                <ActivityIndicator color={colors.white} />
              ) : (
                <Text style={styles.submitText}>{strings.admin.inviteSend}</Text>
              )}
            </TouchableOpacity>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  actions: { flexDirection: 'row', gap: 10, paddingHorizontal: 20, marginBottom: 16 },
  actionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: colors.primary,
    paddingVertical: 12,
    borderRadius: 12,
  },
  actionSecondary: { backgroundColor: colors.primaryLight },
  actionText: { color: colors.white, fontSize: 14, fontFamily: fonts.semiBold },
  actionTextSecondary: { color: colors.primary },
  list: { paddingHorizontal: 20, paddingBottom: 32 },
  sectionTitle: {
    fontSize: 17,
    fontFamily: fonts.heading,
    color: colors.text,
    marginBottom: 12,
    marginTop: 8,
  },
  empty: { fontSize: 14, fontFamily: fonts.regular, color: colors.textMuted },
  studentCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 14,
    marginBottom: 10,
  },
  studentInfo: { flex: 1 },
  studentName: { fontSize: 16, fontFamily: fonts.semiBold, color: colors.text },
  studentMeta: { fontSize: 13, fontFamily: fonts.regular, color: colors.textMuted, marginTop: 2 },
  inviteCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 12,
    marginBottom: 10,
  },
  inviteEmail: { fontSize: 14, fontFamily: fonts.medium, color: colors.text },
  modalOverlay: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.4)' },
  modalCard: {
    backgroundColor: colors.card,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
    paddingBottom: 40,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  modalTitle: { fontSize: 20, fontFamily: fonts.heading, color: colors.text },
  input: {
    height: 50,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    fontSize: 15,
    fontFamily: fonts.regular,
    color: colors.text,
    marginBottom: 12,
    backgroundColor: colors.background,
  },
  groupLabel: { fontSize: 14, fontFamily: fonts.medium, color: colors.textMuted, marginBottom: 8 },
  groupChips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 20 },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.background,
  },
  chipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  chipText: { fontSize: 14, fontFamily: fonts.medium, color: colors.text },
  chipTextActive: { color: colors.white },
  submitButton: {
    backgroundColor: colors.primary,
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  submitText: { color: colors.white, fontSize: 16, fontFamily: fonts.semiBold },
});
