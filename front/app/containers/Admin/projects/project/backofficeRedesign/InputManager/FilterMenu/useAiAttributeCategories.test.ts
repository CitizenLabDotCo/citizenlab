import { renderHook } from 'utils/testUtils/rtl';

import { ManagerFilters } from '../useManagerParams';

import useAiAttributeCategories from './useAiAttributeCategories';

const NO_FILTERS: ManagerFilters = {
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

describe('useAiAttributeCategories', () => {
  it('lists the sentiments, the languages found and controversial, with counts', () => {
    const { result } = renderHook(() =>
      useAiAttributeCategories({
        filters: NO_FILTERS,
        setFilters: jest.fn(),
        counts: {
          sentiment: { positive: 4, negative: 1 },
          language: { nl: 3, en: 2 },
          controversial: { true: 2, false: 3 },
        },
      })
    );

    const [sentiment, language, controversial] = result.current;
    expect(sentiment.options).toEqual([
      { value: 'positive', label: 'Positive', count: 4 },
      { value: 'negative', label: 'Negative', count: 1 },
      { value: 'neutral', label: 'Neutral', count: 0 },
    ]);
    expect(
      language.options.map((option) => [option.value, option.count])
    ).toEqual([
      ['en', 2],
      ['nl', 3],
    ]);
    expect(controversial).toMatchObject({ isToggle: true, isActive: false });
    expect(controversial.options[0].count).toBe(2);
  });

  it('says how to fill them when Auto-tag never ran them', () => {
    const { result } = renderHook(() =>
      useAiAttributeCategories({
        filters: NO_FILTERS,
        setFilters: jest.fn(),
        counts: { sentiment: {}, language: {}, controversial: {} },
      })
    );

    expect(result.current[0].options).toEqual([]);
    expect(result.current[0].emptyLabel).toBe(
      'Run Auto-tag with Sentiment to fill this'
    );
    expect(result.current[1].options).toEqual([]);
  });

  it('is left out for users who may not see what Auto-tag found', () => {
    const { result } = renderHook(() =>
      useAiAttributeCategories({
        filters: NO_FILTERS,
        setFilters: jest.fn(),
        counts: undefined,
      })
    );

    expect(result.current).toEqual([]);
  });

  it('toggles a sentiment, ignoring unknown values, and controversial', () => {
    const setFilters = jest.fn();
    const { result } = renderHook(() =>
      useAiAttributeCategories({
        filters: { ...NO_FILTERS, sentiments: ['positive'] },
        setFilters,
        counts: { sentiment: { positive: 1 } },
      })
    );

    const [sentiment, , controversial] = result.current;
    sentiment.toggle('negative');
    sentiment.toggle('angry');
    controversial.toggle('controversial');

    expect(setFilters.mock.calls).toEqual([
      [{ sentiments: ['positive', 'negative'] }],
      [{ controversial: true }],
    ]);
    expect(sentiment.isActive).toBe(true);
  });
});
