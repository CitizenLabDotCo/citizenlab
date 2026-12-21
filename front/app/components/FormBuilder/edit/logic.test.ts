import { IFlatCustomField } from 'api/custom_fields/types';

import { Jump } from 'utils/formLogic/types';
import { makeCustomField } from 'utils/testUtils/customFields';

import {
  followNewQuestionId,
  hasLogicTargeting,
  hasPageJumps,
  isTargetAfter,
  optionInLogic,
  pageNext,
  pruneJumps,
  pruneLogic,
  questionIdsInLogic,
  questionRules,
  removeLogicTargeting,
  scaleValueAboveInLogic,
  setQuestionRules,
  sortJumpsFarthestFirst,
  statementInLogic,
  tidyLogic,
  withPageNext,
} from './logic';
import { deleteField } from './state';

const page = (id: string, attributes: Partial<IFlatCustomField> = {}) =>
  makeCustomField({ id, input_type: 'page', ...attributes });

const select = (id: string, attributes: Partial<IFlatCustomField> = {}) =>
  makeCustomField({
    id,
    input_type: 'select',
    options: [
      { id: `${id}-a`, title_multiloc: {} },
      { id: `${id}-b`, title_multiloc: {} },
    ],
    ...attributes,
  });

const form = (pageLogic: IFlatCustomField['logic'] = {}) => [
  page('p1', { logic: pageLogic }),
  select('q1'),
  makeCustomField({ id: 'scale', input_type: 'linear_scale', maximum: 5 }),
  page('p2'),
  select('q2'),
  page('p3'),
  page('the-end', { key: 'form_end' }),
];

const logicOf = (fields: IFlatCustomField[], id: string) =>
  fields.find((field) => field.id === id)?.logic;

describe('questionRules', () => {
  it('shows the jumps of a question as rules, the end as the end page', () => {
    const fields = form({
      jumps: [
        {
          when: { all: [{ field: 'q1', op: 'none_of', value: ['q1-a'] }] },
          goto: 'end',
        },
        {
          when: { all: [{ field: 'q1', op: 'one_of', value: ['q1-a'] }] },
          goto: 'p3',
        },
        {
          when: { all: [{ field: 'scale', op: 'one_of', value: [2] }] },
          goto: 'p2',
        },
        { when: { all: [{ field: 'q1', op: 'absent' }] }, goto: 'p2' },
      ],
    });

    expect(questionRules(fields, 'q1')).toEqual([
      { if: 'any_other_answer', goto: 'the-end' },
      { if: 'q1-a', goto: 'p3' },
      { if: 'no_answer', goto: 'p2' },
    ]);
    expect(questionRules(fields, 'scale')).toEqual([{ if: 2, goto: 'p2' }]);
  });

  it('leaves out jumps it cannot show as one rule', () => {
    const fields = form({
      jumps: [
        {
          when: {
            all: [
              { field: 'q1', op: 'one_of', value: ['q1-a'] },
              { field: 'scale', op: 'one_of', value: [2] },
            ],
          },
          goto: 'p3',
        },
        {
          when: {
            all: [{ field: 'q1', op: 'one_of', value: ['q1-a', 'q1-b'] }],
          },
          goto: 'p3',
        },
      ],
    });

    expect(questionRules(fields, 'q1')).toEqual([]);
  });

  it('keeps only the first jump of an answer, the one that matches', () => {
    const fields = form({
      jumps: [
        {
          when: { all: [{ field: 'q1', op: 'one_of', value: ['q1-a'] }] },
          goto: 'p3',
        },
        {
          when: { all: [{ field: 'q1', op: 'one_of', value: ['q1-a'] }] },
          goto: 'p2',
        },
      ],
    });

    expect(questionRules(fields, 'q1')).toEqual([{ if: 'q1-a', goto: 'p3' }]);
  });
});

describe('setQuestionRules', () => {
  it('stores the rules on the page, in their order', () => {
    const result = setQuestionRules(form(), 'q1', [
      { if: 'q1-a', goto: 'p2' },
      { if: 'no_answer', goto: 'p3' },
      { if: 'any_other_answer', goto: 'the-end' },
    ]);

    expect(logicOf(result, 'p1')).toEqual({
      jumps: [
        {
          when: { all: [{ field: 'q1', op: 'one_of', value: ['q1-a'] }] },
          goto: 'p2',
        },
        { when: { all: [{ field: 'q1', op: 'absent' }] }, goto: 'p3' },
        {
          when: { all: [{ field: 'q1', op: 'none_of', value: ['q1-a'] }] },
          goto: 'end',
        },
      ],
    });
    expect(questionRules(result, 'q1')).toEqual([
      { if: 'q1-a', goto: 'p2' },
      { if: 'no_answer', goto: 'p3' },
      { if: 'any_other_answer', goto: 'the-end' },
    ]);
  });

  it("puts the rules where the question's first rule was", () => {
    const scaleJump = {
      when: { all: [{ field: 'scale', op: 'one_of' as const, value: [2] }] },
      goto: 'p3',
    };
    const fields = form({
      jumps: [
        {
          when: { all: [{ field: 'q1', op: 'one_of', value: ['q1-a'] }] },
          goto: 'p2',
        },
        scaleJump,
      ],
    });

    const result = setQuestionRules(fields, 'q1', [
      { if: 'q1-b', goto: 'the-end' },
    ]);

    expect(logicOf(result, 'p1')).toEqual({
      jumps: [
        {
          when: { all: [{ field: 'q1', op: 'one_of', value: ['q1-b'] }] },
          goto: 'end',
        },
        scaleJump,
      ],
    });
  });

  it('matches any answer with any other answer when no answer has a rule', () => {
    const result = setQuestionRules(form(), 'q1', [
      { if: 'any_other_answer', goto: 'p3' },
    ]);

    expect(logicOf(result, 'p1')).toEqual({
      jumps: [{ when: { all: [{ field: 'q1', op: 'present' }] }, goto: 'p3' }],
    });
  });

  it('uses the operators of multiple choice and scales', () => {
    const fields = [
      page('p1'),
      select('multi', { input_type: 'multiselect' }),
      makeCustomField({ id: 'scale', input_type: 'linear_scale' }),
      page('p2'),
    ];

    const withMulti = setQuestionRules(fields, 'multi', [
      { if: 'multi-a', goto: 'p2' },
      { if: 'any_other_answer', goto: 'p2' },
    ]);
    const result = setQuestionRules(withMulti, 'scale', [
      { if: 3, goto: 'p2' },
      { if: 'any_other_answer', goto: 'p2' },
    ]);

    expect(logicOf(result, 'p1')?.jumps?.map((jump) => jump.when)).toEqual([
      { all: [{ field: 'multi', op: 'contains_any', value: ['multi-a'] }] },
      {
        all: [
          { field: 'multi', op: 'contains_other_than', value: ['multi-a'] },
        ],
      },
      { all: [{ field: 'scale', op: 'one_of', value: [3] }] },
      { all: [{ field: 'scale', op: 'none_of', value: [3] }] },
    ]);
  });

  it('keeps the jumps of other questions and those it cannot show', () => {
    const combined = {
      when: {
        any: [
          { field: 'q1', op: 'absent' as const },
          { field: 'scale', op: 'absent' as const },
        ],
      },
      goto: 'p2',
    };
    const scaleJump = {
      when: { all: [{ field: 'scale', op: 'one_of' as const, value: [1] }] },
      goto: 'p3',
    };
    const fields = form({
      jumps: [
        combined,
        {
          when: { all: [{ field: 'q1', op: 'one_of', value: ['q1-a'] }] },
          goto: 'p2',
        },
        scaleJump,
      ],
      next: 'p3',
    });

    const result = setQuestionRules(fields, 'q1', []);

    expect(logicOf(result, 'p1')).toEqual({
      jumps: [combined, scaleJump],
      next: 'p3',
    });
  });

  it('removes the jumps key when no jumps are left', () => {
    const fields = setQuestionRules(form(), 'q1', [{ if: 'q1-a', goto: 'p2' }]);

    expect(logicOf(setQuestionRules(fields, 'q1', []), 'p1')).toEqual({});
  });

  it('leaves the pages without the question untouched', () => {
    const fields = form();

    const result = setQuestionRules(fields, 'q1', [{ if: 'q1-a', goto: 'p2' }]);

    expect(result[3]).toBe(fields[3]);
  });
});

// What gets dropped is in the shared fixtures (displayConditions.parity.test.ts).
describe('pruneJumps', () => {
  it('returns the same fields when nothing is dropped, so nothing re-renders', () => {
    const fields = form({
      jumps: [
        {
          when: { all: [{ field: 'q1', op: 'one_of', value: ['q1-a'] }] },
          goto: 'p3',
        },
      ],
    });

    expect(pruneJumps(fields)).toBe(fields);
  });

  it('drops the jumps key when no jump is left', () => {
    const fields = form({
      jumps: [
        { when: { all: [{ field: 'gone', op: 'present' }] }, goto: 'p3' },
      ],
      next: 'p3',
    });

    expect(pruneJumps(fields)[0].logic).toEqual({ next: 'p3' });
  });
});

describe('sortJumpsFarthestFirst', () => {
  it("orders each page's rules farthest target first", () => {
    const fields = form({
      jumps: [
        {
          when: { all: [{ field: 'q1', op: 'one_of', value: ['q1-a'] }] },
          goto: 'p2',
        },
        { when: { all: [{ field: 'q1', op: 'absent' }] }, goto: 'end' },
        {
          when: { all: [{ field: 'scale', op: 'one_of', value: [2] }] },
          goto: 'p3',
        },
      ],
    });

    expect(logicOf(sortJumpsFarthestFirst(fields), 'p1')).toEqual({
      jumps: [
        { when: { all: [{ field: 'q1', op: 'absent' }] }, goto: 'end' },
        {
          when: { all: [{ field: 'scale', op: 'one_of', value: [2] }] },
          goto: 'p3',
        },
        {
          when: { all: [{ field: 'q1', op: 'one_of', value: ['q1-a'] }] },
          goto: 'p2',
        },
      ],
    });
  });
});

describe('followNewQuestionId', () => {
  const switchType = (
    fields: IFlatCustomField[],
    oldId: string,
    newId: string,
    input_type: IFlatCustomField['input_type'],
    advancedLogic: boolean
  ) =>
    followNewQuestionId(
      fields.map((field) =>
        field.id === oldId ? { ...field, id: newId, input_type } : field
      ),
      oldId,
      newId,
      { advancedLogic }
    );

  const scaleJump: Jump = {
    when: { all: [{ field: 'scale', op: 'one_of', value: [2] }] },
    goto: 'p2',
  };

  it('drops the rules of a question that becomes multiple choice without advanced logic', () => {
    const fields = form({
      jumps: [
        {
          when: { all: [{ field: 'q1', op: 'one_of', value: ['q1-a'] }] },
          goto: 'p3',
        },
        scaleJump,
      ],
    });

    const result = switchType(fields, 'q1', 'new-q1', 'multiselect', false);

    expect(logicOf(result, 'p1')).toEqual({ jumps: [scaleJump] });
  });

  it('keeps the rules of a question that becomes multiple choice with advanced logic, in their place', () => {
    const fields = form({
      jumps: [
        {
          when: { all: [{ field: 'q1', op: 'one_of', value: ['q1-a'] }] },
          goto: 'p3',
        },
        scaleJump,
        {
          when: {
            any: [
              { field: 'q1', op: 'none_of', value: ['q1-a', 'q1-b'] },
              { field: 'scale', op: 'one_of', value: [5] },
              { field: 'q1', op: 'absent' },
            ],
          },
          goto: 'end',
        },
      ],
    });

    const result = switchType(fields, 'q1', 'new-q1', 'multiselect', true);

    expect(logicOf(result, 'p1')).toEqual({
      jumps: [
        {
          when: {
            all: [{ field: 'new-q1', op: 'contains_any', value: ['q1-a'] }],
          },
          goto: 'p3',
        },
        scaleJump,
        {
          when: {
            any: [
              {
                field: 'new-q1',
                op: 'contains_other_than',
                value: ['q1-a', 'q1-b'],
              },
              { field: 'scale', op: 'one_of', value: [5] },
              { field: 'new-q1', op: 'absent' },
            ],
          },
          goto: 'end',
        },
      ],
    });
  });
});

describe('tidyLogic', () => {
  it('moves the rules of a multiple choice question that moved as they are, in their order', () => {
    const noneOf: Jump = {
      when: { all: [{ field: 'many', op: 'none_of', value: ['many-a'] }] },
      goto: 'p3',
    };
    const either: Jump = {
      when: {
        all: [{ field: 'many', op: 'contains_any', value: ['many-b'] }],
      },
      goto: 'end',
    };
    const [p1, q1, scale, p2, q2, ...rest] = form({ jumps: [noneOf, either] });
    const many = select('many', { input_type: 'multiselect' });

    const result = tidyLogic([p1, q1, scale, p2, q2, many, ...rest]);

    expect(logicOf(result, 'p1')).toEqual({});
    expect(logicOf(result, 'p2')).toEqual({ jumps: [noneOf, either] });
  });

  it('moves the rules of a question that moved to another page', () => {
    const fields = setQuestionRules(form(), 'q1', [{ if: 'q1-a', goto: 'p3' }]);
    const [p1, q1, scale, p2, q2, ...rest] = fields;

    const result = tidyLogic([p1, scale, p2, q1, q2, ...rest]);

    expect(logicOf(result, 'p1')).toEqual({});
    expect(logicOf(result, 'p2')).toEqual({
      jumps: [
        {
          when: { all: [{ field: 'q1', op: 'one_of', value: ['q1-a'] }] },
          goto: 'p3',
        },
      ],
    });
  });

  it('moves all rules of a number question that moved, in their order', () => {
    const under18: Jump = {
      when: { all: [{ field: 'age', op: 'lt', value: 18 }] },
      goto: 'p3',
    };
    const answered: Jump = {
      when: { all: [{ field: 'age', op: 'present' }] },
      goto: 'end',
    };
    const other: Jump = {
      when: { all: [{ field: 'q2', op: 'absent' }] },
      goto: 'p3',
    };
    const [p1, q1, scale, p2, q2, ...rest] = form({
      jumps: [under18, answered],
    });
    const age = makeCustomField({ id: 'age', input_type: 'number' });
    const p2WithJump = { ...p2, logic: { jumps: [other] } };

    const result = tidyLogic([p1, q1, scale, p2WithJump, q2, age, ...rest]);

    expect(logicOf(result, 'p1')).toEqual({});
    expect(logicOf(result, 'p2')).toEqual({
      jumps: [other, under18, answered],
    });
  });

  it('moves a rule on several conditions of a question that moved, with its other rules in order', () => {
    const either: Jump = {
      when: {
        any: [
          { field: 'q1', op: 'one_of', value: ['q1-a'] },
          { field: 'q1', op: 'absent' },
        ],
      },
      goto: 'p3',
    };
    const answered: Jump = {
      when: { all: [{ field: 'q1', op: 'present' }] },
      goto: 'end',
    };
    const both: Jump = {
      when: {
        all: [
          { field: 'q1', op: 'present' },
          { field: 'scale', op: 'present' },
        ],
      },
      goto: 'p3',
    };
    const [p1, q1, scale, p2, q2, ...rest] = form({
      jumps: [either, answered, both],
    });

    const result = tidyLogic([p1, scale, p2, q1, q2, ...rest]);

    expect(logicOf(result, 'p1')).toEqual({ jumps: [both] });
    expect(logicOf(result, 'p2')).toEqual({ jumps: [either, answered] });
  });

  it('moves the rules of a matrix that moved with their statements, in their order', () => {
    const safety: Jump = {
      when: {
        all: [
          { field: 'matrix', statement: 'safety', op: 'one_of', value: [1] },
        ],
      },
      goto: 'p3',
    };
    const clean: Jump = {
      when: {
        all: [
          { field: 'matrix', statement: 'clean', op: 'one_of', value: [1] },
        ],
      },
      goto: 'end',
    };
    const [p1, q1, scale, p2, q2, ...rest] = form({ jumps: [safety, clean] });
    const matrix = makeCustomField({
      id: 'matrix',
      input_type: 'matrix_linear_scale',
      maximum: 5,
    });

    const result = tidyLogic([p1, q1, scale, p2, q2, matrix, ...rest]);

    expect(logicOf(result, 'p1')).toEqual({});
    expect(logicOf(result, 'p2')).toEqual({ jumps: [safety, clean] });
  });

  it('returns the fields as they are when nothing moved', () => {
    const fields = setQuestionRules(form(), 'q1', [{ if: 'q1-a', goto: 'p3' }]);

    expect(tidyLogic(fields)).toBe(fields);
  });
});

describe('next page', () => {
  it('shows the end as the end page and stores the end page as the end', () => {
    const fields = form({ next: 'end' });

    expect(pageNext(fields, fields[0])).toBe('the-end');
    expect(withPageNext(fields, fields[0], 'the-end')).toEqual({
      next: 'end',
    });
    expect(withPageNext(fields, fields[0], 'p3')).toEqual({ next: 'p3' });
    expect(withPageNext(fields, fields[0], undefined)).toEqual({});
  });
});

describe('logic targeting a page', () => {
  const makeFields = () =>
    form({
      jumps: [
        {
          when: { all: [{ field: 'q1', op: 'one_of', value: ['q1-a'] }] },
          goto: 'p2',
        },
        {
          when: { all: [{ field: 'q1', op: 'one_of', value: ['q1-b'] }] },
          goto: 'p3',
        },
      ],
      next: 'p3',
    });

  it('finds jumps and next pages that go to a page', () => {
    const fields = makeFields();

    expect(hasLogicTargeting(fields, fields[3])).toBe(true);
    expect(hasLogicTargeting(fields, fields[5])).toBe(true);
    expect(hasLogicTargeting(fields, fields[6])).toBe(false);
  });

  it('removes only the logic that goes to the page', () => {
    const fields = makeFields();

    const result = removeLogicTargeting(fields, fields[5]);

    expect(result[0].logic).toEqual({
      jumps: [
        {
          when: { all: [{ field: 'q1', op: 'one_of', value: ['q1-a'] }] },
          goto: 'p2',
        },
      ],
    });
    expect(hasLogicTargeting(result, result[5])).toBe(false);
    expect(result[3]).toBe(fields[3]);
  });

  it('leaves fields without logic to the page untouched', () => {
    const fields = makeFields();

    const result = removeLogicTargeting(fields, fields[6]);

    result.forEach((field, index) => expect(field).toBe(fields[index]));
  });
});

describe('isTargetAfter', () => {
  it('accepts later pages and the end, and nothing at all', () => {
    const fields = form();

    expect(isTargetAfter(fields, 'q1', 'p2')).toBe(true);
    expect(isTargetAfter(fields, 'q1', 'end')).toBe(true);
    expect(isTargetAfter(fields, 'q1', undefined)).toBe(true);
    expect(isTargetAfter(fields, 'q2', 'p2')).toBe(false);
    expect(isTargetAfter(fields, 'q1', 'unknown')).toBe(false);
  });
});

describe('what logic uses', () => {
  const fields = [
    ...form({
      jumps: [
        {
          when: { all: [{ field: 'q1', op: 'none_of', value: ['q1-a'] }] },
          goto: 'p3',
        },
      ],
    }),
    makeCustomField({
      id: 'matrix',
      input_type: 'matrix_linear_scale',
      matrix_statements: [
        { id: 'safety', key: 'safety', title_multiloc: {} },
        { id: 'clean', key: 'clean', title_multiloc: {} },
      ],
    }),
    makeCustomField({
      id: 'shown',
      input_type: 'text',
      logic: {
        display: {
          all: [{ field: 'matrix', statement: 'safety', op: 'present' }],
        },
      },
    }),
  ];

  it('lists the questions rules use, and those with a display rule', () => {
    expect([...questionIdsInLogic(fields)].sort()).toEqual([
      'matrix',
      'q1',
      'shown',
    ]);
  });

  it('tells whether rules use an option, also in an any-other-answer list', () => {
    expect(optionInLogic(fields, 'q1', 'q1-a')).toBe(true);
    expect(optionInLogic(fields, 'q1', 'q1-b')).toBe(false);
    expect(optionInLogic(fields, 'q2', 'q1-a')).toBe(false);
  });

  it('tells whether rules use a matrix statement', () => {
    expect(statementInLogic(fields, 'matrix', 'safety')).toBe(true);
    expect(statementInLogic(fields, 'matrix', 'clean')).toBe(false);
  });

  it('tells whether rules use scale answers above a maximum', () => {
    const scaleFields = [
      ...form({
        jumps: [
          {
            when: { all: [{ field: 'scale', op: 'none_of', value: [4] }] },
            goto: 'p3',
          },
        ],
      }),
      makeCustomField({
        id: 'shown',
        input_type: 'text',
        logic: {
          display: {
            all: [
              {
                field: 'matrix',
                statement: 'safety',
                op: 'one_of',
                value: [2, 5],
              },
            ],
          },
        },
      }),
    ];

    expect(scaleValueAboveInLogic(scaleFields, 'scale', 3)).toBe(true);
    expect(scaleValueAboveInLogic(scaleFields, 'scale', 4)).toBe(false);
    expect(scaleValueAboveInLogic(scaleFields, 'matrix', 4)).toBe(true);
    expect(scaleValueAboveInLogic(scaleFields, 'matrix', 5)).toBe(false);
  });

  it('tells whether a page has jumps', () => {
    expect(hasPageJumps(fields[0])).toBe(true);
    expect(hasPageJumps(fields[3])).toBe(false);
  });
});

describe('pruneLogic', () => {
  const q1IsA: Jump = {
    when: { all: [{ field: 'q1', op: 'one_of', value: ['q1-a'] }] },
    goto: 'p3',
  };

  it('moves the jumps of a question to the page it was dragged to right away', () => {
    const [p1, q1, scale, p2, q2, ...rest] = form({ jumps: [q1IsA] });

    const result = pruneLogic([p1, scale, p2, q1, q2, ...rest]);

    expect(logicOf(result, 'p1')).toEqual({});
    expect(logicOf(result, 'p2')).toEqual({ jumps: [q1IsA] });
  });

  it('keeps those jumps when the page they came from is then deleted', () => {
    const fields = pruneLogic([
      page('p1', { logic: { jumps: [q1IsA] } }),
      page('p2'),
      select('q1'),
      page('p3'),
    ]);

    const result = pruneLogic(deleteField(fields, 'p1'));

    expect(logicOf(result, 'p2')).toEqual({ jumps: [q1IsA] });
  });

  it('drops a jump on two questions that are no longer on the same page', () => {
    const both: Jump = {
      when: {
        all: [
          { field: 'q1', op: 'one_of', value: ['q1-a'] },
          { field: 'scale', op: 'present' },
        ],
      },
      goto: 'p3',
    };
    const [p1, q1, scale, p2, q2, ...rest] = form({ jumps: [both] });

    const result = pruneLogic([p1, scale, p2, q1, q2, ...rest]);

    expect(logicOf(result, 'p1')).toEqual({});
    expect(logicOf(result, 'p2')).toEqual({});
  });

  it('returns the same array when nothing changed', () => {
    const fields = form({ jumps: [q1IsA] });

    expect(pruneLogic(fields)).toBe(fields);
  });
});
