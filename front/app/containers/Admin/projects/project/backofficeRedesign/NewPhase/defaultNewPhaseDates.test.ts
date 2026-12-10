import { IPhaseData } from 'api/phases/types';

import defaultNewPhaseDates from './defaultNewPhaseDates';

const phase = (
  end_at: string | null,
  placement_type: 'on_timeline' | 'standalone' = 'on_timeline'
) =>
  ({
    attributes: {
      start_at: '2026-11-01T00:00:00.000Z',
      end_at,
      placement_type,
    },
  } as IPhaseData);

const timeZone = 'Europe/Brussels';
// 2 December 2026, 10:00 in Brussels.
const now = new Date('2026-12-02T09:00:00.000Z');

describe('defaultNewPhaseDates', () => {
  it('runs four weeks from tomorrow when the project has no phases', () => {
    expect(
      defaultNewPhaseDates({ phases: [], standalone: false, timeZone, now })
    ).toEqual({
      // 3 December 00:00 to 30 December 23:59, Brussels time.
      start_at: '2026-12-02T23:00:00.000Z',
      end_at: '2026-12-30T22:59:00.000Z',
    });
  });

  it('starts the day after the last phase ends at 23:59', () => {
    expect(
      defaultNewPhaseDates({
        // 10 January 23:59 in Brussels.
        phases: [phase('2027-01-10T22:59:00.000Z')],
        standalone: false,
        timeZone,
        now,
      })
    ).toEqual({
      start_at: '2027-01-10T23:00:00.000Z',
      end_at: '2027-02-07T22:59:00.000Z',
    });
  });

  it('starts on the day a phase ending at midnight frees', () => {
    expect(
      defaultNewPhaseDates({
        // 11 January 00:00 in Brussels.
        phases: [phase('2027-01-10T23:00:00.000Z')],
        standalone: false,
        timeZone,
        now,
      }).start_at
    ).toBe('2027-01-10T23:00:00.000Z');
  });

  it('starts the next day when the last phase ends during the day', () => {
    expect(
      defaultNewPhaseDates({
        // 10 January 15:30 in Brussels.
        phases: [phase('2027-01-10T14:30:00.000Z')],
        standalone: false,
        timeZone,
        now,
      }).start_at
    ).toBe('2027-01-10T23:00:00.000Z');
  });

  it('starts tomorrow when every phase has ended', () => {
    expect(
      defaultNewPhaseDates({
        phases: [phase('2026-11-20T22:59:00.000Z')],
        standalone: false,
        timeZone,
        now,
      }).start_at
    ).toBe('2026-12-02T23:00:00.000Z');
  });

  it('leaves the dates empty after a phase without an end', () => {
    expect(
      defaultNewPhaseDates({
        phases: [phase(null)],
        standalone: false,
        timeZone,
        now,
      })
    ).toEqual({});
  });

  it('ignores the timeline for a survey that runs alongside it', () => {
    expect(
      defaultNewPhaseDates({
        phases: [phase(null), phase('2027-01-10T22:59:00.000Z')],
        standalone: true,
        timeZone,
        now,
      }).start_at
    ).toBe('2026-12-02T23:00:00.000Z');
  });

  it('ignores surveys that run alongside the timeline', () => {
    expect(
      defaultNewPhaseDates({
        phases: [phase(null, 'standalone')],
        standalone: false,
        timeZone,
        now,
      }).start_at
    ).toBe('2026-12-02T23:00:00.000Z');
  });
});
