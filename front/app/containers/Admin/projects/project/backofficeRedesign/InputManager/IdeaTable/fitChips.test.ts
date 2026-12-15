import { fitChips } from './fitChips';

describe('fitChips', () => {
  it('shows every chip that fits whole', () => {
    expect(fitChips([50, 60], 120, 4, 30)).toEqual({ shown: 2, isCut: false });
  });

  it('folds the chips past the cell into +N', () => {
    // 50 + 4 + 60 + 4 + 30 = 148 fits; a third chip would not.
    expect(fitChips([50, 60, 40, 40], 150, 4, 30)).toEqual({
      shown: 2,
      isCut: false,
    });
  });

  it('keeps room for +N rather than a chip that only fits alone', () => {
    // Two chips fit (114), but not with +1 beside them (148).
    expect(fitChips([50, 60, 40], 120, 4, 30)).toEqual({
      shown: 1,
      isCut: false,
    });
  });

  it('cuts the first chip when it does not fit, with or without others', () => {
    expect(fitChips([200], 150, 4, 30)).toEqual({ shown: 1, isCut: true });
    expect(fitChips([140, 50], 150, 4, 30)).toEqual({
      shown: 1,
      isCut: true,
    });
  });

  it('shows nothing without chips', () => {
    expect(fitChips([], 150, 4, 30)).toEqual({ shown: 0, isCut: false });
  });
});
