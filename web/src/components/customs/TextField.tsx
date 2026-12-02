import { type ReactNode, useId, useState } from 'react';
import { Eye, EyeOff, X } from 'lucide-react';
import type { BaseTextFieldProps } from '@shared/components/customs/types';

export interface WebTextFieldProps extends BaseTextFieldProps<ReactNode> {
  type?: 'text' | 'email' | 'password' | 'number' | 'tel';
  step?: string;
  onEnter?: () => void;
}

export function TextField({
  label,
  value,
  onChangeText,
  placeholder,
  error,
  helperText,
  required = false,
  disabled = false,
  secureTextEntry = false,
  multiline = false,
  leftIcon,
  rightIcon,
  clearable = false,
  type = 'text',
  step,
  onEnter,
}: WebTextFieldProps) {
  const id = useId();
  const errorId = `${id}-error`;
  const helperId = `${id}-helper`;
  const [showSecret, setShowSecret] = useState(false);

  const isPassword = secureTextEntry || type === 'password';
  const effectiveType = isPassword ? (showSecret ? 'text' : 'password') : type;
  const describedBy = error ? errorId : helperText ? helperId : undefined;

  return (
    <div className="dp-field">
      {label && (
        <label className="dp-field-label" htmlFor={id}>
          {label}
          {required && <span className="dp-required"> *</span>}
        </label>
      )}
      <div className={`dp-input-wrap ${error ? 'dp-input-error' : ''} ${disabled ? 'dp-input-disabled' : ''}`}>
        {leftIcon && <span className="dp-input-icon-left">{leftIcon}</span>}
        {multiline ? (
          <textarea
            id={id}
            className="dp-input-control dp-textarea"
            value={value}
            onChange={(e) => onChangeText(e.target.value)}
            placeholder={placeholder}
            disabled={disabled}
            required={required}
            aria-invalid={Boolean(error)}
            aria-describedby={describedBy}
            rows={3}
          />
        ) : (
          <input
            id={id}
            className="dp-input-control"
            type={effectiveType}
            step={step}
            value={value}
            onChange={(e) => onChangeText(e.target.value)}
            placeholder={placeholder}
            disabled={disabled}
            required={required}
            aria-invalid={Boolean(error)}
            aria-describedby={describedBy}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && onEnter) {
                e.preventDefault();
                onEnter();
              }
            }}
          />
        )}
        {clearable && value && !disabled && (
          <button
            type="button"
            className="dp-input-action"
            onClick={() => onChangeText('')}
            aria-label="Clear field"
          >
            <X size={14} />
          </button>
        )}
        {isPassword && (
          <button
            type="button"
            className="dp-input-action"
            onClick={() => setShowSecret((prev) => !prev)}
            aria-label={showSecret ? 'Hide password' : 'Show password'}
          >
            {showSecret ? <EyeOff size={15} /> : <Eye size={15} />}
          </button>
        )}
        {rightIcon && <span className="dp-input-icon-right">{rightIcon}</span>}
      </div>
      {error ? (
        <span id={errorId} role="alert" className="dp-field-error">{error}</span>
      ) : helperText ? (
        <span id={helperId} className="dp-field-helper">{helperText}</span>
      ) : null}
    </div>
  );
}
