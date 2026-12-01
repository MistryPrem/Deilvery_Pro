import React, { createContext, type ReactNode, useCallback, useContext, useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useSelector } from 'react-redux';
import { getPalette, RADII } from '@shared/theme/tokens';
import type { ToastItem, ToastVariant } from '@shared/components/customs/types';
import type { RootState } from '../../store';

interface ToastContextValue {
  showToast: (message: string, variant?: ToastVariant, title?: string) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

export function ToastProvider({ children }: { children: ReactNode }) {
  const isDark = useSelector((s: RootState) => s.theme.isDark);
  const palette = getPalette(isDark);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const dismiss = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback((message: string, variant: ToastVariant = 'info', title?: string) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev, { id, message, variant, title }]);
    setTimeout(() => dismiss(id), 3500);
  }, [dismiss]);

  const accentFor = (v: ToastVariant) => {
    switch (v) {
      case 'success': return palette.success;
      case 'error': return palette.danger;
      case 'warning': return palette.warning;
      default: return palette.primary;
    }
  };

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      <View style={styles.stack} pointerEvents="box-none">
        {toasts.map((t) => (
          <View
            key={t.id}
            style={[
              styles.toast,
              {
                backgroundColor: palette.surfaceElevated,
                borderColor: palette.border,
                borderLeftColor: accentFor(t.variant),
              },
            ]}
          >
            <View style={{ flex: 1 }}>
              {t.title ? <Text style={[styles.title, { color: palette.text }]}>{t.title}</Text> : null}
              <Text style={[styles.msg, { color: palette.textMuted }]}>{t.message}</Text>
            </View>
            <TouchableOpacity onPress={() => dismiss(t.id)} style={{ padding: 4 }}>
              <Text style={{ color: palette.textMuted, fontWeight: '700' }}>✕</Text>
            </TouchableOpacity>
          </View>
        ))}
      </View>
    </ToastContext.Provider>
  );
}

export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext);
  if (!ctx) return { showToast: () => {} };
  return ctx;
}

const styles = StyleSheet.create({
  stack: {
    position: 'absolute',
    bottom: 24,
    left: 16,
    right: 16,
    gap: 8,
    zIndex: 999,
  },
  toast: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    borderLeftWidth: 4,
    borderRadius: RADII.md,
    padding: 12,
    shadowColor: '#000',
    shadowOpacity: 0.16,
    shadowRadius: 8,
    elevation: 4,
  },
  title: { fontSize: 13, fontWeight: '800', marginBottom: 2 },
  msg: { fontSize: 12, fontWeight: '500' },
});
