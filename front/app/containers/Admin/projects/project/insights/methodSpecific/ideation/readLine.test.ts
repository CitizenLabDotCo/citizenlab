import messages from './messages';
import { readLineMessage } from './readLine';

describe('readLineMessage', () => {
  it('says how many of the phase inputs the summary read', () => {
    expect(readLineMessage(118, 124)).toBe(messages.readSome);
  });

  it('says all when the summary read every input of the phase', () => {
    expect(readLineMessage(124, 124)).toBe(messages.readAll);
  });

  // An ideation analysis covers the project, so a summary can read inputs
  // of other phases too.
  it('says all, not more than all, when it read inputs beyond the phase', () => {
    expect(readLineMessage(130, 124)).toBe(messages.readAll);
  });
});
