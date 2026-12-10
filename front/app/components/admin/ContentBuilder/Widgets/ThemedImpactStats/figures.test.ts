import { IImpactStatsAttributes } from 'api/impact_stats/types';

import {
  isOfferedFor,
  liveValue,
  resolveScope,
  toStat,
  toStats,
} from './figures';

describe('toStat', () => {
  it('keeps a typed stat and its texts', () => {
    expect(
      toStat({
        id: 'a',
        source: 'typed',
        value: 2400,
        suffix: '+',
        labelMultiloc: { en: 'Ideas, votes and comments' },
      })
    ).toEqual({
      id: 'a',
      source: 'typed',
      value: 2400,
      suffix: '+',
      labelMultiloc: { en: 'Ideas, votes and comments' },
      sublineMultiloc: undefined,
    });
  });

  it('keeps a live stat, and a status count with its status', () => {
    expect(toStat({ id: 'a', source: 'live', figure: 'comments' })).toEqual(
      expect.objectContaining({ source: 'live', figure: 'comments' })
    );
    expect(
      toStat({
        id: 'b',
        source: 'live',
        figure: 'inputs_by_status',
        statusCode: 'implemented',
      })
    ).toEqual(expect.objectContaining({ statusCode: 'implemented' }));
  });

  it.each([
    ['no id', { source: 'typed', value: 1 }],
    [
      'a typed value that is not a number',
      { id: 'a', source: 'typed', value: '12' },
    ],
    ['an unknown figure', { id: 'a', source: 'live', figure: 'residents' }],
    [
      'a status count without a status',
      { id: 'a', source: 'live', figure: 'inputs_by_status' },
    ],
    [
      'a status that cannot be picked',
      {
        id: 'a',
        source: 'live',
        figure: 'inputs_by_status',
        statusCode: 'custom',
      },
    ],
    ['an unknown source', { id: 'a', source: 'guess', value: 1 }],
    ['not an object', 'participants'],
  ])('drops %s', (_name, value) => {
    expect(toStat(value)).toBeNull();
  });

  it('drops texts that are not multilocs', () => {
    expect(
      toStat({ id: 'a', source: 'typed', value: 1, labelMultiloc: 'Ideas' })
        ?.labelMultiloc
    ).toBeUndefined();
  });
});

describe('toStats', () => {
  it('keeps the valid stats in order', () => {
    expect(
      toStats([
        { id: 'a', source: 'typed', value: 1 },
        { id: 'b' },
        { id: 'c', source: 'live', figure: 'ideas' },
      ]).map((stat) => stat.id)
    ).toEqual(['a', 'c']);
  });

  it('keeps the first of two stats with one id', () => {
    expect(
      toStats([
        { id: 'a', source: 'typed', value: 1 },
        { id: 'a', source: 'typed', value: 2 },
      ])
    ).toEqual([{ id: 'a', source: 'typed', value: 1 }]);
  });

  it('keeps at most four stats', () => {
    const stats = ['a', 'b', 'c', 'd', 'e'].map((id) => ({
      id,
      source: 'typed',
      value: 1,
    }));
    expect(toStats(stats).map((stat) => stat.id)).toEqual(['a', 'b', 'c', 'd']);
  });

  it('reads anything that is not a list as no stats', () => {
    expect(toStats(undefined)).toEqual([]);
    expect(toStats({ id: 'a' })).toEqual([]);
  });
});

describe('isOfferedFor', () => {
  it('does not count projects for a single project', () => {
    expect(isOfferedFor('projects_open', 'project')).toBe(false);
    expect(isOfferedFor('projects_finished', 'project')).toBe(false);
    expect(isOfferedFor('participants', 'project')).toBe(true);
    expect(isOfferedFor('projects_open', 'folder')).toBe(true);
  });
});

describe('liveValue', () => {
  const figures: IImpactStatsAttributes = {
    participants: 0,
    ideas: 0,
    proposals: 0,
    survey_responses: 0,
    comments: 12,
    online_votes: 0,
    offline_votes: 0,
    events_held: 0,
    event_registrations: 0,
    projects_open: 0,
    projects_finished: 0,
    inputs_with_official_response: 0,
    inputs_by_status: { implemented: 3 },
    calculated_at: '2026-12-10T10:00:00Z',
    refreshing: false,
  };

  it('reads a count, and a status no input has as 0', () => {
    expect(
      liveValue({ id: 'a', source: 'live', figure: 'comments' }, figures)
    ).toBe(12);
    expect(
      liveValue(
        {
          id: 'b',
          source: 'live',
          figure: 'inputs_by_status',
          statusCode: 'implemented',
        },
        figures
      )
    ).toBe(3);
    expect(
      liveValue(
        {
          id: 'c',
          source: 'live',
          figure: 'inputs_by_status',
          statusCode: 'accepted',
        },
        figures
      )
    ).toBe(0);
  });
});

describe('resolveScope', () => {
  it('waits while the page is loading', () => {
    expect(resolveScope({ type: 'loading' }, 'space', 's1')).toEqual({
      status: 'loading',
    });
  });

  it("uses a project's or folder's own page, whatever is stored", () => {
    expect(resolveScope({ type: 'project', id: 'p1' }, 'space', 's1')).toEqual({
      status: 'ready',
      scope: { scope_type: 'project', scope_id: 'p1' },
    });
    expect(resolveScope({ type: 'folder', id: 'f1' })).toEqual({
      status: 'ready',
      scope: { scope_type: 'folder', scope_id: 'f1' },
    });
  });

  it('uses the stored scope elsewhere, the platform by default', () => {
    expect(resolveScope({ type: 'none' })).toEqual({
      status: 'ready',
      scope: { scope_type: 'platform' },
    });
    expect(resolveScope({ type: 'none' }, 'space', 's1')).toEqual({
      status: 'ready',
      scope: { scope_type: 'space', scope_id: 's1' },
    });
    expect(resolveScope({ type: 'none' }, 'project')).toEqual({
      status: 'unpicked',
    });
  });
});
