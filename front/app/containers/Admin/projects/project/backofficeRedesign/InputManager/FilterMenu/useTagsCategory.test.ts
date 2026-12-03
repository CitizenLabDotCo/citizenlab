import { renderHook } from 'utils/testUtils/rtl';

import useTagsCategory from './useTagsCategory';

const options = [
  { value: 'parking', label: 'Parking' },
  { value: 'safety', label: 'Safety' },
];

describe('useTagsCategory', () => {
  it('lists every tag with its count, zero when none has it', () => {
    const { result } = renderHook(() =>
      useTagsCategory({
        options,
        selected: [],
        onChange: jest.fn(),
        counts: { parking: 4 },
      })
    );

    expect(result.current.options).toEqual([
      { value: 'parking', label: 'Parking', count: 4 },
      { value: 'safety', label: 'Safety', count: 0 },
    ]);
    expect(result.current.isActive).toBe(false);
  });

  it('adds and removes a tag from the selection', () => {
    const onChange = jest.fn();
    const { result } = renderHook(() =>
      useTagsCategory({
        options,
        selected: ['parking'],
        onChange,
        counts: undefined,
      })
    );

    result.current.toggle('safety');
    expect(onChange).toHaveBeenLastCalledWith(['parking', 'safety']);

    result.current.toggle('parking');
    expect(onChange).toHaveBeenLastCalledWith([]);

    expect(result.current.isActive).toBe(true);
  });
});
