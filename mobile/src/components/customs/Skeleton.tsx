import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useSelector } from 'react-redux';
import { getPalette, RADII } from '@shared/theme/tokens';
import type { RootState } from '../../store';

export function Skeleton({ rows = 4 }: { rows?: number }) {
  const isDark = useSelector((s: RootState) => s.theme.isDark);
  const palette = getPalette(isDark);

  return (
    <View style={styles.wrap}>
      {Array.from({ length: rows }).map((_, i) => (
        <View
          key={i}
          style={[
            styles.bar,
            { backgroundColor: palette.surfaceSubtle, width: `${92 - (i % 3) * 14}%` },
          ]}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 10, paddingVertical: 12 },
  bar: { height: 18, borderRadius: RADII.sm },
});
