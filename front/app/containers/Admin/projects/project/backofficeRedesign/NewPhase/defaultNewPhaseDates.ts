import { addDays, addMinutes, max, startOfDay } from 'date-fns';

import { IPhaseData } from 'api/phases/types';

import { PhaseDates } from 'containers/Admin/projects/project/phaseSetup/components/PhaseDatePicker';

import { convertToTimeZoneISO, getDateInTimezone } from 'utils/dateUtils';

// Four weeks, counting the first and the last day.
const DEFAULT_LENGTH_IN_DAYS = 27;

// Dates a new phase starts with: four weeks from tomorrow, or from the day after
// the timeline's last phase ends. The picker saves a range from 00:00 on its
// first day to 23:59 on its last, so these do too. None when a timeline phase
// has no end, since a new phase after it would have to end it first.
const defaultNewPhaseDates = ({
  phases,
  standalone,
  timeZone,
  now = new Date(),
}: {
  phases: IPhaseData[];
  standalone: boolean;
  timeZone: string;
  now?: Date;
}): PhaseDates => {
  const timelinePhases = standalone
    ? []
    : phases.filter(
        (phase) => phase.attributes.placement_type !== 'standalone'
      );

  if (timelinePhases.some((phase) => !phase.attributes.end_at)) return {};

  const today = getDateInTimezone(now.toISOString(), timeZone);
  if (!today) return {};

  // A phase ending at 23:59 frees the next day; one ending at 00:00 frees that day.
  const firstFreeDays = timelinePhases.flatMap((phase) => {
    const end = getDateInTimezone(phase.attributes.end_at, timeZone);
    return end ? [startOfDay(addMinutes(end, 1))] : [];
  });

  const start = max([startOfDay(addDays(today, 1)), ...firstFreeDays]);
  const end = addDays(start, DEFAULT_LENGTH_IN_DAYS);
  end.setHours(23, 59, 0, 0);

  return {
    start_at: convertToTimeZoneISO(start, timeZone),
    end_at: convertToTimeZoneISO(end, timeZone),
  };
};

export default defaultNewPhaseDates;
