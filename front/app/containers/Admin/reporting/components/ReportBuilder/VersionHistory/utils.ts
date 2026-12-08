import { differenceInCalendarDays, startOfDay } from 'date-fns';

import { ReportEdit } from 'api/report_edits/types';

export type DayGroup = {
  // The start of the local day the entries were last changed on.
  day: Date;
  edits: ReportEdit[];
};

// Keeps the order of the entries, which arrive newest first.
export const groupByDay = (edits: ReportEdit[]): DayGroup[] =>
  edits.reduce<DayGroup[]>((groups, edit) => {
    const day = startOfDay(new Date(edit.attributes.ended_at));
    const group = groups[groups.length - 1];

    if (groups.length > 0 && group.day.getTime() === day.getTime()) {
      group.edits.push(edit);
    } else {
      groups.push({ day, edits: [edit] });
    }
    return groups;
  }, []);

export const daysAgo = (day: Date, now: Date) =>
  differenceInCalendarDays(now, day);
