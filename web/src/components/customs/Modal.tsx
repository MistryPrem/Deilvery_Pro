import { type ReactNode, useEffect } from 'react';
import { X } from 'lucide-react';
import type { BaseModalProps } from '@shared/components/customs/types';

export interface WebModalProps extends BaseModalProps<ReactNode> {
  maxWidth?: string;
}

export function Modal({ visible, onClose, title, subtitle, children, footer, maxWidth = '580px' }: WebModalProps) {
  useEffect(() => {
    if (!visible) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [visible, onClose]);

  if (!visible) return null;

  return (
    <div className="dp-modal-backdrop" onClick={onClose} role="dialog" aria-modal="true">
      <div className="card dp-modal-panel" style={{ maxWidth }} onClick={(e) => e.stopPropagation()}>
        <button type="button" className="dp-modal-close" onClick={onClose} aria-label="Close modal">
          <X size={18} />
        </button>
        {title && <h2 className="dp-modal-title">{title}</h2>}
        {subtitle && <p className="dp-modal-subtitle">{subtitle}</p>}
        <div className="dp-modal-body">{children}</div>
        {footer && <div className="dp-modal-footer">{footer}</div>}
      </div>
    </div>
  );
}
