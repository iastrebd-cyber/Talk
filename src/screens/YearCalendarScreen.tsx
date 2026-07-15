import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, LayoutChangeEvent } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { X } from 'lucide-react-native';
import MonthGrid from '../components/MonthGrid';
import { CALENDAR_YEARS } from '../constants/holidays';
import { colors } from '../theme/colors';
import { fonts } from '../theme/typography';
import { strings } from '../constants/strings';

const MONTHS = Array.from({ length: 12 }, (_, i) => i);

// 4-column × 3-row grid, gap-free: tiles tile the whole area and touch edges.
const COLS = 4;
const ROWS = 3;
const TILE_PAD = 4;

// Rows of month indices: [[0,1,2,3],[4,5,6,7],[8,9,10,11]].
const MONTH_ROWS = Array.from({ length: ROWS }, (_, r) => MONTHS.slice(r * COLS, r * COLS + COLS));

interface Layout {
  cellSize: number;
  tileW: number;
  tileH: number;
}

// Fill mode: the 12 tiles tile the measured area exactly (no gaps), so months
// grow as large as fits and butt against each other. cellSize is the largest
// day cell that keeps a month's content inside its tileW×tileH slot.
function computeCalendarLayout(availW: number, availH: number): Layout {
  const tileW = availW / COLS;
  const tileH = availH / ROWS;

  const cellFromWidth = (tileW - 2 * TILE_PAD) / 7;
  // Vertical budget per tile: padding + month name + weekday header + 6 week rows.
  // Encoded as the linear coefficients 28 (constant) and 7.35 (per-cell) from the plan.
  const cellFromHeight = (tileH - 28) / 7.35;

  // No upper cap (months should grow to fill); min() keeps content within the slot.
  const cellSize = Math.max(8, Math.floor(Math.min(cellFromWidth, cellFromHeight)));

  return { cellSize, tileW, tileH };
}

// Full-year calendar (opened from the ☰ hamburger): 12 months on one screen,
// weekends and US federal holidays highlighted, with a 2026/2027 year switch.
export default function YearCalendarScreen() {
  const navigation = useNavigation();
  const [year, setYear] = useState(() => {
    const current = new Date().getFullYear();
    return CALENDAR_YEARS.includes(current) ? current : CALENDAR_YEARS[0];
  });
  const [area, setArea] = useState({ w: 0, h: 0 });

  const onGridLayout = (e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    if (width !== area.w || height !== area.h) setArea({ w: width, h: height });
  };

  const layout = area.h > 0 ? computeCalendarLayout(area.w, area.h) : null;

  const grid = layout && (
    <View style={styles.grid}>
      {MONTH_ROWS.map((row, ri) => (
        <View key={ri} style={styles.gridRow}>
          {row.map((m) => (
            <MonthGrid
              key={`${year}-${m}`}
              year={year}
              month={m}
              cellSize={layout.cellSize}
              tileWidth={layout.tileW}
              tileHeight={layout.tileH}
            />
          ))}
        </View>
      ))}
    </View>
  );

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.title}>{strings.calendar.title}</Text>
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          accessibilityLabel={strings.calendar.close}
        >
          <X size={26} color={colors.text} />
        </TouchableOpacity>
      </View>

      <View style={styles.controls}>
        <View style={styles.yearSwitch}>
          {CALENDAR_YEARS.map((y) => (
            <TouchableOpacity
              key={y}
              style={[styles.yearButton, y === year && styles.yearButtonActive]}
              onPress={() => setYear(y)}
            >
              <Text style={[styles.yearText, y === year && styles.yearTextActive]}>{y}</Text>
            </TouchableOpacity>
          ))}
        </View>
        <View style={styles.legend}>
          <View
            style={[
              styles.legendDot,
              { backgroundColor: colors.background, borderWidth: 1, borderColor: colors.border },
            ]}
          />
          <Text style={styles.legendText}>{strings.calendar.legendWeekend}</Text>
          <View style={[styles.legendDot, { backgroundColor: colors.accentLight }]} />
          <Text style={styles.legendText}>{strings.calendar.legendHoliday}</Text>
        </View>
      </View>

      <View style={styles.gridArea} onLayout={onGridLayout}>
        {grid}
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
    paddingVertical: 10,
  },
  title: { fontSize: 24, fontFamily: fonts.headingBold, color: colors.text },
  controls: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    marginBottom: 10,
  },
  yearSwitch: { flexDirection: 'row', gap: 8 },
  yearButton: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
  },
  yearButtonActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  yearText: { fontSize: 13, fontFamily: fonts.semiBold, color: colors.textMuted },
  yearTextActive: { color: colors.white },
  legend: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  legendDot: { width: 12, height: 12, borderRadius: 6 },
  legendText: { fontSize: 12, fontFamily: fonts.regular, color: colors.textMuted, marginRight: 8 },
  gridArea: { flex: 1, paddingBottom: 8 },
  grid: {},
  gridRow: { flexDirection: 'row' },
});
