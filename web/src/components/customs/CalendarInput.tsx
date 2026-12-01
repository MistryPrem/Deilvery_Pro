import { useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { BaseCalendarInputProps } from '@shared/components/customs/types';
import {
  buildCalendarMonthGrid,
  isSameDay,
  MONTH_NAMES,
  WEEKDAY_LABELS,
} from '@shared/utils/dateUtils';

export function CalendarInput({ value, onChange, minDate, maxDate }: BaseCalendarInputProps) {
  const initial = value ?? new Date();
  const [viewYear, setViewYear] = useState(initial.getFullYear());
  const [viewMonth, setViewMonth] = useState(initial.getMonth());

  const days = buildCalendarMonthGrid(viewYear, viewMonth, minDate, maxDate);

  const prevMonth = () => {
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear((y) => y - 1);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const nextMonth = () => {
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear((y) => y + 1);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  return (
    <div className="dp-calendar">
      <div className="dp-calendar-header">
        <button type="button" className="dp-cal-nav" onClick={prevMonth} aria-label="Previous month">
          <ChevronLeft size={16} />
        </button>
        <span className="dp-cal-title">
          {MONTH_NAMES[viewMonth]} {viewYear}
        </span>
        <button type="button" className="dp-cal-nav" onClick={nextMonth} aria-label="Next month">
          <ChevronRight size={16} />
        </button>
      </div>

      <div className="dp-calendar-weekdays">
        {WEEKDAY_LABELS.map((w) => (
          <span key={w} className="dp-cal-weekday">{w}</span>
        ))}
      </div>

      <div className="dp-calendar-grid">
        {days.map((cell) => {
          const selected = isSameDay(cell.date, value);
          return (
            <button
              key={cell.isoDate}
              type="button"
              disabled={cell.isDisabled}
              onClick={() => onChange(cell.date)}
              className={[
                'dp-cal-day',
                !cell.isCurrentMonth ? 'dp-cal-day-muted' : '',
                cell.isToday ? 'dp-cal-day-today' : '',
                selected ? 'dp-cal-day-selected' : '',
              ].filter(Boolean).join(' ')}
            >
              {cell.dayOfMonth}
            </button>
          );
        })}
      </div>
    </div>
  );
}
