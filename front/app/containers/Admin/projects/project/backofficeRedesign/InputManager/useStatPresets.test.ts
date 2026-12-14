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
  byTopicSource: undefined,
  byAssignee: undefined,
  byChannel: undefined,
  aiAttributes: undefined,
  awaiting: 3,
  replied: 1,
  newInputs: 4,
  newComments: 9,
  contentWarnings: 2,
  likelySpam: 1,
};

const NO_FILTERS = {
  statuses: [],
  assignees: [],
  topics: [],
  tags: [],
  autoTags: [],
  channels: [],
  sentiments: [],
  languages: [],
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
      ['likelySpam', 'Likely spam', 1],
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
});
