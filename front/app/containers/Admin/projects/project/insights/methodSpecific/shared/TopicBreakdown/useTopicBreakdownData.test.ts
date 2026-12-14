import { IInputTopicData } from 'api/input_topics/types';

import { renderHook } from 'utils/testUtils/rtl';

import useTopicBreakdownData from './useTopicBreakdownData';

let mockRedesigned = true;
let mockTopics: IInputTopicData[] = [];
let mockCounts = {};

jest.mock('hooks/useProjectBackofficeRedesign', () => () => mockRedesigned);
jest.mock('hooks/useFeatureFlag', () => () => true);
jest.mock('utils/router', () => ({
  ...jest.requireActual('utils/router'),
  useParams: () => ({ projectId: 'project' }),
}));
jest.mock('api/input_topics/useInputTopics', () => () => ({
  data: { data: mockTopics },
  isLoading: false,
}));
jest.mock('api/ideas_filter_counts/useIdeasFilterCounts', () => () => ({
  data: { data: { type: 'filter_counts', attributes: mockCounts } },
  isLoading: false,
}));
jest.mock('api/analyses/useAnalyses', () => () => ({
  data: { data: [{ id: 'analysis' }] },
  isLoading: false,
}));
jest.mock('api/analysis_tags/useAnalysisTags', () => () => ({
  data: {
    data: [
      {
        id: 'analysisTopic',
        attributes: {
          name: 'Analysis topic',
          tag_type: 'nlp_topic',
          total_input_count: 4,
        },
      },
    ],
  },
  isLoading: false,
}));

const makeTopic = (
  id: string,
  { internal = false, parentId }: { internal?: boolean; parentId?: string } = {}
): IInputTopicData => ({
  id,
  type: 'input_topic',
  attributes: {
    title_multiloc: { en: id },
    description_multiloc: {},
    full_title_multiloc: { en: id },
    icon: null,
    internal,
    parent_icon: null,
    depth: parentId ? 1 : 0,
    lft: 0,
    rgt: 0,
    children_count: 0,
  },
  relationships: {
    project: { data: { id: 'project', type: 'project' } },
    parent: { data: parentId ? { id: parentId, type: 'input_topic' } : null },
  },
});

const names = (topics: { name: string; count: number }[]) =>
  topics.map(({ name, count }) => [name, count]);

describe('useTopicBreakdownData', () => {
  beforeEach(() => {
    mockRedesigned = true;
    mockTopics = [
      makeTopic('Parking'),
      makeTopic('Safety'),
      makeTopic('Trees', { internal: true }),
      makeTopic('Old trees', { parentId: 'Trees' }),
    ];
    // Parking only has auto tags left on it, which the public counts leave out.
    mockCounts = {
      input_topic_id: { Parking: 3, Safety: 2, Trees: 5, 'Old trees': 1 },
      public_input_topic_id: { Safety: 2 },
      total: 10,
    };
  });

  it('counts only the public tags people chose as manual tags', () => {
    const { result } = renderHook(() =>
      useTopicBreakdownData({
        phaseId: 'phase',
        participationMethod: 'ideation',
      })
    );

    expect(names(result.current.manualTopics)).toEqual([['Safety', 2]]);
    expect(result.current.manualTopics[0].percentage).toBe(20);
  });

  it('shows the auto tags, internal tags and their subtags, as AI topics in the redesign', () => {
    const { result } = renderHook(() =>
      useTopicBreakdownData({
        phaseId: 'phase',
        participationMethod: 'ideation',
      })
    );

    expect(names(result.current.aiTopics)).toEqual([
      ['Trees', 5],
      ['Old trees', 1],
    ]);
    expect(result.current.aiTopics[0].percentage).toBe(50);
  });

  it('keeps the AI analysis topics as AI topics outside the redesign', () => {
    mockRedesigned = false;

    const { result } = renderHook(() =>
      useTopicBreakdownData({
        phaseId: 'phase',
        participationMethod: 'ideation',
      })
    );

    expect(names(result.current.aiTopics)).toEqual([['Analysis topic', 4]]);
    expect(names(result.current.manualTopics)).toEqual([['Safety', 2]]);
  });
});
