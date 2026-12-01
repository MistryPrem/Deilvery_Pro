import React, { type ReactNode } from 'react';
import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { useSelector } from 'react-redux';
import { getPalette, RADII } from '@shared/theme/tokens';
import type { BaseCardProps } from '@shared/components/customs/types';
import type { RootState } from '../../store';

export interface MobileCardProps extends BaseCardProps<ReactNode> {
  style?: StyleProp<ViewStyle>;
}

export function Card({ title, subtitle, headerAction, children, style }: MobileCardProps) {
  const isDark = useSelector((s: RootState) => s.theme.isDark);
  const palette = getPalette(isDark);

  return (
    <View style={[styles.card, { backgroundColor: palette.card, borderColor: palette.border }, style]}>
      {(title || subtitle || headerAction) ? (
        <View style={styles.header}>
          <View style={{ flex: 1 }}>
            {title ? <Text style={[styles.title, { color: palette.text }]}>{title}</Text> : null}
            {subtitle ? <Text style={[styles.subtitle, { color: palette.textMuted }]}>{subtitle}</Text> : null}
          </View>
          {headerAction}
        </View>
      ) : null}
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: RADII.lg,
    borderWidth: 1,
    padding: 16,
    marginBottom: 14,
    shadowColor: '#000',
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 10,
  },
  title: { fontSize: 16, fontWeight: '800' },
  subtitle: { fontSize: 12, marginTop: 2 },
});
