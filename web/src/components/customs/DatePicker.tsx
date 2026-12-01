import { useEffect, useId, useRef, useState } from 'react';
import { Calendar as CalendarIcon, X } from 'lucide-react';
import type { BaseDatePickerProps } from '@shared/components/customs/types';
import { formatDisplayDate } from '@shared/utils/dateUtils';
import { CalendarInput } from './CalendarInput';

export function DatePicker({
  label,
  value,
  onChange,
  placeholder = 'Select date',
  minDate,
  maxDate,
  error,
  required = false,
  disabled = false,
  clearable = true,
}: BaseDatePickerProps) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  return (
    <div className="dp-field" ref={ref} style={{ position: 'relative' }}>
      {label && (
        <label className="dp-field-label" htmlFor={id}>
          {label}
          {required && <span className="dp-required"> *</span>}
        </label>
      )}
      <div className={`dp-select-trigger ${error ? 'dp-input-error' : ''} ${disabled ? 'dp-input-disabled' : ''}`}>
        <button
          id={id}
          type="button"
          disabled={disabled}
          className="dp-picker-btn"
          onClick={() => !disabled && setOpen((o) => !o)}
        >
          <CalendarIcon size={15} className="dp-picker-icon" />
          <span className={value ? '' : 'dp-placeholder'}>
            {value ? formatDisplayDate(value) : placeholder}
          </span>
        </button>
        {clearable && value && !disabled && (
          <button
            type="button"
            className="dp-input-action"
            onClick={() => onChange(null)}
            aria-label="Clear date"
          >
            <X size={14} />
          </button>
        )}
      </div>

      {open && (
        <div className="dp-popover dp-calendar-popover">
          <CalendarInput
            value={value}
            minDate={minDate}
            maxDate={maxDate}
            onChange={(d) => {
              onChange(d);
              setOpen(false);
            }}
          />
          <div className="dp-popover-footer">
            <button
              type="button"
              className="dp-link-btn"
              onClick={() => {
                onChange(new Date());
                setOpen(false);
              }}
            >
              Today
            </button>
            {clearable && (
              <button
                type="button"
                className="dp-link-btn"
                onClick={() => {
                  onChange(null);
                  setOpen(false);
                }}
              >
                Clear
              </button>
            )}
          </div>
        </div>
      )}

      {error && <span className="dp-field-error">{error}</span>}
    </div>
  );
}
