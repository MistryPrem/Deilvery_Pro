export type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger';
export type ButtonSize = 'sm' | 'md' | 'lg';
export type BadgeVariant = 'info' | 'success' | 'warning' | 'danger' | 'neutral';
export type ToastVariant = 'info' | 'success' | 'warning' | 'error';

export interface SelectOption {
  label: string;
  value: string;
  subtitle?: string;
  disabled?: boolean;
}

export interface BaseButtonProps<TNode = unknown> {
  title?: string;
  children?: TNode;
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  disabled?: boolean;
  fullWidth?: boolean;
  leftIcon?: TNode;
  rightIcon?: TNode;
  onPress?: () => void;
  accessibilityLabel?: string;
}

export interface BaseTextFieldProps<TNode = unknown> {
  label?: string;
  value: string;
  onChangeText: (value: string) => void;
  placeholder?: string;
  error?: string | null;
  helperText?: string;
  required?: boolean;
  disabled?: boolean;
  secureTextEntry?: boolean;
  multiline?: boolean;
  leftIcon?: TNode;
  rightIcon?: TNode;
  clearable?: boolean;
}

export interface BaseSelectFieldProps {
  label?: string;
  value: string;
  options: SelectOption[];
  onChange: (value: string) => void;
  placeholder?: string;
  error?: string | null;
  helperText?: string;
  required?: boolean;
  disabled?: boolean;
  searchable?: boolean;
}

export interface BaseCalendarInputProps {
  value: Date | null;
  onChange: (date: Date) => void;
  minDate?: Date | null;
  maxDate?: Date | null;
}

export interface BaseDatePickerProps {
  label?: string;
  value: Date | null;
  onChange: (date: Date | null) => void;
  placeholder?: string;
  minDate?: Date | null;
  maxDate?: Date | null;
  error?: string | null;
  required?: boolean;
  disabled?: boolean;
  clearable?: boolean;
}

export interface BaseTimePickerProps {
  label?: string;
  value: string; // "HH:mm"
  onChange: (value: string) => void;
  stepMinutes?: number;
  use24Hour?: boolean;
  placeholder?: string;
  error?: string | null;
  required?: boolean;
  disabled?: boolean;
}

export interface BaseDateTimePickerProps {
  label?: string;
  dateValue: Date | null;
  timeValue: string; // "HH:mm"
  onDateChange: (date: Date | null) => void;
  onTimeChange: (time: string) => void;
  minDate?: Date | null;
  maxDate?: Date | null;
  stepMinutes?: number;
  required?: boolean;
  error?: string | null;
}

export interface BaseBadgeProps {
  label: string;
  variant?: BadgeVariant;
  dot?: boolean;
}

export interface BaseCardProps<TNode = unknown> {
  title?: string;
  subtitle?: string;
  headerAction?: TNode;
  children?: TNode;
}

export interface BaseModalProps<TNode = unknown> {
  visible: boolean;
  onClose: () => void;
  title?: string;
  subtitle?: string;
  children?: TNode;
  footer?: TNode;
}

export interface BaseConfirmDialogProps {
  visible: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
  loading?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export interface ToastItem {
  id: string;
  title?: string;
  message: string;
  variant: ToastVariant;
  durationMs?: number;
}
