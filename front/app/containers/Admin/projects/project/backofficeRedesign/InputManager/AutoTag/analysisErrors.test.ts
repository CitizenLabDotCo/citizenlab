import { isNameTaken, isNoAnalysis } from './analysisErrors';

describe('isNameTaken', () => {
  it('reads a taken name from the analysis errors', () => {
    expect(isNameTaken({ errors: { name: [{ error: 'taken' }] } })).toBe(true);
  });

  it('is false for other errors', () => {
    expect(isNameTaken({ errors: { name: [{ error: 'blank' }] } })).toBe(false);
    expect(isNameTaken({ errors: { base: [{ error: 'taken' }] } })).toBe(false);
    expect(isNameTaken(new Error('offline'))).toBe(false);
    expect(isNameTaken(null)).toBe(false);
  });
});

describe('isNoAnalysis', () => {
  it('reads a phase without an analysis to make', () => {
    expect(isNoAnalysis({ errors: { base: [{ error: 'no_analysis' }] } })).toBe(
      true
    );
  });

  it('is false for other errors', () => {
    expect(isNoAnalysis({ errors: { name: [{ error: 'taken' }] } })).toBe(
      false
    );
    expect(isNoAnalysis(undefined)).toBe(false);
  });
});
