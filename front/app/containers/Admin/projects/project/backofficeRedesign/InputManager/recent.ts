import { startOfDay, subDays } from 'date-fns';

// "New" on Manage: since the start of the day a week ago. The same all day,
// so the counts and the list ask for the same thing.
export const recentSince = () =>
  startOfDay(subDays(new Date(), 7)).toISOString();
