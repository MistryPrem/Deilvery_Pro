import { useEffect, useId, useRef, useState } from 'react';
import { Check, Clock } from 'lucide-react';
import type { BaseTimePickerProps } from '@shared/components/customs/types';
import { generateTimeSlots } from '@shared/utils/dateUtils';

export function TimePicker({
  label,
  value,
  onChange,
  stepMinutes = 30,
  use24Hour = false,
  placeholder = 'Select time',
  error,
  required = false,
  disabled = false,
}: BaseTimePickerProps) {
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

  const slots = generateTimeSlots(stepMinutes, use24Hour);
  const current = slots.find((s) => s.value === value);

  return (
    <div className="dp-field" ref={ref} style={{ position: 'relative' }}>
      {label && (
        <label className="dp-field-label" htmlFor={id}>
          {label}
          {required && <span className="dp-required"> *</span>}
        </label>
      )}
      <button
        id={id}
        type="button"
        disabled={disabled}
        onClick={() => !disabled && setOpen((o) => !o)}
        className={`dp-select-trigger ${error ? 'dp-input-error' : ''} ${disabled ? 'dp-input-disabled' : ''}`}
      >
        <span style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
          <Clock size={15} className="dp-picker-icon" />
          <span className={current ? '' : 'dp-placeholder'}>
            {current ? current.label : value || placeholder}
          </span>
        </span>
      </button>

      {open && (
        <div className="dp-popover dp-time-popover">
          <div className="dp-select-list">
            {slots.map((slot) => {
              const selected = slot.value === value;
              return (
                <button
                  key={slot.value}
                  type="button"
                  className={`dp-select-option ${selected ? 'dp-select-option-active' : ''}`}
                  onClick={() => {
                    onChange(slot.value);
                    setOpen(false);
                  }}
                >
                  <span>{slot.label}</span>
                  {selected && <Check size={14} />}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {error && <span className="dp-field-error">{error}</span>}
    </div>
  );
}
