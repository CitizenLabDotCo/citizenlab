import messages from './messages';
import {
  availableMethods,
  launchErrorMessage,
  needsTags,
  runMethod,
} from './methods';

describe('availableMethods', () => {
  it('lists the methods in the order of the prototype', () => {
    expect(availableMethods('ideation')).toEqual([
      'nlp_topic',
      'label_classification',
      'few_shot_classification',
      'platform_tags',
      'sentiment',
      'controversial',
      'language',
    ]);
  });

  it('offers controversial only where inputs get likes and dislikes', () => {
    expect(availableMethods('ideation')).toContain('controversial');
    expect(availableMethods('native_survey')).not.toContain('controversial');
  });
});

describe('runMethod', () => {
  it('runs Platform tags as By label', () => {
    expect(runMethod('platform_tags')).toBe('label_classification');
    expect(runMethod('sentiment')).toBe('sentiment');
  });
});

describe('needsTags', () => {
  it('asks for tags for the label methods only', () => {
    expect(needsTags('label_classification')).toBe(true);
    expect(needsTags('few_shot_classification')).toBe(true);
    expect(needsTags('nlp_topic')).toBe(false);
    expect(needsTags('platform_tags')).toBe(false);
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
    expect(
      launchErrorMessage({ errors: { topic_ids: [{ error: 'name_taken' }] } })
    ).toBe(messages.nameTakenByOtherMethod);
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
