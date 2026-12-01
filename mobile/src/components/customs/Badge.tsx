import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useSelector } from 'react-redux';
import { getPalette, RADII } from '@shared/theme/tokens';
import type { BadgeVariant, BaseBadgeProps } from '@shared/components/customs/types';
import type { RootState } from '../../store';

export function Badge({ label, variant = 'neutral', dot = false }: BaseBadgeProps) {
  const isDark = useSelector((s: RootState) => s.theme.isDark);
  const palette = getPalette(isDark);

  const colorMap: Record<BadgeVariant, { bg: string; fg: string }> = {
    info: { bg: palette.infoSubtle, fg: palette.info },
    success: { bg: palette.successSubtle, fg: palette.success },
    warning: { bg: palette.warningSubtle, fg: palette.warning },
    danger: { bg: palette.dangerSubtle, fg: palette.danger },
    neutral: { bg: palette.surfaceSubtle, fg: palette.textMuted },
  };

  const c = colorMap[variant];

  return (
    <View style={[styles.pill, { backgroundColor: c.bg }]}>
      {dot ? <View style={[styles.dot, { backgroundColor: c.fg }]} /> : null}
      <Text style={[styles.text, { color: c.fg }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: RADII.full,
  },
  dot: { width: 6, height: 6, borderRadius: 3 },
  text: { fontSize: 11, fontWeight: '800' },
});
