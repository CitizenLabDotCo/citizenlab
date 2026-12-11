import { MAX_QUESTIONS, toQuestions } from './questions';

describe('toQuestions', () => {
  it('keeps the texts of a question and drops the ones that are not multilocs', () => {
    expect(
      toQuestions([
        {
          id: 'a',
          questionMultiloc: { en: 'Who can take part?' },
          answerMultiloc: [],
        },
      ])
    ).toEqual([
      {
        id: 'a',
        questionMultiloc: { en: 'Who can take part?' },
        answerMultiloc: undefined,
      },
    ]);
  });

  it(`keeps at most ${MAX_QUESTIONS} questions`, () => {
    const stored = Array.from({ length: 10 }, (_item, index) => ({
      id: `q${index}`,
    }));
    expect(toQuestions(stored)).toHaveLength(MAX_QUESTIONS);
  });
});
