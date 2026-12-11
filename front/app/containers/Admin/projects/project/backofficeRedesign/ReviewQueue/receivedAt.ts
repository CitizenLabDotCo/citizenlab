import { differenceInCalendarDays } from 'date-fns';

import dayFirstLocale from 'design-system/DateField/dayFirstLocale';

import relativeDay from '../SurveyResponseManager/relativeDay';

// When a message came in, as the queue says it: "Today, 09:12" and
// "Yesterday, 18:40" with the 24-hour time, older days as "28 Nov" (with the
// year from another year). Unlike a response's day, there is no "3 days ago".
const receivedAt = (date: Date, locale: string, now = new Date()) => {
  const days = differenceInCalendarDays(now, date);
  const dateLocale = dayFirstLocale(locale);

  if (days === 0 || days === 1) {
    const time = new Intl.DateTimeFormat(dateLocale, {
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
    }).format(date);
    return `${relativeDay(date, locale, now)}, ${time}`;
  }

  return new Intl.DateTimeFormat(dateLocale, {
    day: 'numeric',
    month: 'short',
    year: date.getFullYear() === now.getFullYear() ? undefined : 'numeric',
  }).format(date);
};

export default receivedAt;
