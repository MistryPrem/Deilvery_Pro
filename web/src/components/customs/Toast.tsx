import { createContext, type ReactNode, useCallback, useContext, useState } from 'react';
import { AlertCircle, CheckCircle2, Info, X, AlertTriangle } from 'lucide-react';
import type { ToastItem, ToastVariant } from '@shared/components/customs/types';

interface ToastContextValue {
  showToast: (message: string, variant?: ToastVariant, title?: string) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const removeToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback((message: string, variant: ToastVariant = 'info', title?: string) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev, { id, message, variant, title }]);
    setTimeout(() => removeToast(id), 4000);
  }, [removeToast]);

  const iconFor = (variant: ToastVariant) => {
    switch (variant) {
      case 'success': return <CheckCircle2 size={18} color="var(--success)" />;
      case 'error': return <AlertCircle size={18} color="var(--danger)" />;
      case 'warning': return <AlertTriangle size={18} color="var(--warning)" />;
      default: return <Info size={18} color="var(--primary)" />;
    }
  };

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      <div className="dp-toast-stack">
        {toasts.map((t) => (
          <div
            key={t.id}
            role={t.variant === 'error' ? 'alert' : 'status'}
            aria-live={t.variant === 'error' ? 'assertive' : 'polite'}
            className={`dp-toast dp-toast-${t.variant}`}
          >
            {iconFor(t.variant)}
            <div style={{ flex: 1 }}>
              {t.title && <div className="dp-toast-title">{t.title}</div>}
              <div className="dp-toast-msg">{t.message}</div>
            </div>
            <button type="button" className="dp-input-action" onClick={() => removeToast(t.id)} aria-label="Dismiss">
              <X size={14} />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext);
  if (!ctx) return { showToast: () => {} };
  return ctx;
}
