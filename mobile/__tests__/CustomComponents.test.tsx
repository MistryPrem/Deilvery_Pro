import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import { Provider } from 'react-redux';
import { buildCalendarMonthGrid, generateTimeSlots } from '@shared/utils/dateUtils';
import { validators } from '@shared/utils/validators';
import { store } from '../src/store';
import { Button, CalendarInput, DatePicker, TextField, TimePicker } from '../src/components/customs';

test('shared calendar and validator utilities work in mobile test environment', () => {
  expect(buildCalendarMonthGrid(2026, 11)).toHaveLength(42);
  expect(generateTimeSlots(30)).toHaveLength(48);
  expect(validators.email('driver@deliverypro.dev')).toBeNull();
  expect(validators.positiveNumber('Amount')('-5')).toBe('Amount must be greater than 0.');
});

test('custom mobile UI components render without crashing', async () => {
  await ReactTestRenderer.act(async () => {
    ReactTestRenderer.create(
      <Provider store={store}>
        <>
          <Button title="Confirm Delivery" onPress={() => {}} />
          <TextField label="Tracking #" value="TRK-100" onChangeText={() => {}} />
          <DatePicker label="Date" value={new Date(2026, 11, 1)} onChange={() => {}} />
          <TimePicker label="Time" value="09:30" onChange={() => {}} />
          <CalendarInput value={new Date(2026, 11, 1)} onChange={() => {}} />
        </>
      </Provider>,
    );
  });
});
