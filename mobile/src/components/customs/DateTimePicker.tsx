import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useSelector } from 'react-redux';
import { getPalette } from '@shared/theme/tokens';
import type { BaseDateTimePickerProps } from '@shared/components/customs/types';
import type { RootState } from '../../store';
import { DatePicker } from './DatePicker';
import { TimePicker } from './TimePicker';

export function DateTimePicker({
  label,
  dateValue,
  timeValue,
  onDateChange,
  onTimeChange,
  minDate,
  maxDate,
  stepMinutes = 30,
  required = false,
  error,
}: BaseDateTimePickerProps) {
  const isDark = useSelector((s: RootState) => s.theme.isDark);
  const palette = getPalette(isDark);

  return (
    <View style={styles.wrapper}>
      {label ? (
        <Text style={[styles.label, { color: palette.text }]}>
          {label}
          {required ? <Text style={{ color: palette.danger }}> *</Text> : null}
        </Text>
      ) : null}
      <View style={styles.row}>
        <View style={{ flex: 1.2 }}>
          <DatePicker
            value={dateValue}
            onChange={onDateChange}
            minDate={minDate}
            maxDate={maxDate}
            placeholder="Date"
            clearable={!required}
          />
        </View>
        <View style={{ flex: 1 }}>
          <TimePicker
            value={timeValue}
            onChange={onTimeChange}
            stepMinutes={stepMinutes}
            placeholder="Time"
          />
        </View>
      </View>
      {error ? <Text style={[styles.error, { color: palette.danger }]}>{error}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { width: '100%' },
  label: { fontSize: 12, fontWeight: '700', marginBottom: 6 },
  row: { flexDirection: 'row', gap: 10 },
  error: { fontSize: 12, fontWeight: '600', marginTop: -8, marginBottom: 10 },
});
