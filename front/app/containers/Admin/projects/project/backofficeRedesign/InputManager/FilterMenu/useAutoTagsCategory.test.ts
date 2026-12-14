import { renderHook } from 'utils/testUtils/rtl';

import useAutoTagsCategory from './useAutoTagsCategory';

const options = [
  { value: 'parking', label: 'Parking' },
  { value: 'safety', label: 'Safety' },
  { value: 'trees', label: 'Trees' },
];

describe('useAutoTagsCategory', () => {
  it('lists only the auto tags on inputs, with their counts', () => {
    const { result } = renderHook(() =>
      useAutoTagsCategory({
        options,
        selected: [],
        onChange: jest.fn(),
        counts: { parking: 4, safety: 0 },
      })
    );

    expect(result.current.key).toBe('autoTags');
    expect(result.current.label).toBe('Auto tags');
    expect(result.current.options).toEqual([
      { value: 'parking', label: 'Parking', count: 4 },
    ]);
    expect(result.current.isActive).toBe(false);
  });

  it('keeps a picked tag listed and adds or removes tags', () => {
    const onChange = jest.fn();
    const { result } = renderHook(() =>
      useAutoTagsCategory({
        options,
        selected: ['trees'],
        onChange,
        counts: { parking: 2 },
      })
    );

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
