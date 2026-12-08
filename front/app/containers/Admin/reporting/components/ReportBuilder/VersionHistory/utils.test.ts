import { ReportEdit } from 'api/report_edits/types';

import { daysAgo, groupByDay } from './utils';

const edit = (id: string, endedAt: Date): ReportEdit => ({
  id,
  type: 'report_edit',
  attributes: {
    source: 'human',
    kind: 'content',
    started_at: endedAt.toISOString(),
    ended_at: endedAt.toISOString(),
    user_name: 'Iva Novak',
  },
  relationships: { user: { data: { id: 'user-1', type: 'user' } } },
});

describe('groupByDay', () => {
  it('groups entries by the local day of their last change, keeping their order', () => {
    const groups = groupByDay([
      edit('c', new Date(2026, 11, 8, 10, 19)),
      edit('b', new Date(2026, 11, 8, 9, 30)),
      edit('a', new Date(2026, 11, 7, 16, 20)),
    ]);

    expect(groups.map((group) => group.edits.map(({ id }) => id))).toEqual([
      ['c', 'b'],
      ['a'],
    ]);
    expect(groups[0].day).toEqual(new Date(2026, 11, 8));
  });

  it('returns no groups for no entries', () => {
    expect(groupByDay([])).toEqual([]);
  });
});

describe('daysAgo', () => {
  it('counts calendar days, not 24-hour periods', () => {
    const now = new Date(2026, 11, 8, 0, 5);

    expect(daysAgo(new Date(2026, 11, 8), now)).toBe(0);
    expect(daysAgo(new Date(2026, 11, 7), now)).toBe(1);
  });
});
