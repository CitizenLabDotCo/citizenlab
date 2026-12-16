import {
  isOptionLocked,
  isSelectionFull,
  toggleSelection,
} from './selectionLimit';

describe('isSelectionFull', () => {
  it('is full once the count reaches the maximum', () => {
    expect(isSelectionFull(1, 2)).toBe(false);
    expect(isSelectionFull(2, 2)).toBe(true);
    expect(isSelectionFull(3, 2)).toBe(true);
  });

  it('is never full without a maximum', () => {
    expect(isSelectionFull(10, undefined)).toBe(false);
    expect(isSelectionFull(10, null)).toBe(false);
    expect(isSelectionFull(10, 0)).toBe(false);
  });
});

describe('isOptionLocked', () => {
  it('locks unselected options once the maximum is reached', () => {
    expect(isOptionLocked(['a', 'b'], 'c', 2)).toBe(true);
    expect(isOptionLocked(['a'], 'c', 2)).toBe(false);
  });

  it('never locks a selected option', () => {
    expect(isOptionLocked(['a', 'b'], 'a', 2)).toBe(false);
  });

  it('does not lock at a maximum of 1, where a pick replaces the other', () => {
    expect(isOptionLocked(['a'], 'b', 1)).toBe(false);
  });

  it('locks at a maximum of 1 when an answer was saved with more picks', () => {
    expect(isOptionLocked(['a', 'b'], 'c', 1)).toBe(true);
  });
});

describe('toggleSelection', () => {
  it('adds an option while there is room', () => {
    expect(toggleSelection(['a'], 'b', 2)).toEqual(['a', 'b']);
    expect(toggleSelection(['a'], 'b', undefined)).toEqual(['a', 'b']);
  });

  it('refuses an option when the selection is full', () => {
    expect(toggleSelection(['a', 'b'], 'c', 2)).toEqual(['a', 'b']);
  });

  it('replaces the selection at a maximum of 1', () => {
    expect(toggleSelection(['a'], 'b', 1)).toEqual(['b']);
  });

  it('keeps every pick of an answer saved over a maximum of 1', () => {
    expect(toggleSelection(['a', 'b'], 'c', 1)).toEqual(['a', 'b']);
  });

  it('takes an option off, even when over the maximum', () => {
    expect(toggleSelection(['a', 'b', 'c'], 'c', 2)).toEqual(['a', 'b']);
    expect(toggleSelection(['a'], 'a', 1)).toEqual([]);
  });
});
