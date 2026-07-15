import React from 'react';
import { Text, StyleSheet, View } from 'react-native';
import { colors } from '../theme/colors';
import { fonts } from '../theme/typography';
import { strings } from '../constants/strings';
import { AttendanceStatus } from '../types/db';

const STATUS_COLORS: Record<AttendanceStatus, { bg: string; fg: string }> = {
  present: { bg: colors.successLight, fg: colors.success },
  absent: { bg: colors.dangerLight, fg: colors.danger },
  late: { bg: colors.accentLight, fg: colors.accent },
  excused: { bg: colors.primaryLight, fg: colors.primary },
};

export default function StatusPill({ status }: { status: AttendanceStatus }) {
  const c = STATUS_COLORS[status];
  return (
    <View style={[styles.pill, { backgroundColor: c.bg }]}>
      <Text style={[styles.text, { color: c.fg }]}>{strings.status[status]}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  pill: { paddingHorizontal: 12, paddingVertical: 5, borderRadius: 999 },
  text: { fontSize: 13, fontFamily: fonts.semiBold },
});
