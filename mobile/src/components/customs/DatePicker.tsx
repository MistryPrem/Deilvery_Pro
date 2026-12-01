import React, { useState } from 'react';
import { Modal, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useSelector } from 'react-redux';
import { getPalette, RADII } from '@shared/theme/tokens';
import type { BaseDatePickerProps } from '@shared/components/customs/types';
import { formatDisplayDate } from '@shared/utils/dateUtils';
import type { RootState } from '../../store';
import { CalendarInput } from './CalendarInput';

export function DatePicker({
  label,
  value,
  onChange,
  placeholder = 'Select date',
  minDate,
  maxDate,
  error,
  required = false,
  disabled = false,
  clearable = true,
}: BaseDatePickerProps) {
  const isDark = useSelector((s: RootState) => s.theme.isDark);
  const palette = getPalette(isDark);
  const [open, setOpen] = useState(false);

  return (
    <View style={styles.wrapper}>
      {label ? (
        <Text style={[styles.label, { color: palette.text }]}>
          {label}
          {required ? <Text style={{ color: palette.danger }}> *</Text> : null}
        </Text>
      ) : null}

      <View
        style={[
          styles.trigger,
          {
            backgroundColor: palette.inputBg,
            borderColor: error ? palette.danger : palette.border,
            opacity: disabled ? 0.6 : 1,
          },
        ]}
      >
        <TouchableOpacity
          style={styles.triggerBtn}
          disabled={disabled}
          onPress={() => setOpen(true)}
        >
          <Text style={{ fontSize: 15 }}>📅</Text>
          <Text style={{ color: value ? palette.text : palette.textMuted, fontSize: 15 }}>
            {value ? formatDisplayDate(value) : placeholder}
          </Text>
        </TouchableOpacity>
        {clearable && value && !disabled ? (
          <TouchableOpacity onPress={() => onChange(null)} style={styles.clearBtn}>
            <Text style={{ color: palette.textMuted, fontWeight: '700' }}>✕</Text>
          </TouchableOpacity>
        ) : null}
      </View>

      {error ? <Text style={[styles.errorText, { color: palette.danger }]}>{error}</Text> : null}

      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <TouchableOpacity
          style={[styles.backdrop, { backgroundColor: palette.overlay }]}
          activeOpacity={1}
          onPress={() => setOpen(false)}
        >
          <View
            style={[styles.modalCard, { backgroundColor: palette.surface, borderColor: palette.border }]}
            onStartShouldSetResponder={() => true}
          >
            <CalendarInput
              value={value}
              minDate={minDate}
              maxDate={maxDate}
              onChange={(d) => {
                onChange(d);
                setOpen(false);
              }}
            />
            <View style={styles.footer}>
              <TouchableOpacity
                onPress={() => {
                  onChange(new Date());
                  setOpen(false);
                }}
              >
                <Text style={{ color: palette.primary, fontWeight: '700', fontSize: 14 }}>Today</Text>
              </TouchableOpacity>
              {clearable ? (
                <TouchableOpacity
                  onPress={() => {
                    onChange(null);
                    setOpen(false);
                  }}
                >
                  <Text style={{ color: palette.textMuted, fontWeight: '700', fontSize: 14 }}>Clear</Text>
                </TouchableOpacity>
              ) : null}
              <TouchableOpacity onPress={() => setOpen(false)}>
                <Text style={{ color: palette.text, fontWeight: '700', fontSize: 14 }}>Close</Text>
              </TouchableOpacity>
            </View>
          </View>
        </TouchableOpacity>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { marginBottom: 14, width: '100%' },
  label: { fontSize: 12, fontWeight: '700', marginBottom: 6 },
  trigger: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: RADII.md,
    paddingHorizontal: 12,
  },
  triggerBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 11 },
  clearBtn: { padding: 6 },
  errorText: { fontSize: 12, fontWeight: '600', marginTop: 4 },
  backdrop: { flex: 1, justifyContent: 'center', padding: 20 },
  modalCard: { borderRadius: RADII.xl, borderWidth: 1, padding: 14 },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingTop: 12,
    paddingHorizontal: 8,
  },
});
