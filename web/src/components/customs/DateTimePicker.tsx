import type { BaseDateTimePickerProps } from '@shared/components/customs/types';
import { DatePicker } from './DatePicker';
import { TimePicker } from './TimePicker';

export function DateTimePicker({
  label,
  dateValue,
  timeValue,
  onDateChange,
  onTimeChange,
  minDate,
  maxDate,
  stepMinutes = 30,
  required = false,
  error,
}: BaseDateTimePickerProps) {
  return (
    <div className="dp-field">
      {label && (
        <span className="dp-field-label">
          {label}
          {required && <span className="dp-required"> *</span>}
        </span>
      )}
      <div className="dp-datetime-row">
        <DatePicker
          value={dateValue}
          onChange={onDateChange}
          minDate={minDate}
          maxDate={maxDate}
          placeholder="Date"
          clearable={!required}
        />
        <TimePicker
          value={timeValue}
          onChange={onTimeChange}
          stepMinutes={stepMinutes}
          placeholder="Time"
        />
      </div>
      {error && <span className="dp-field-error">{error}</span>}
    </div>
  );
}
