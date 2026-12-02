import React, { useRef, useState } from 'react';
import { PanResponder, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useSelector } from 'react-redux';
import { getPalette, RADII } from '@shared/theme/tokens';
import type { RootState } from '../../store';

export interface SignaturePoint {
  x: number;
  y: number;
}

export interface SignaturePadProps {
  onChange: (points: SignaturePoint[]) => void;
}

export function SignaturePad({ onChange }: SignaturePadProps) {
  const isDark = useSelector((s: RootState) => s.theme.isDark);
  const palette = getPalette(isDark);
  const [points, setPoints] = useState<SignaturePoint[]>([]);
  const pointsRef = useRef<SignaturePoint[]>([]);

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderGrant: (evt) => {
        const { locationX, locationY } = evt.nativeEvent;
        const next = [...pointsRef.current, { x: locationX, y: locationY }];
        pointsRef.current = next;
        setPoints(next);
        onChange(next);
      },
      onPanResponderMove: (evt) => {
        const { locationX, locationY } = evt.nativeEvent;
        const next = [...pointsRef.current, { x: locationX, y: locationY }];
        pointsRef.current = next;
        setPoints(next);
        onChange(next);
      },
    }),
  ).current;

  const handleClear = () => {
    pointsRef.current = [];
    setPoints([]);
    onChange([]);
  };

  return (
    <View style={styles.wrap}>
      <View style={styles.header}>
        <Text style={[styles.label, { color: palette.textMuted }]}>CUSTOMER SIGNATURE PAD</Text>
        <TouchableOpacity onPress={handleClear}>
          <Text style={{ color: palette.primary, fontSize: 12, fontWeight: '700' }}>Clear</Text>
        </TouchableOpacity>
      </View>

      <View
        {...panResponder.panHandlers}
        style={[
          styles.canvas,
          { backgroundColor: palette.inputBg, borderColor: palette.border },
        ]}
      >
        {points.length === 0 ? (
          <Text style={[styles.hint, { color: palette.textMuted }]}>Sign here with finger</Text>
        ) : null}
        {points.map((pt, idx) => (
          <View
            key={idx}
            style={[
              styles.dot,
              {
                left: pt.x - 2,
                top: pt.y - 2,
                backgroundColor: palette.primary,
              },
            ]}
          />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginBottom: 14 },
  header: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 },
  label: { fontSize: 11, fontWeight: '800', letterSpacing: 0.5 },
  canvas: {
    height: 120,
    borderWidth: 1,
    borderRadius: RADII.md,
    overflow: 'hidden',
    position: 'relative',
    justifyContent: 'center',
    alignItems: 'center',
  },
  hint: { fontSize: 13 },
  dot: { position: 'absolute', width: 4, height: 4, borderRadius: 2 },
});
