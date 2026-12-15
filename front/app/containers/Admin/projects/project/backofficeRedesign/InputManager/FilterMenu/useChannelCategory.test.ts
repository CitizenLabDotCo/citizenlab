import { renderHook } from 'utils/testUtils/rtl';

import useChannelCategory from './useChannelCategory';

describe('useChannelCategory', () => {
  it('lists every channel with its count, zero when none came in', () => {
    const { result } = renderHook(() =>
      useChannelCategory({
        selected: [],
        onChange: jest.fn(),
        counts: { online: 12, paper: 3 },
      })
    );

    const options = result.current.options;
    expect(options.map((option) => option.value)).toEqual([
      'online',
      'paper',
      'spreadsheet',
      'email',
      'whatsapp',
      'sms',
      'audio',
      'phone',
    ]);
    expect(options[0]).toMatchObject({ label: 'Online', count: 12 });
    expect(options[1]).toMatchObject({
      label: 'Paper form',
      icon: 'file-text-14',
      count: 3,
    });
    expect(options[3]).toMatchObject({ label: 'Email', count: 0 });
    expect(result.current.isActive).toBe(false);
  });

  it('leaves the counts out when there are none', () => {
    const { result } = renderHook(() =>
      useChannelCategory({
        selected: [],
        onChange: jest.fn(),
        counts: undefined,
      })
    );

    expect(
      result.current.options.every((option) => option.count === undefined)
    ).toBe(true);
  });

  it('adds and removes a channel, ignoring unknown values', () => {
    const onChange = jest.fn();
    const { result } = renderHook(() =>
      useChannelCategory({ selected: ['paper'], onChange, counts: {} })
    );

    result.current.toggle('email');
    result.current.toggle('paper');
    result.current.toggle('pigeon');

    expect(onChange.mock.calls).toEqual([[['paper', 'email']], [[]]]);
    expect(result.current.isActive).toBe(true);
  });
});
