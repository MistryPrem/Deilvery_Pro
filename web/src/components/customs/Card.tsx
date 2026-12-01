import type { CSSProperties, ReactNode } from 'react';
import type { BaseCardProps } from '@shared/components/customs/types';

export interface WebCardProps extends BaseCardProps<ReactNode> {
  className?: string;
  style?: CSSProperties;
}

export function Card({ title, subtitle, headerAction, children, className = '', style }: WebCardProps) {
  return (
    <div className={`card ${className}`.trim()} style={style}>
      {(title || subtitle || headerAction) && (
        <div className="dp-card-header">
          <div>
            {title && <h2 className="dp-card-heading">{title}</h2>}
            {subtitle && <p className="dp-card-sub">{subtitle}</p>}
          </div>
          {headerAction && <div>{headerAction}</div>}
        </div>
      )}
      {children}
    </div>
  );
}
