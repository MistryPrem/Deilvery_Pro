import React, { useState } from 'react';
import {
  FlatList,
  Modal,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSelector } from 'react-redux';
import { getPalette, RADII } from '@shared/theme/tokens';
import type { BaseSelectFieldProps } from '@shared/components/customs/types';
import type { RootState } from '../../store';

export function SelectField({
  label,
  value,
  options,
  onChange,
  placeholder = 'Select an option',
  error,
  helperText,
  required = false,
  disabled = false,
  searchable = false,
}: BaseSelectFieldProps) {
  const isDark = useSelector((s: RootState) => s.theme.isDark);
  const palette = getPalette(isDark);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');

  const selected = options.find((o) => o.value === value);
  const filtered = searchable && query.trim()
    ? options.filter((o) => o.label.toLowerCase().includes(query.toLowerCase()))
    : options;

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
        <Text style={{ color: selected ? palette.text : palette.textMuted, fontSize: 15 }}>
          {selected ? selected.label : placeholder}
        </Text>
        <Text style={{ color: palette.textMuted, fontSize: 14 }}>▾</Text>
      </TouchableOpacity>

      {error ? (
        <Text style={[styles.errorText, { color: palette.danger }]}>{error}</Text>
      ) : helperText ? (
        <Text style={[styles.helperText, { color: palette.textMuted }]}>{helperText}</Text>
      ) : null}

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
              <Text style={[styles.sheetTitle, { color: palette.text }]}>{label || 'Select Option'}</Text>
              <TouchableOpacity onPress={() => setOpen(false)}>
                <Text style={{ color: palette.primary, fontWeight: '700', fontSize: 14 }}>Done</Text>
              </TouchableOpacity>
            </View>

            {searchable ? (
              <TextInput
                style={[styles.searchInput, { backgroundColor: palette.inputBg, borderColor: palette.border, color: palette.text }]}
                placeholder="Search..."
                placeholderTextColor={palette.textMuted}
                value={query}
                onChangeText={setQuery}
              />
            ) : null}

            <FlatList
              data={filtered}
              keyExtractor={(item) => item.value}
              style={{ maxHeight: 280 }}
              renderItem={({ item }) => {
                const isSelected = item.value === value;
                return (
                  <TouchableOpacity
                    disabled={item.disabled}
                    style={[
                      styles.optionRow,
                      { borderBottomColor: palette.border },
                      isSelected && { backgroundColor: palette.primarySubtle },
                    ]}
                    onPress={() => {
                      onChange(item.value);
                      setOpen(false);
                      setQuery('');
                    }}
                  >
                    <View>
                      <Text style={{ color: isSelected ? palette.primary : palette.text, fontWeight: isSelected ? '700' : '500', fontSize: 15 }}>
                        {item.label}
                      </Text>
                      {item.subtitle ? (
                        <Text style={{ color: palette.textMuted, fontSize: 12 }}>{item.subtitle}</Text>
                      ) : null}
                    </View>
                    {isSelected ? <Text style={{ color: palette.primary, fontWeight: '800' }}>✓</Text> : null}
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
    justifyContent: 'space-between',
    borderWidth: 1,
    borderRadius: RADII.md,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  errorText: { fontSize: 12, fontWeight: '600', marginTop: 4 },
  helperText: { fontSize: 12, marginTop: 4 },
  backdrop: { flex: 1, justifyContent: 'flex-end' },
  sheet: {
    borderTopLeftRadius: RADII.xl,
    borderTopRightRadius: RADII.xl,
    borderWidth: 1,
    padding: 18,
  },
  sheetHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  sheetTitle: { fontSize: 17, fontWeight: '800' },
  searchInput: {
    borderWidth: 1,
    borderRadius: RADII.md,
    paddingHorizontal: 12,
    paddingVertical: 9,
    marginBottom: 10,
  },
  optionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 13,
    paddingHorizontal: 10,
    borderBottomWidth: 1,
    borderRadius: 8,
  },
});
