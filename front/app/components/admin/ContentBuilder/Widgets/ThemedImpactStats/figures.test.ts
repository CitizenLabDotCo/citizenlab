import { IImpactStatsAttributes } from 'api/impact_stats/types';

import {
  defaultStat,
  liveValue,
  optionalMultiloc,
  toStat,
  toStats,
} from './figures';

describe('toStat', () => {
  it('keeps a figure and its texts', () => {
    expect(
      toStat({
        figure: 'comments',
        labelMultiloc: { en: 'Comments' },
        sublineMultiloc: { en: 'and counting' },
      })
    ).toEqual({
      figure: 'comments',
      labelMultiloc: { en: 'Comments' },
      sublineMultiloc: { en: 'and counting' },
    });
  });

  it.each([
    ['no figure', { labelMultiloc: { en: 'Ideas' } }],
    ['an unknown figure', { figure: 'residents' }],
    ['a figure that is not offered', { figure: 'proposals' }],
    ['not an object', 'participants'],
  ])('drops %s', (_name, value) => {
    expect(toStat(value)).toBeNull();
  });

  it('drops texts that are not multilocs', () => {
    expect(
      toStat({ figure: 'ideas', labelMultiloc: 'Ideas' })?.labelMultiloc
    ).toBeUndefined();
  });
});

describe('toStats', () => {
  const figures = (value: unknown) => toStats(value).map((stat) => stat.figure);

  it("keeps the valid stats, in the list's order", () => {
    expect(
      figures([
        { figure: 'inputs_accepted' },
        { figure: 'residents' },
        { figure: 'participants' },
      ])
    ).toEqual(['participants', 'inputs_accepted']);
  });

  it('keeps the first of two stats with one figure', () => {
    expect(
      toStats([
        { figure: 'ideas', labelMultiloc: { en: 'First' } },
        { figure: 'ideas', labelMultiloc: { en: 'Second' } },
      ])
    ).toEqual([
      {
        figure: 'ideas',
        labelMultiloc: { en: 'First' },
        sublineMultiloc: undefined,
      },
    ]);
  });

  it('keeps at most four stats', () => {
    expect(
      figures(
        [
          'participants',
          'ideas',
          'comments',
          'events_held',
          'projects_open',
        ].map((figure) => ({ figure }))
      )
    ).toEqual(['participants', 'ideas', 'comments', 'events_held']);
  });

  it('reads anything that is not a list as no stats', () => {
    expect(toStats(undefined)).toEqual([]);
    expect(toStats({ figure: 'ideas' })).toEqual([]);
  });
});

describe('liveValue', () => {
  const attributes: IImpactStatsAttributes = {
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
    inputs_by_status: { accepted: 3 },
    calculated_at: '2026-12-10T10:00:00Z',
    refreshing: false,
  };

  it('reads a count, and the accepted inputs from the status counts', () => {
    expect(liveValue('comments', attributes)).toBe(12);
    expect(liveValue('inputs_accepted', attributes)).toBe(3);
  });

  it('reads accepted inputs as 0 when no input has the status', () => {
    expect(
      liveValue('inputs_accepted', { ...attributes, inputs_by_status: {} })
    ).toBe(0);
  });
});

describe('defaultStat', () => {
  const toMultiloc = ({ defaultMessage }: { defaultMessage?: unknown }) => ({
    en: String(defaultMessage),
  });

  it('gives a figure its label and default sub-line', () => {
    expect(defaultStat('participants', toMultiloc)).toEqual({
      figure: 'participants',
      labelMultiloc: { en: 'Participants' },
      sublineMultiloc: expect.objectContaining({ en: expect.any(String) }),
    });
  });

  it('gives a figure with no default sub-line none', () => {
    expect(defaultStat('projects_finished', toMultiloc).sublineMultiloc).toBe(
      undefined
    );
  });
});

describe('optionalMultiloc', () => {
  it('keeps a multiloc', () => {
    expect(optionalMultiloc({ en: 'Our impact' })).toEqual({
      en: 'Our impact',
    });
  });

  it.each([
    ['a nested object', { en: {} }],
    ['a string', 'Our impact'],
    ['null', null],
  ])('drops %s', (_name, value) => {
    expect(optionalMultiloc(value)).toBe(undefined);
  });
});
