import { renderHook } from 'utils/testUtils/rtl';

import useTagsCategory from './useTagsCategory';

const options = [
  { value: 'parking', label: 'Parking' },
  { value: 'safety', label: 'Safety' },
  { value: 'trees', label: 'Trees' },
];

describe('useTagsCategory', () => {
  it('lists only the tags its source used, with their counts', () => {
    const { result } = renderHook(() =>
      useTagsCategory({
        source: 'ai',
        options,
        selected: [],
        onChange: jest.fn(),
        counts: { parking: 4, safety: 0 },
      })
    );

    expect(result.current.key).toBe('autoTags');
    expect(result.current.label).toBe('Auto tags');
    expect(result.current.options).toEqual([
      { value: 'parking', label: 'Parking', count: 4, icon: 'tag-16' },
    ]);
    expect(result.current.isActive).toBe(false);
  });

  it('keeps a picked tag listed and adds or removes tags', () => {
    const onChange = jest.fn();
    const { result } = renderHook(() =>
      useTagsCategory({
        source: 'people',
        options,
        selected: ['trees'],
        onChange,
        counts: { parking: 2 },
      })
    );

    expect(result.current.key).toBe('tags');
    expect(result.current.options.map((option) => option.value)).toEqual([
      'parking',
      'trees',
    ]);

    result.current.toggle('parking');
    result.current.toggle('trees');

    expect(onChange.mock.calls).toEqual([[['trees', 'parking']], [[]]]);
    expect(result.current.isActive).toBe(true);
  });
});
