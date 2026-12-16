import {
  QuestionJump,
  ResultJump,
  ResultUngrouped,
} from 'api/survey_results/types';

import { Condition, Rule } from 'utils/formLogic/types';

import {
  conditionAnswer,
  jumpForAnswer,
  jumpsByQuestion,
} from './resultsLogic';

const result = (
  customFieldId: string,
  inputType: ResultUngrouped['inputType'],
  extra: Partial<ResultUngrouped> = {}
) =>
  ({
    customFieldId,
    inputType,
    question: {},
    description: {},
    required: false,
    grouped: false,
    hidden: false,
    totalResponseCount: 0,
    totalPickCount: 0,
    questionResponseCount: 0,
    questionNumber: 1,
    pageNumber: null,
    ...extra,
  } as ResultUngrouped);

// A single condition becomes a rule of one condition.
const asRule = (when: Condition | Rule): Rule =>
  'field' in when ? { all: [when] } : when;

const jumpTo = (goto: string, when: Condition | Rule): ResultJump => ({
  when: asRule(when),
  goto,
  nextPageNumber: 2,
  numQuestionsSkipped: 0,
});

const ref = (jump: QuestionJump) => jump.ref;

describe('jumpsByQuestion', () => {
  const results = [
    result('page-1', 'page', {
      logic: {
        jumps: [
          jumpTo('page-3', { field: 'select', op: 'one_of', value: ['cat'] }),
          jumpTo('page-2', { field: 'scale', op: 'one_of', value: [1] }),
          jumpTo('end', {
            any: [
              { field: 'select', op: 'one_of', value: ['dog'] },
              { field: 'select', op: 'absent' },
            ],
          }),
          jumpTo('end', {
            all: [
              { field: 'select', op: 'one_of', value: ['dog'] },
              { field: 'scale', op: 'one_of', value: [2] },
            ],
          }),
        ],
        next: null,
      },
    }),
    result('select', 'select'),
    result('scale', 'linear_scale'),
    result('page-2', 'page'),
    result('text', 'text'),
  ];

  it("gives each question the jumps of its page that only use it, with the jump's place on the page", () => {
    const jumps = jumpsByQuestion(results);

    expect(jumps.select.map(ref)).toEqual(['page-1:0', 'page-1:2']);
    expect(jumps.scale.map(ref)).toEqual(['page-1:1']);
  });

  it('gives questions on a page without logic no jumps', () => {
    expect(jumpsByQuestion(results).text).toEqual([]);
  });

  it('gives questions before the first page no jumps', () => {
    expect(
      jumpsByQuestion([result('first', 'select'), ...results]).first
    ).toEqual([]);
  });
});

describe('conditionAnswer', () => {
  const multilocs = {
    answer: {
      cat: { title_multiloc: {}, id: 'cat-id' },
      dog: { title_multiloc: {} },
    },
  };

  it('gives the option id of a single choice answer', () => {
    expect(conditionAnswer(result('q', 'select', { multilocs }), 'cat')).toBe(
      'cat-id'
    );
  });

  it.each(['multiselect', 'multiselect_image'] as const)(
    'gives a %s answer as that option alone',
    (inputType) => {
      expect(
        conditionAnswer(result('q', inputType, { multilocs }), 'cat')
      ).toEqual(['cat-id']);
    }
  );

  it('keeps the key of an option without an id', () => {
    expect(conditionAnswer(result('q', 'select', { multilocs }), 'dog')).toBe(
      'dog'
    );
  });

  it('keeps scale values and gives no answer as undefined', () => {
    const scale = result('q', 'linear_scale');
    expect(conditionAnswer(scale, 3)).toBe(3);
    expect(conditionAnswer(scale, null)).toBeUndefined();
  });
});

describe('jumpForAnswer', () => {
  const jump = (index: number, when: Condition | Rule): QuestionJump => ({
    when: asRule(when),
    goto: `page-${index}`,
    nextPageNumber: index,
    numQuestionsSkipped: 0,
    ref: `page-1:${index}`,
  });

  it('gives the first jump that matches', () => {
    const jumps = [
      jump(0, { field: 'q', op: 'one_of', value: ['cat'] }),
      jump(1, { field: 'q', op: 'present' }),
    ];

    expect(jumpForAnswer(jumps, 'q', 'cat')?.ref).toBe('page-1:0');
    expect(jumpForAnswer(jumps, 'q', 'dog')?.ref).toBe('page-1:1');
  });

  it('matches any other answer, but not no answer', () => {
    const jumps = [jump(0, { field: 'q', op: 'none_of', value: ['cat'] })];

    expect(jumpForAnswer(jumps, 'q', 'dog')?.ref).toBe('page-1:0');
    expect(jumpForAnswer(jumps, 'q', 'cat')).toBeUndefined();
    expect(jumpForAnswer(jumps, 'q', undefined)).toBeUndefined();
  });

  it('matches no answer', () => {
    const jumps = [jump(0, { field: 'q', op: 'absent' })];

    expect(jumpForAnswer(jumps, 'q', undefined)?.ref).toBe('page-1:0');
    expect(jumpForAnswer(jumps, 'q', 3)).toBeUndefined();
  });

  it('matches a multiple choice option on its own, in the order of the jumps', () => {
    // Legacy multiselect jumps were stored farthest target first.
    const jumps = [
      jump(0, { field: 'q', op: 'contains_any', value: ['dog'] }),
      jump(1, {
        field: 'q',
        op: 'contains_other_than',
        value: ['cat', 'dog'],
      }),
      jump(2, { field: 'q', op: 'contains_any', value: ['cat'] }),
    ];

    expect(jumpForAnswer(jumps, 'q', ['dog'])?.ref).toBe('page-1:0');
    expect(jumpForAnswer(jumps, 'q', ['cow'])?.ref).toBe('page-1:1');
    expect(jumpForAnswer(jumps, 'q', ['cat'])?.ref).toBe('page-1:2');
  });

  it('compares number rules with the number', () => {
    const jumps = [jump(0, { field: 'q', op: 'lt', value: 18 })];

    expect(jumpForAnswer(jumps, 'q', 12)?.ref).toBe('page-1:0');
    expect(jumpForAnswer(jumps, 'q', 30)).toBeUndefined();
  });
});
