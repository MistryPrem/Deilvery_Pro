import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { Loader2 } from 'lucide-react';
import type { BaseButtonProps, ButtonSize, ButtonVariant } from '@shared/components/customs/types';

export interface WebButtonProps
  extends Omit<BaseButtonProps<ReactNode>, 'onPress'>,
    Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children' | 'title'> {
  onPress?: () => void;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary: 'dp-btn-primary',
  secondary: 'dp-btn-secondary',
  outline: 'dp-btn-outline',
  ghost: 'dp-btn-ghost',
  danger: 'dp-btn-danger',
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: 'dp-btn-sm',
  md: 'dp-btn-md',
  lg: 'dp-btn-lg',
};

export function Button({
  title,
  children,
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  fullWidth = false,
  leftIcon,
  rightIcon,
  onPress,
  onClick,
  type = 'button',
  className = '',
  style,
  accessibilityLabel,
  ...rest
}: WebButtonProps) {
  const isDisabled = disabled || loading;

  const handleClick: ButtonHTMLAttributes<HTMLButtonElement>['onClick'] = (e) => {
    if (isDisabled) return;
    onPress?.();
    onClick?.(e);
  };

  return (
    <button
      type={type}
      disabled={isDisabled}
      aria-label={accessibilityLabel ?? title}
      onClick={handleClick}
      className={`dp-btn ${VARIANT_CLASSES[variant]} ${SIZE_CLASSES[size]} ${fullWidth ? 'dp-btn-full' : ''} ${className}`.trim()}
      style={style}
      {...rest}
    >
      {loading ? <Loader2 size={16} className="dp-spin" /> : leftIcon}
      <span>{children ?? title}</span>
      {!loading && rightIcon}
    </button>
  );
}
