import { getLocalTimeZone } from 'design-system/dates';

// "GMT+1" for the platform's time zone, shown only when it differs from the
// admin's own, so the time they pick is not read in the wrong zone. Taken at
// the picked moment, since summer time can change it.
const offsetLabel = (
  timeZone: string,
  at: Date,
  localTimeZone = getLocalTimeZone()
) => {
  const format = (zone: string) =>
    new Intl.DateTimeFormat('en', {
      timeZone: zone,
      timeZoneName: 'shortOffset',
    })
      .formatToParts(at)
      .find(({ type }) => type === 'timeZoneName')?.value;

  const offset = format(timeZone);
  return offset !== format(localTimeZone) ? offset : undefined;
};

export default offsetLabel;
