import { startOfDay, subDays, subMonths, subYears } from 'date-fns';

export const inputDatePresets = [
  'last_7_days',
  'last_30_days',
  'last_3_months',
  'last_year',
] as const;

export type InputDatePreset = (typeof inputDatePresets)[number];

export const isInputDatePreset = (value: unknown): value is InputDatePreset =>
  inputDatePresets.some((preset) => preset === value);

const STARTS: Record<InputDatePreset, (now: Date) => Date> = {
  last_7_days: (now) => subDays(now, 7),
  last_30_days: (now) => subDays(now, 30),
  last_3_months: (now) => subMonths(now, 3),
  last_year: (now) => subYears(now, 1),
};

// Since the start of that day, as "New" does: the same all day, so the
// counts and the list ask for the same thing.
export const publishedSince = (preset: InputDatePreset, now = new Date()) =>
  startOfDay(STARTS[preset](now)).toISOString();
