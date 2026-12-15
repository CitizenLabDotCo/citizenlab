import { startOfDay, subDays, subMonths, subYears } from 'date-fns';

import { recentSince } from './recent';

export const inputDatePresets = [
  'last_7_days',
  'last_30_days',
  'last_3_months',
  'last_year',
] as const;

export type InputDatePreset = (typeof inputDatePresets)[number];

export const isInputDatePreset = (value: unknown): value is InputDatePreset =>
  inputDatePresets.some((preset) => preset === value);

const sinceStartOfDay = (date: Date) => startOfDay(date).toISOString();

// Since the start of that day, as "New" does: the same all day, so the
// counts and the list ask for the same thing. Last 7 days is "New"'s week.
const SINCE: Record<InputDatePreset, (now: Date) => string> = {
  last_7_days: recentSince,
  last_30_days: (now) => sinceStartOfDay(subDays(now, 30)),
  last_3_months: (now) => sinceStartOfDay(subMonths(now, 3)),
  last_year: (now) => sinceStartOfDay(subYears(now, 1)),
};

export const publishedSince = (preset: InputDatePreset, now = new Date()) =>
  SINCE[preset](now);
