import React, { type ReactNode, useState } from 'react';
import {
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  type KeyboardTypeOptions,
} from 'react-native';
import { useSelector } from 'react-redux';
import { getPalette, RADII } from '@shared/theme/tokens';
import type { BaseTextFieldProps } from '@shared/components/customs/types';
import type { RootState } from '../../store';

export interface MobileTextFieldProps extends BaseTextFieldProps<ReactNode> {
  keyboardType?: KeyboardTypeOptions;
  autoCapitalize?: 'none' | 'sentences' | 'words' | 'characters';
}

export function TextField({
  label,
  value,
  onChangeText,
  placeholder,
  error,
  helperText,
  required = false,
  disabled = false,
  secureTextEntry = false,
  multiline = false,
  leftIcon,
  rightIcon,
  clearable = false,
  keyboardType = 'default',
  autoCapitalize = 'sentences',
}: MobileTextFieldProps) {
  const isDark = useSelector((s: RootState) => s.theme.isDark);
  const palette = getPalette(isDark);
  const [hideSecret, setHideSecret] = useState(secureTextEntry);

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
          styles.inputBox,
          {
            backgroundColor: palette.inputBg,
            borderColor: error ? palette.danger : palette.border,
            opacity: disabled ? 0.6 : 1,
          },
        ]}
      >
        {leftIcon ? <View style={styles.iconSlot}>{leftIcon}</View> : null}
        <TextInput
          style={[
            styles.input,
            { color: palette.text },
            multiline && styles.multilineInput,
          ]}
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={palette.textMuted}
          editable={!disabled}
          secureTextEntry={secureTextEntry ? hideSecret : false}
          multiline={multiline}
          keyboardType={keyboardType}
          autoCapitalize={autoCapitalize}
        />
        {clearable && value.length > 0 && !disabled ? (
          <TouchableOpacity onPress={() => onChangeText('')} style={styles.actionBtn}>
            <Text style={{ color: palette.textMuted, fontSize: 13, fontWeight: '700' }}>✕</Text>
          </TouchableOpacity>
        ) : null}
        {secureTextEntry ? (
          <TouchableOpacity onPress={() => setHideSecret((prev) => !prev)} style={styles.actionBtn}>
            <Text style={{ color: palette.primary, fontSize: 12, fontWeight: '700' }}>
              {hideSecret ? 'Show' : 'Hide'}
            </Text>
          </TouchableOpacity>
        ) : null}
        {rightIcon ? <View style={styles.iconSlot}>{rightIcon}</View> : null}
      </View>

      {error ? (
        <Text style={[styles.errorText, { color: palette.danger }]}>{error}</Text>
      ) : helperText ? (
        <Text style={[styles.helperText, { color: palette.textMuted }]}>{helperText}</Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { marginBottom: 14, width: '100%' },
  label: { fontSize: 12, fontWeight: '700', marginBottom: 6 },
  inputBox: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: RADII.md,
    paddingHorizontal: 12,
  },
  input: {
    flex: 1,
    paddingVertical: 11,
    fontSize: 15,
  },
  multilineInput: {
    minHeight: 80,
    textAlignVertical: 'top',
  },
  iconSlot: { marginHorizontal: 4 },
  actionBtn: { paddingHorizontal: 6, paddingVertical: 4 },
  errorText: { fontSize: 12, fontWeight: '600', marginTop: 4 },
  helperText: { fontSize: 12, marginTop: 4 },
});
