import { availableMethods, isMethodAllowed, needsTags } from './methods';

describe('availableMethods', () => {
  it('lists the methods in the order of the AI analysis dialog', () => {
    expect(availableMethods('ideation')).toEqual([
      'nlp_topic',
      'label_classification',
      'few_shot_classification',
      'platform_topic',
      'sentiment',
      'controversial',
      'language',
    ]);
  });

  it('offers Platform tags and Controversial only where the inputs have them', () => {
    expect(availableMethods('native_survey')).toEqual([
      'nlp_topic',
      'label_classification',
      'few_shot_classification',
      'sentiment',
      'language',
    ]);
  });
});

describe('needsTags', () => {
  it('asks for tags for the label methods only', () => {
    expect(needsTags('label_classification')).toBe(true);
    expect(needsTags('few_shot_classification')).toBe(true);
    expect(needsTags('nlp_topic')).toBe(false);
    expect(needsTags('platform_topic')).toBe(false);
  });
});

describe('isMethodAllowed', () => {
  const analysisOnly = { analysis: true, advancedAutotagging: false };

  it('allows By label with AI analysis alone', () => {
    expect(isMethodAllowed('label_classification', analysisOnly)).toBe(true);
  });

  it('needs advanced auto-tagging for every other method', () => {
    expect(isMethodAllowed('nlp_topic', analysisOnly)).toBe(false);
    expect(isMethodAllowed('few_shot_classification', analysisOnly)).toBe(
      false
    );
    expect(isMethodAllowed('platform_topic', analysisOnly)).toBe(false);
    expect(
      isMethodAllowed('sentiment', {
        analysis: true,
        advancedAutotagging: true,
      })
    ).toBe(true);
  });
});
