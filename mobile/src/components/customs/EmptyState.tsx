import React, { type ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useSelector } from 'react-redux';
import { getPalette } from '@shared/theme/tokens';
import type { RootState } from '../../store';

export interface EmptyStateProps {
  title: string;
  description?: string;
  icon?: string;
  action?: ReactNode;
}

export function EmptyState({ title, description, icon = '📭', action }: EmptyStateProps) {
  const isDark = useSelector((s: RootState) => s.theme.isDark);
  const palette = getPalette(isDark);

  return (
    <View style={styles.container}>
      <Text style={styles.icon}>{icon}</Text>
      <Text style={[styles.title, { color: palette.text }]}>{title}</Text>
      {description ? <Text style={[styles.desc, { color: palette.textMuted }]}>{description}</Text> : null}
      {action ? <View style={{ marginTop: 14 }}>{action}</View> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { alignItems: 'center', justifyContent: 'center', paddingVertical: 48, paddingHorizontal: 20 },
  icon: { fontSize: 38, marginBottom: 10 },
  title: { fontSize: 16, fontWeight: '800', textAlign: 'center' },
  desc: { fontSize: 13, textAlign: 'center', marginTop: 4, lineHeight: 18 },
});
