import React, { useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useSelector } from 'react-redux';
import { getPalette, RADII } from '@shared/theme/tokens';
import type { BaseCalendarInputProps } from '@shared/components/customs/types';
import {
  buildCalendarMonthGrid,
  isSameDay,
  MONTH_NAMES,
  WEEKDAY_LABELS,
} from '@shared/utils/dateUtils';
import type { RootState } from '../../store';

export function CalendarInput({ value, onChange, minDate, maxDate }: BaseCalendarInputProps) {
  const isDark = useSelector((s: RootState) => s.theme.isDark);
  const palette = getPalette(isDark);

  const initial = value ?? new Date();
  const [viewYear, setViewYear] = useState(initial.getFullYear());
  const [viewMonth, setViewMonth] = useState(initial.getMonth());

  const days = buildCalendarMonthGrid(viewYear, viewMonth, minDate, maxDate);

  const prevMonth = () => {
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear((y) => y - 1);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const nextMonth = () => {
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear((y) => y + 1);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: palette.card, borderColor: palette.border }]}>
      <View style={styles.header}>
        <TouchableOpacity
          style={[styles.navBtn, { backgroundColor: palette.surfaceSubtle, borderColor: palette.border }]}
          onPress={prevMonth}
        >
          <Text style={{ color: palette.text, fontWeight: '800', fontSize: 16 }}>‹</Text>
        </TouchableOpacity>
        <Text style={[styles.monthTitle, { color: palette.text }]}>
          {MONTH_NAMES[viewMonth]} {viewYear}
        </Text>
        <TouchableOpacity
          style={[styles.navBtn, { backgroundColor: palette.surfaceSubtle, borderColor: palette.border }]}
          onPress={nextMonth}
        >
          <Text style={{ color: palette.text, fontWeight: '800', fontSize: 16 }}>›</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.weekRow}>
        {WEEKDAY_LABELS.map((w) => (
          <Text key={w} style={[styles.weekLabel, { color: palette.textMuted }]}>
            {w}
          </Text>
        ))}
      </View>

      <View style={styles.grid}>
        {days.map((cell) => {
          const selected = isSameDay(cell.date, value);
          return (
            <TouchableOpacity
              key={cell.isoDate}
              disabled={cell.isDisabled}
              onPress={() => onChange(cell.date)}
              style={[
                styles.dayCell,
                cell.isToday && !selected && { borderWidth: 1, borderColor: palette.primary },
                selected && { backgroundColor: palette.primary },
                cell.isDisabled && { opacity: 0.3 },
              ]}
            >
              <Text
                style={[
                  styles.dayText,
                  { color: selected ? '#ffffff' : cell.isCurrentMonth ? palette.text : palette.textMuted },
                  !cell.isCurrentMonth && !selected && { opacity: 0.45 },
                  selected && { fontWeight: '800' },
                ]}
              >
                {cell.dayOfMonth}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderRadius: RADII.lg,
    borderWidth: 1,
    padding: 12,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  navBtn: {
    width: 32,
    height: 32,
    borderRadius: RADII.sm,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  monthTitle: { fontSize: 15, fontWeight: '800' },
  weekRow: { flexDirection: 'row', marginBottom: 6 },
  weekLabel: { width: '14.28%', textAlign: 'center', fontSize: 11, fontWeight: '700' },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  dayCell: {
    width: '14.28%',
    height: 38,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: RADII.sm,
    marginVertical: 1,
  },
  dayText: { fontSize: 13, fontWeight: '600' },
});
