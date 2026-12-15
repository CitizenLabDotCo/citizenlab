import { changeFromAverage, heatmapLevel } from './findings';

describe('heatmapLevel', () => {
  it('is above or below average only when the difference is clear', () => {
    expect(heatmapLevel({ count: 30, lift: 1.5, p_value: 0.01 })).toBe('above');
    expect(heatmapLevel({ count: 3, lift: 0.4, p_value: 0.01 })).toBe('below');
    expect(heatmapLevel({ count: 30, lift: 1.5, p_value: 0.2 })).toBe(
      'neutral'
    );
  });
});

describe('changeFromAverage', () => {
  it('is the share more or less than average', () => {
    expect(changeFromAverage(1.57)).toBeCloseTo(0.57);
    expect(changeFromAverage(0.86)).toBeCloseTo(-0.14);
  });
});
