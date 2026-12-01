import type { ReactNode } from 'react';
import { Inbox } from 'lucide-react';

export interface EmptyStateProps {
  title: string;
  description?: string;
  icon?: ReactNode;
  action?: ReactNode;
}

export function EmptyState({ title, description, icon, action }: EmptyStateProps) {
  return (
    <div className="dp-empty-state">
      <div className="dp-empty-icon">{icon ?? <Inbox size={36} />}</div>
      <h3 className="dp-empty-title">{title}</h3>
      {description && <p className="dp-empty-desc">{description}</p>}
      {action && <div style={{ marginTop: '1rem' }}>{action}</div>}
    </div>
  );
}
