import { differenceInCalendarDays } from 'date-fns';

import { capitalize } from 'utils/textUtils';

// Within a week: "Today", "Yesterday", "3 days ago". Older: the date, with
// the year only when it is not this year.
const relativeDay = (date: Date, locale: string, now = new Date()) => {
  const days = differenceInCalendarDays(now, date);

  if (days >= 0 && days < 7) {
    return capitalize(
      new Intl.RelativeTimeFormat(locale, { numeric: 'auto' }).format(
        -days,
        'day'
      )
    );
  }

  return new Intl.DateTimeFormat(locale, {
    day: 'numeric',
    month: 'short',
    year: date.getFullYear() === now.getFullYear() ? undefined : 'numeric',
  }).format(date);
};

export default relativeDay;
