import type { BadgeVariant, BaseBadgeProps } from '@shared/components/customs/types';

const VARIANT_CLASSES: Record<BadgeVariant, string> = {
  info: 'badge-info',
  success: 'badge-success',
  warning: 'badge-warning',
  danger: 'badge-danger',
  neutral: '',
};

export function Badge({ label, variant = 'neutral', dot = false }: BaseBadgeProps) {
  return (
    <span className={`badge ${VARIANT_CLASSES[variant]} ${dot ? 'dp-badge-dot-wrap' : ''}`.trim()}>
      {dot && <span className={`dp-badge-dot dp-dot-${variant}`} />}
      {label}
    </span>
  );
}
