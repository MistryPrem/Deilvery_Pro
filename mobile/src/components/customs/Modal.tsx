import React, { type ReactNode } from 'react';
import {
  Modal as RNModal,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSelector } from 'react-redux';
import { getPalette, RADII } from '@shared/theme/tokens';
import type { BaseModalProps } from '@shared/components/customs/types';
import type { RootState } from '../../store';

export function Modal({ visible, onClose, title, subtitle, children, footer }: BaseModalProps<ReactNode>) {
  const isDark = useSelector((s: RootState) => s.theme.isDark);
  const palette = getPalette(isDark);

  return (
    <RNModal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <TouchableOpacity
        style={[styles.overlay, { backgroundColor: palette.overlay }]}
        activeOpacity={1}
        onPress={onClose}
      >
        <View
          style={[styles.panel, { backgroundColor: palette.card, borderColor: palette.border }]}
          onStartShouldSetResponder={() => true}
        >
          <View style={styles.header}>
            <View style={{ flex: 1 }}>
              {title ? <Text style={[styles.title, { color: palette.text }]}>{title}</Text> : null}
              {subtitle ? <Text style={[styles.subtitle, { color: palette.textMuted }]}>{subtitle}</Text> : null}
            </View>
            <TouchableOpacity
              onPress={onClose}
              style={[styles.closeBtn, { backgroundColor: palette.surfaceSubtle, borderColor: palette.border }]}
            >
              <Text style={{ color: palette.textMuted, fontWeight: '800' }}>✕</Text>
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.body} showsVerticalScrollIndicator={false}>
            {children}
          </ScrollView>

          {footer ? (
            <View style={[styles.footer, { borderTopColor: palette.border }]}>{footer}</View>
          ) : null}
        </View>
      </TouchableOpacity>
    </RNModal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, justifyContent: 'center', padding: 18 },
  panel: {
    borderRadius: RADII.xl,
    borderWidth: 1,
    padding: 20,
    maxHeight: '85%',
  },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 14 },
  title: { fontSize: 18, fontWeight: '800' },
  subtitle: { fontSize: 12, marginTop: 3 },
  closeBtn: {
    width: 30,
    height: 30,
    borderRadius: RADII.sm,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 10,
  },
  body: { flexGrow: 0 },
  footer: { marginTop: 14, paddingTop: 12, borderTopWidth: 1 },
});
