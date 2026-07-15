import React, { useMemo } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { format, getDaysInMonth, startOfMonth, getDay, isToday } from 'date-fns';
import { colors } from '../theme/colors';
import { fonts } from '../theme/typography';
import { US_FEDERAL_HOLIDAYS } from '../constants/holidays';

const WEEKDAYS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

const clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, n));

interface Props {
  year: number;
  month: number; // 0-based
  cellSize?: number; // day cell size in px; drives all proportional sizing
  tileHeight?: number; // fixed outer height for uniform tiles in a grid
  tileWidth?: number; // fixed outer width; enables flush grid mode (tiles touch, no radius)
}

// Lightweight month calendar: weekends and US federal holidays highlighted.
// Sizes proportionally to `cellSize` so 12 of these can fit on one screen.
export default function MonthGrid({ year, month, cellSize = 36, tileHeight, tileWidth }: Props) {
  const weeks = useMemo(() => {
    const first = startOfMonth(new Date(year, month, 1));
    const leading = getDay(first); // 0 = Sunday
    const total = getDaysInMonth(first);
    const cells: (number | null)[] = [
      ...Array<null>(leading).fill(null),
      ...Array.from({ length: total }, (_, i) => i + 1),
    ];
    while (cells.length % 7 !== 0) cells.push(null);
    const rows: (number | null)[][] = [];
    for (let i = 0; i < cells.length; i += 7) rows.push(cells.slice(i, i + 7));
    return rows;
  }, [year, month]);

  // Everything that depends on cellSize is computed here (StyleSheet is static).
  const d = useMemo(() => {
    const cellMV = cellSize < 20 ? 0.5 : 1;
    const dayFont = clamp(Math.round(cellSize * 0.6), 9, 13);
    const weekdayFont = clamp(Math.round(cellSize * 0.5), 7, 11);
    const monthFont = clamp(Math.round(cellSize * 0.62), 10, 16);
    const pad = clamp(Math.round(cellSize * 0.25), 4, 14);
    return {
      container: {
        padding: pad,
        // Flush grid mode: tiles butt against each other, so square off the
        // corners and use a hairline to keep adjacent white cards distinct.
        borderRadius: tileWidth ? 0 : clamp(Math.round(cellSize * 0.4), 8, 16),
        ...(tileWidth
          ? {
              width: tileWidth,
              borderWidth: StyleSheet.hairlineWidth,
              borderColor: colors.border,
            }
          : null),
        ...(tileHeight
          ? { height: tileHeight, justifyContent: 'center' as const, marginBottom: 0 }
          : null),
      },
      monthName: {
        fontSize: monthFont,
        lineHeight: monthFont + 1,
        marginBottom: clamp(Math.round(cellSize * 0.1), 2, 8),
      },
      weekday: {
        width: cellSize,
        fontSize: weekdayFont,
        lineHeight: weekdayFont + 1,
        marginBottom: clamp(Math.round(cellSize * 0.08), 2, 4),
      },
      day: {
        width: cellSize,
        height: cellSize,
        borderRadius: cellSize / 2,
        marginVertical: cellMV,
      },
      dayText: { fontSize: dayFont, lineHeight: dayFont },
      todayBorder: cellSize < 20 ? 1.5 : 2,
    };
  }, [cellSize, tileHeight, tileWidth]);

  return (
    <View style={[styles.container, d.container]}>
      <Text style={[styles.monthName, d.monthName]}>
        {format(new Date(year, month, 1), 'MMMM')}
      </Text>
      <View style={styles.weekRow}>
        {WEEKDAYS.map((wd, i) => (
          <Text
            key={i}
            style={[styles.weekday, d.weekday, (i === 0 || i === 6) && styles.weekendText]}
          >
            {wd}
          </Text>
        ))}
      </View>
      {weeks.map((week, wi) => (
        <View key={wi} style={styles.weekRow}>
          {week.map((day, di) => {
            if (day === null) return <View key={di} style={[styles.day, d.day]} />;
            const date = new Date(year, month, day);
            const iso = format(date, 'yyyy-MM-dd');
            const isWeekend = di === 0 || di === 6;
            const holiday = US_FEDERAL_HOLIDAYS[iso];
            return (
              <View
                key={di}
                style={[
                  styles.day,
                  d.day,
                  isWeekend && styles.weekendDay,
                  !!holiday && styles.holidayDay,
                  isToday(date) && [styles.today, { borderWidth: d.todayBorder }],
                ]}
              >
                <Text
                  style={[
                    styles.dayText,
                    d.dayText,
                    isWeekend && styles.weekendText,
                    !!holiday && styles.holidayText,
                  ]}
                >
                  {day}
                </Text>
              </View>
            );
          })}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.card,
    marginBottom: 14,
  },
  monthName: {
    fontFamily: fonts.heading,
    color: colors.primary,
    textAlign: 'center',
  },
  weekRow: { flexDirection: 'row', justifyContent: 'center' },
  weekday: {
    textAlign: 'center',
    fontFamily: fonts.semiBold,
    color: colors.textMuted,
  },
  day: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayText: { fontFamily: fonts.regular, color: colors.text },
  weekendDay: { backgroundColor: colors.background },
  weekendText: { color: colors.textMuted },
  holidayDay: { backgroundColor: colors.accentLight },
  holidayText: { color: '#B45309', fontFamily: fonts.semiBold },
  today: { borderColor: colors.primary },
});
