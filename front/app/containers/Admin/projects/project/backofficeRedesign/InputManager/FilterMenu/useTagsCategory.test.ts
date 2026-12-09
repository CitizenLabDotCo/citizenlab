import { renderHook } from 'utils/testUtils/rtl';

import { ManagerFilters } from '../useManagerParams';

import useTagsCategory, { UNTAGGED } from './useTagsCategory';

const options = [
  { value: 'parking', label: 'Parking' },
  { value: 'safety', label: 'Safety' },
];

const NO_FILTERS: ManagerFilters = {
  statuses: [],
  assignees: [],
  topics: [],
  tagSources: [],
  channels: [],
  sentiments: [],
  languages: [],
  ids: [],
};

describe('useTagsCategory', () => {
  it('lists the inputs without tags, then every tag with its count', () => {
    const { result } = renderHook(() =>
      useTagsCategory({
        options,
        filters: NO_FILTERS,
        setFilters: jest.fn(),
        inputTerm: 'idea',
        counts: { parking: 4 },
        untaggedCount: 2,
      })
    );

    expect(result.current.options).toEqual([
      { value: UNTAGGED, label: 'Ideas without tags', count: 2 },
      { value: 'parking', label: 'Parking', count: 4 },
      { value: 'safety', label: 'Safety', count: 0 },
    ]);
    expect(result.current.isActive).toBe(false);
  });

  it('adds and removes a tag, and swaps tags for the inputs without any', () => {
    const setFilters = jest.fn();
    const { result } = renderHook(() =>
      useTagsCategory({
        options,
        filters: { ...NO_FILTERS, topics: ['parking'] },
        setFilters,
        inputTerm: 'idea',
        counts: undefined,
      })
    );

    result.current.toggle('safety');
    result.current.toggle('parking');
    result.current.toggle(UNTAGGED);

    expect(setFilters.mock.calls).toEqual([
      [{ untagged: false, topics: ['parking', 'safety'] }],
      [{ untagged: false, topics: [] }],
      [{ untagged: true, topics: [] }],
    ]);
    expect(result.current.isActive).toBe(true);
  });
});
