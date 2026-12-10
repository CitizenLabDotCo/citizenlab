import { nextLabel, titlesByCode } from './labels';

const IDEAS = { en: 'Ideas', 'nl-BE': 'Ideeën' };
const COMMENTS = { en: 'Comments', 'nl-BE': 'Reacties' };

describe('nextLabel', () => {
  it('follows the figure while the label is the previous default', () => {
    expect(nextLabel(IDEAS, IDEAS, COMMENTS)).toEqual(COMMENTS);
  });

  it('follows the figure while the label is the default in fewer languages', () => {
    expect(nextLabel({ en: 'Ideas' }, IDEAS, COMMENTS)).toEqual(COMMENTS);
  });

  it('fills an empty label', () => {
    expect(nextLabel(undefined, IDEAS, COMMENTS)).toEqual(COMMENTS);
    expect(nextLabel({ en: '' }, IDEAS, COMMENTS)).toEqual(COMMENTS);
  });

  it("keeps the admin's own label", () => {
    const own = { en: 'Ideas shared', 'nl-BE': 'Ideeën' };
    expect(nextLabel(own, IDEAS, COMMENTS)).toEqual(own);
  });

  it('keeps a label when there was no previous default', () => {
    expect(nextLabel(IDEAS, undefined, COMMENTS)).toEqual(IDEAS);
  });
});

describe('titlesByCode', () => {
  it('keeps the first title for a shared code and skips unknown codes', () => {
    const ideation = [
      { code: 'proposed', title: { en: 'Proposed' } },
      { code: 'custom', title: { en: 'Our own' } },
    ];
    const proposals = [
      { code: 'proposed', title: { en: 'Submitted' } },
      { code: 'expired', title: { en: 'Expired' } },
    ];
    expect(titlesByCode(ideation, proposals)).toEqual({
      proposed: { en: 'Proposed' },
      expired: { en: 'Expired' },
    });
  });
});
