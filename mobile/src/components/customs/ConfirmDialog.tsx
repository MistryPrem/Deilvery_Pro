import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useSelector } from 'react-redux';
import { getPalette } from '@shared/theme/tokens';
import type { BaseConfirmDialogProps } from '@shared/components/customs/types';
import type { RootState } from '../../store';
import { Button } from './Button';
import { Modal } from './Modal';

export function ConfirmDialog({
  visible,
  title,
  message,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  destructive = false,
  loading = false,
  onConfirm,
  onCancel,
}: BaseConfirmDialogProps) {
  const isDark = useSelector((s: RootState) => s.theme.isDark);
  const palette = getPalette(isDark);

  return (
    <Modal
      visible={visible}
      onClose={onCancel}
      title={title}
      footer={
        <View style={styles.actions}>
          <View style={{ flex: 1 }}>
            <Button title={cancelLabel} variant="secondary" onPress={onCancel} disabled={loading} fullWidth />
          </View>
          <View style={{ flex: 1 }}>
            <Button
              title={confirmLabel}
              variant={destructive ? 'danger' : 'primary'}
              onPress={onConfirm}
              loading={loading}
              fullWidth
            />
          </View>
        </View>
      }
    >
      <Text style={[styles.message, { color: palette.textMuted }]}>{message}</Text>
    </Modal>
  );
}

const styles = StyleSheet.create({
  message: { fontSize: 14, lineHeight: 20 },
  actions: { flexDirection: 'row', gap: 10 },
});
