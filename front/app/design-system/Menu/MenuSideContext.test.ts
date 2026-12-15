import { parentSidePlacement } from './MenuSideContext';

describe('parentSidePlacement', () => {
  it('opens to the left when the parent menu opened to the left', () => {
    expect(parentSidePlacement('left')).toBe('left top');
  });

  it('keeps the default, to the end, otherwise', () => {
    expect(parentSidePlacement('right')).toBeUndefined();
    expect(parentSidePlacement('bottom')).toBeUndefined();
    expect(parentSidePlacement(null)).toBeUndefined();
  });
});
