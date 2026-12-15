import { phasesData } from 'api/phases/__mocks__/_mockServer';

import { renderHook } from 'utils/testUtils/rtl';

import { PhaseCounts } from './usePhaseCounts';
import useStatPresets, { isOnlyFilter } from './useStatPresets';

const ideation = {
  ...phasesData[0],
  attributes: {
    ...phasesData[0].attributes,
    participation_method: 'ideation' as const,
    input_term: 'idea' as const,
  },
};

const counts: PhaseCounts = {
  total: 20,
  byStatus: {},
  byTopic: {},
  byAutoTag: undefined,
  byAssignee: undefined,
  byChannel: undefined,
  byAuthorAnswer: undefined,
  awaiting: 3,
  replied: 1,
  newInputs: 4,
  newComments: 9,
  contentWarnings: 2,
  likelySpam: 1,
  byInputDate: {},
};

const NO_FILTERS = {
  statuses: [],
  assignees: [],
  topics: [],
  autoTags: [],
  channels: [],
  gender: [],
  domicile: [],
  ids: [],
};

describe('useStatPresets', () => {
  it('shows new ideas and comments, then what may need a closer look', () => {
    const { result } = renderHook(() =>
      useStatPresets({
        type: 'ProjectIdeas',
        phase: ideation,
        counts,
        statuses: [],
      })
    );

    expect(
      result.current.map(({ key, label, value }) => [key, label, value])
    ).toEqual([
      ['newInputs', 'New ideas', 4],
      ['newComments', 'New comments', 9],
      ['contentWarnings', 'Content warnings', 2],
    ]);
  });

  it('knows when the list shows only the new comments', () => {
    expect(
      isOnlyFilter(
        { ...NO_FILTERS, recent: 'comments' },
        { recent: 'comments' }
      )
    ).toBe(true);
    expect(
      isOnlyFilter(
        { ...NO_FILTERS, recent: 'comments', statuses: ['proposed'] },
        { recent: 'comments' }
      )
    ).toBe(false);
  });

  it.each([
    { inputDate: 'last_30_days' as const },
    { reactions: { comparison: 'above' as const, count: 5 } },
    { comments: { comparison: 'below' as const, count: 3 } },
    { gender: ['female'] },
    { domicile: ['outside'] },
    { birthyear: { from: 1960 } },
  ])('is not the only filter beside %o', (extra) => {
    expect(
      isOnlyFilter(
        { ...NO_FILTERS, recent: 'comments', ...extra },
        { recent: 'comments' }
      )
    ).toBe(false);
  });
});
