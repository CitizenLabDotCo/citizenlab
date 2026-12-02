import messages from './messages';
import { spamReasonLabels } from './spam';

describe('spamReasonLabels', () => {
  it('labels the reasons in a fixed order', () => {
    expect(spamReasonLabels(['links', 'duplicate'])).toEqual([
      messages.spamReasonDuplicate,
      messages.spamReasonLinks,
    ]);
  });

  it('leaves out reasons it does not know', () => {
    expect(spamReasonLabels(['burst', 'rude'])).toEqual([
      messages.spamReasonBurst,
    ]);
  });

  it('has no labels without reasons', () => {
    expect(spamReasonLabels(undefined)).toEqual([]);
    expect(spamReasonLabels([])).toEqual([]);
  });
});
