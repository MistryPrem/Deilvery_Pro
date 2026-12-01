import React, { useState } from 'react';
import { FlatList, Modal, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useSelector } from 'react-redux';
import { getPalette, RADII } from '@shared/theme/tokens';
import type { BaseTimePickerProps } from '@shared/components/customs/types';
import { generateTimeSlots } from '@shared/utils/dateUtils';
import type { RootState } from '../../store';

export function TimePicker({
  label,
  value,
  onChange,
  stepMinutes = 30,
  use24Hour = false,
  placeholder = 'Select time',
  error,
  required = false,
  disabled = false,
}: BaseTimePickerProps) {
  const isDark = useSelector((s: RootState) => s.theme.isDark);
  const palette = getPalette(isDark);
  const [open, setOpen] = useState(false);

  const slots = generateTimeSlots(stepMinutes, use24Hour);
  const current = slots.find((s) => s.value === value);

  return (
    <View style={styles.wrapper}>
      {label ? (
        <Text style={[styles.label, { color: palette.text }]}>
          {label}
          {required ? <Text style={{ color: palette.danger }}> *</Text> : null}
        </Text>
      ) : null}

      <TouchableOpacity
        disabled={disabled}
        onPress={() => setOpen(true)}
        style={[
          styles.trigger,
          {
            backgroundColor: palette.inputBg,
            borderColor: error ? palette.danger : palette.border,
            opacity: disabled ? 0.6 : 1,
          },
        ]}
      >
        <Text style={{ fontSize: 15 }}>🕒</Text>
        <Text style={{ color: current ? palette.text : palette.textMuted, fontSize: 15 }}>
          {current ? current.label : value || placeholder}
        </Text>
      </TouchableOpacity>

      {error ? <Text style={[styles.errorText, { color: palette.danger }]}>{error}</Text> : null}

      <Modal visible={open} transparent animationType="slide" onRequestClose={() => setOpen(false)}>
        <TouchableOpacity
          style={[styles.backdrop, { backgroundColor: palette.overlay }]}
          activeOpacity={1}
          onPress={() => setOpen(false)}
        >
          <View
            style={[styles.sheet, { backgroundColor: palette.card, borderColor: palette.border }]}
            onStartShouldSetResponder={() => true}
          >
            <View style={styles.sheetHeader}>
              <Text style={[styles.sheetTitle, { color: palette.text }]}>{label || 'Select Time'}</Text>
              <TouchableOpacity onPress={() => setOpen(false)}>
                <Text style={{ color: palette.primary, fontWeight: '700' }}>Close</Text>
              </TouchableOpacity>
            </View>
            <FlatList
              data={slots}
              keyExtractor={(item) => item.value}
              style={{ maxHeight: 300 }}
              renderItem={({ item }) => {
                const selected = item.value === value;
                return (
                  <TouchableOpacity
                    style={[
                      styles.slotRow,
                      { borderBottomColor: palette.border },
                      selected && { backgroundColor: palette.primarySubtle },
                    ]}
                    onPress={() => {
                      onChange(item.value);
                      setOpen(false);
                    }}
                  >
                    <Text style={{ color: selected ? palette.primary : palette.text, fontWeight: selected ? '700' : '500', fontSize: 15 }}>
                      {item.label}
                    </Text>
                    {selected ? <Text style={{ color: palette.primary, fontWeight: '800' }}>✓</Text> : null}
                  </TouchableOpacity>
                );
              }}
            />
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
    gap: 8,
    borderWidth: 1,
    borderRadius: RADII.md,
    paddingHorizontal: 14,
    paddingVertical: 11,
  },
  errorText: { fontSize: 12, fontWeight: '600', marginTop: 4 },
  backdrop: { flex: 1, justifyContent: 'flex-end' },
  sheet: { borderTopLeftRadius: RADII.xl, borderTopRightRadius: RADII.xl, borderWidth: 1, padding: 18 },
  sheetHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  sheetTitle: { fontSize: 17, fontWeight: '800' },
  slotRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 12, paddingHorizontal: 10, borderBottomWidth: 1, borderRadius: 8 },
});
