import React from 'react';

import { CalendarDate, Time } from '@internationalized/date';

import { render, screen, userEvent } from 'utils/testUtils/rtl';

import { DateRow, TimeRangeRow } from '.';

describe('DateRow', () => {
  it('opens the calendar from the whole field and hands back the picked day', async () => {
    const user = userEvent.setup();
    const onChange = jest.fn();
    render(
      <DateRow
        aria-label="Date"
        value={new CalendarDate(2026, 11, 14)}
        onChange={onChange}
      />
    );

    await user.click(screen.getByRole('button', { name: /14 Nov 2026/ }));
    await user.click(
      await screen.findByRole('button', { name: /20 November 2026/ })
    );

    expect(onChange).toHaveBeenCalledWith(new CalendarDate(2026, 11, 20));
  });

  it('shows the placeholder without a date', () => {
    render(
      <DateRow
        aria-label="Date"
        value={null}
        onChange={jest.fn()}
        placeholder="Pick a date"
      />
    );

    expect(
      screen.getByRole('button', { name: /Pick a date/ })
    ).toBeInTheDocument();
  });
});

describe('TimeRangeRow', () => {
  const times = {
    start: {
      'aria-label': 'Start time',
      value: new Time(14),
      onChange: jest.fn(),
    },
    end: { 'aria-label': 'End time', value: new Time(13), onChange: jest.fn() },
  };

  it('marks the end time invalid and describes it with the error', () => {
    render(
      <TimeRangeRow
        aria-label="Time"
        start={times.start}
        end={times.end}
        errorMessage="The end time must be after the start."
      />
    );

    const [endHour] = screen.getAllByRole('spinbutton', {
      name: /End time/,
    });
    expect(endHour).toHaveAttribute('aria-invalid', 'true');
    expect(endHour).toHaveAccessibleDescription(
      /The end time must be after the start\./
    );
    expect(
      screen.getAllByRole('spinbutton', { name: /Start time/ })[0]
    ).not.toHaveAttribute('aria-invalid');
  });

  it('shows no error when the range is valid', () => {
    render(
      <TimeRangeRow aria-label="Time" start={times.start} end={times.end} />
    );

    expect(
      screen.queryByText('The end time must be after the start.')
    ).not.toBeInTheDocument();
    expect(
      screen.getAllByRole('spinbutton', { name: /End time/ })[0]
    ).not.toHaveAttribute('aria-invalid');
  });
});
