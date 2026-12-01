import React, { type ReactNode } from 'react';
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  TouchableOpacity,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { useSelector } from 'react-redux';
import { getPalette, RADII } from '@shared/theme/tokens';
import type { BaseButtonProps, ButtonSize, ButtonVariant } from '@shared/components/customs/types';
import type { RootState } from '../../store';

export interface MobileButtonProps extends BaseButtonProps<ReactNode> {
  style?: StyleProp<ViewStyle>;
}

const PADDING_MAP: Record<ButtonSize, { paddingVertical: number; paddingHorizontal: number; fontSize: number }> = {
  sm: { paddingVertical: 8, paddingHorizontal: 12, fontSize: 13 },
  md: { paddingVertical: 12, paddingHorizontal: 16, fontSize: 15 },
  lg: { paddingVertical: 15, paddingHorizontal: 20, fontSize: 16 },
};

export function Button({
  title,
  children,
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  fullWidth = false,
  leftIcon,
  rightIcon,
  onPress,
  accessibilityLabel,
  style,
}: MobileButtonProps) {
  const isDark = useSelector((s: RootState) => s.theme.isDark);
  const palette = getPalette(isDark);
  const isDisabled = disabled || loading;
  const sizeSpec = PADDING_MAP[size];

  const variantStyle: Record<ButtonVariant, { bg: string; border: string; text: string }> = {
    primary: { bg: palette.primary, border: palette.primary, text: '#ffffff' },
    secondary: { bg: palette.surfaceSubtle, border: palette.border, text: palette.text },
    outline: { bg: 'transparent', border: palette.primary, text: palette.primary },
    ghost: { bg: 'transparent', border: 'transparent', text: palette.textMuted },
    danger: { bg: palette.danger, border: palette.danger, text: '#ffffff' },
  };

  const colors = variantStyle[variant];

  return (
    <TouchableOpacity
      activeOpacity={0.78}
      disabled={isDisabled}
      onPress={onPress}
      accessibilityLabel={accessibilityLabel ?? title}
      accessibilityRole="button"
      style={[
        styles.base,
        {
          backgroundColor: colors.bg,
          borderColor: colors.border,
          paddingVertical: sizeSpec.paddingVertical,
          paddingHorizontal: sizeSpec.paddingHorizontal,
          opacity: isDisabled ? 0.55 : 1,
          width: fullWidth ? '100%' : undefined,
        },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator size="small" color={colors.text} />
      ) : (
        leftIcon
      )}
      {children ? (
        typeof children === 'string' ? (
          <Text style={[styles.label, { color: colors.text, fontSize: sizeSpec.fontSize }]}>
            {children}
          </Text>
        ) : (
          children
        )
      ) : (
        <Text style={[styles.label, { color: colors.text, fontSize: sizeSpec.fontSize }]}>
          {title}
        </Text>
      )}
      {!loading && rightIcon}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  base: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderRadius: RADII.md,
    borderWidth: 1,
  },
  label: {
    fontWeight: '700',
  },
});
