import { describe, it, expect, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { Provider } from 'react-redux';
import { MemoryRouter } from 'react-router-dom';
import { buildCalendarMonthGrid, generateTimeSlots } from '@shared/utils/dateUtils';
import { validators } from '@shared/utils/validators';
import { Button, CalendarInput, DatePicker, TextField, TimePicker } from '../components/customs';
import { store } from '../store';
import { AppRoutes } from '../App';

describe('DeliveryPro Web App & Custom UI Library', () => {
  it('redirects unauthenticated users to LoginPage', () => {
    render(
      <Provider store={store}>
        <MemoryRouter initialEntries={['/']}>
          <AppRoutes />
        </MemoryRouter>
      </Provider>
    );
    expect(screen.getByText(/Sign In to Console/i)).toBeTruthy();
    expect(screen.getByRole('button', { name: /Sign In to DeliveryPro/i })).toBeTruthy();
  });

  it('builds 42-cell calendar grid and 30-min time slots from shared utils', () => {
    const grid = buildCalendarMonthGrid(2026, 11);
    expect(grid.length).toBe(42);
    const slots = generateTimeSlots(30, false);
    expect(slots.length).toBe(48);
    expect(slots[0].value).toBe('00:00');
  });

  it('validates email and required fields with shared validators', () => {
    expect(validators.required('Email')('')).toBe('Email is required.');
    expect(validators.email('bad-email')).toBe('Please enter a valid email address.');
    expect(validators.email('driver@deliverypro.dev')).toBeNull();
  });

  it('renders custom Button, TextField, DatePicker, TimePicker, and CalendarInput', () => {
    const onPress = vi.fn();
    const onDateChange = vi.fn();
    const onTimeChange = vi.fn();

    render(
      <div>
        <Button onPress={onPress}>Save Changes</Button>
        <TextField label="Recipient" value="" onChangeText={() => {}} required error="Required" />
        <DatePicker label="Dispatch Date" value={new Date(2026, 11, 1)} onChange={onDateChange} />
        <TimePicker label="Dispatch Time" value="10:00" onChange={onTimeChange} />
        <CalendarInput value={new Date(2026, 11, 1)} onChange={onDateChange} />
      </div>
    );

    fireEvent.click(screen.getByRole('button', { name: /Save Changes/i }));
    expect(onPress).toHaveBeenCalledTimes(1);
    expect(screen.getByText('Required')).toBeTruthy();
    expect(screen.getByText(/December 2026/i)).toBeTruthy();
  });
});
