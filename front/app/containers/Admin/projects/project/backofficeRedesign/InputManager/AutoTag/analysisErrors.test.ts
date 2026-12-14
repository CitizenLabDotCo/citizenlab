import { isNameTaken } from './analysisErrors';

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
