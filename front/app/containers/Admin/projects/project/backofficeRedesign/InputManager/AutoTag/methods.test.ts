import messages from './messages';
import { availableMethods, launchErrorMessage, needsTags } from './methods';

describe('availableMethods', () => {
  it('offers controversial only where inputs get likes and dislikes', () => {
    expect(availableMethods('ideation')).toContain('controversial');
    expect(availableMethods('native_survey')).not.toContain('controversial');
  });
});

describe('needsTags', () => {
  it('asks for tags for the label methods only', () => {
    expect(needsTags('label_classification')).toBe(true);
    expect(needsTags('few_shot_classification')).toBe(true);
    expect(needsTags('nlp_topic')).toBe(false);
  });
});

describe('launchErrorMessage', () => {
  it('reads the error code on any field', () => {
    expect(
      launchErrorMessage({ errors: { base: [{ error: 'already_running' }] } })
    ).toBe(messages.alreadyRunning);
    expect(
      launchErrorMessage({ errors: { topic_ids: [{ error: 'no_examples' }] } })
    ).toBe(messages.noExamples);
  });

  it('falls back to a general message', () => {
    expect(launchErrorMessage(new Error('offline'))).toBe(
      messages.launchFailed
    );
    expect(launchErrorMessage({ errors: { base: [{ error: 'odd' }] } })).toBe(
      messages.launchFailed
    );
  });
});
