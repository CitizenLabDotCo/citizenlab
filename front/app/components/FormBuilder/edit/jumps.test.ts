import { IFlatCustomField } from 'api/custom_fields/types';

import { builderOperators } from 'components/FormBuilder/displayConditions';

import { Condition, Rule, Jump } from 'utils/formLogic/types';
import { makeCustomField } from 'utils/testUtils/customFields';

import {
  hasJumpConflict,
  hasLogic,
  jumpConflicts,
  jumpError,
  jumpOperators,
  jumpSources,
  conditionFor,
  moveJump,
  newJump,
  setJumps,
  withValues,
} from './jumps';

const page = (id: string, attributes: Partial<IFlatCustomField> = {}) =>
  makeCustomField({ id, input_type: 'page', ...attributes });

const choice = (
  id: string,
  input_type: IFlatCustomField['input_type'] = 'select',
  attributes: Partial<IFlatCustomField> = {}
) =>
  makeCustomField({
    id,
    input_type,
    options: [
      { id: `${id}-a`, title_multiloc: {} },
      { id: `${id}-b`, title_multiloc: {} },
      { id: `${id}-c`, title_multiloc: {} },
    ],
    ...attributes,
  });

const scale = makeCustomField({
  id: 'scale',
  input_type: 'linear_scale',
  maximum: 5,
});

const form = (jumps: Jump[] = []) => [
  page('p1', { logic: jumps.length > 0 ? { jumps } : {} }),
  choice('q1'),
  makeCustomField({ id: 'text', input_type: 'text' }),
  scale,
  page('p2'),
  choice('q2'),
  page('p3'),
  page('the-end', { key: 'form_end' }),
];

// A single condition becomes a rule of one condition.
const jump = (when: Condition | Rule, goto: string): Jump => ({
  when: 'field' in when ? { all: [when] } : when,
  goto,
});

const age = makeCustomField({ id: 'age', input_type: 'number' });

describe('jumpSources', () => {
  it('includes sentiment questions', () => {
    const fields = [
      page('p1'),
      makeCustomField({ id: 'mood', input_type: 'sentiment_linear_scale' }),
      page('p2'),
    ];
    expect(jumpSources(fields, 'p1').map((field) => field.id)).toEqual([
      'mood',
    ]);
  });

  it('lists the questions of the page that can have jumps', () => {
    expect(jumpSources(form(), 'p1').map((field) => field.id)).toEqual([
      'q1',
      'scale',
    ]);
  });

  it.each(['multiselect', 'multiselect_image'] as const)(
    'includes %s questions without jumps',
    (inputType) => {
      const fields = [page('p1'), choice('multi', inputType), page('p2')];

      expect(jumpSources(fields, 'p1').map((field) => field.id)).toEqual([
        'multi',
      ]);
    }
  );
});

describe('jumpOperators', () => {
  it('offers the operators of display conditions for each type', () => {
    const sources = [
      choice('q'),
      makeCustomField({ id: 'mood', input_type: 'sentiment_linear_scale' }),
      scale,
      choice('m', 'multiselect'),
      age,
    ];
    sources.forEach((source) =>
      expect(jumpOperators(source)).toEqual(builderOperators(source))
    );
    expect(jumpOperators(scale)).toEqual([
      'one_of',
      'none_of',
      'present',
      'absent',
    ]);
    expect(jumpOperators(choice('m', 'multiselect'))).toEqual([
      'contains_any',
      'contains_all',
      'none_of',
      'contains_other_than',
      'present',
      'absent',
    ]);
    expect(jumpOperators(age)).toEqual([
      'lt',
      'lte',
      'gt',
      'gte',
      'eq',
      'present',
      'absent',
    ]);
  });

  it('leaves out "is not answered" for a required question', () => {
    expect(jumpOperators(choice('q', 'select', { required: true }))).toEqual([
      'one_of',
      'none_of',
      'present',
    ]);
  });
});

describe('conditionFor', () => {
  it('starts with the first answer when the operator needs answers', () => {
    expect(conditionFor(choice('q1'), 'one_of')).toEqual({
      field: 'q1',
      op: 'one_of',
      value: ['q1-a'],
    });
    expect(conditionFor(scale, 'one_of')).toEqual({
      field: 'scale',
      op: 'one_of',
      value: [1],
    });
    expect(conditionFor(choice('q1'), 'absent')).toEqual({
      field: 'q1',
      op: 'absent',
    });
  });
});

describe('conditionFor and withValues on a number question', () => {
  it('starts a comparison without a number, and stores one number', () => {
    const condition = conditionFor(age, 'gte');

    expect(condition).toEqual({ field: 'age', op: 'gte' });
    expect(withValues(condition, [18.5])).toEqual({
      field: 'age',
      op: 'gte',
      value: 18.5,
    });
  });
});

describe('newJump', () => {
  it('uses the preferred question when it can carry a jump', () => {
    expect(newJump(form(), 'p1', 'scale')?.when).toEqual({
      all: [{ field: 'scale', op: 'one_of', value: [1] }],
    });
    expect(newJump(form(), 'p1', 'text')?.when).toMatchObject({
      all: [{ field: 'q1' }],
    });
  });

  it('uses the first question and goes to the page after the next one', () => {
    expect(newJump(form(), 'p1')).toEqual(
      jump({ field: 'q1', op: 'one_of', value: ['q1-a'] }, 'p3')
    );
  });

  it('starts a rule on a multiple choice question with its first answer', () => {
    const fields = [
      page('p1'),
      choice('multi', 'multiselect'),
      page('p2'),
      page('p3'),
    ];

    expect(newJump(fields, 'p1')).toEqual(
      jump({ field: 'multi', op: 'contains_any', value: ['multi-a'] }, 'p3')
    );
  });

  it('stores the end page as the end', () => {
    expect(newJump(form(), 'p2')?.goto).toEqual('end');
  });

  it('returns nothing when no question on the page can have a jump', () => {
    expect(newJump(form(), 'p3')).toBeUndefined();
  });
});

describe('moveJump and setJumps', () => {
  it('moves a jump and stores the list on the page', () => {
    const a = jump({ field: 'q1', op: 'absent' }, 'p2');
    const b = jump({ field: 'scale', op: 'absent' }, 'p3');

    const result = setJumps(form([a, b]), 'p1', moveJump([a, b], 1, 0));

    expect(result[0].logic).toEqual({ jumps: [b, a] });
    expect(setJumps(result, 'p1', [])[0].logic).toEqual({});
  });
});

describe('jumpConflicts', () => {
  const conflictsOf = (jumps: Jump[]) => jumpConflicts(form(jumps), jumps);

  it('reports earlier rules on another question that go elsewhere', () => {
    expect(
      conflictsOf([
        jump({ field: 'q1', op: 'one_of', value: ['q1-a'] }, 'p2'),
        jump({ field: 'scale', op: 'one_of', value: [3] }, 'p3'),
        jump({ field: 'scale', op: 'one_of', value: [4] }, 'p2'),
      ])
    ).toEqual([[], [0], []]);
  });

  it('ignores rules that go to the same page', () => {
    expect(
      conflictsOf([
        jump({ field: 'q1', op: 'present' }, 'p2'),
        jump({ field: 'scale', op: 'present' }, 'p2'),
      ])
    ).toEqual([[], []]);
  });

  it('ignores answers of one question that exclude each other', () => {
    expect(
      conflictsOf([
        jump({ field: 'q1', op: 'one_of', value: ['q1-a'] }, 'p2'),
        jump({ field: 'q1', op: 'none_of', value: ['q1-a'] }, 'p3'),
        jump({ field: 'q1', op: 'absent' }, 'the-end'),
      ])
    ).toEqual([[], [], []]);
  });

  it('reports answers of one question that overlap', () => {
    expect(
      conflictsOf([
        jump({ field: 'q1', op: 'none_of', value: ['q1-a'] }, 'p2'),
        jump({ field: 'q1', op: 'one_of', value: ['q1-b'] }, 'p3'),
      ])
    ).toEqual([[], [0]]);
  });

  it('reports two options of a multiple choice question', () => {
    const fields = [
      page('p1'),
      choice('m', 'multiselect'),
      page('p2'),
      page('p3'),
    ];
    const jumps = [
      jump({ field: 'm', op: 'contains_any', value: ['m-a'] }, 'p2'),
      jump({ field: 'm', op: 'contains_any', value: ['m-b'] }, 'p3'),
    ];

    expect(jumpConflicts(fields, jumps)).toEqual([[], [0]]);
  });
});

describe('jumpConflicts on rules with several conditions', () => {
  const conflictsOf = (jumps: Jump[]) => jumpConflicts(form(jumps), jumps);
  const q1a: Condition = { field: 'q1', op: 'one_of', value: ['q1-a'] };
  const q1b: Condition = { field: 'q1', op: 'one_of', value: ['q1-b'] };
  const scale3: Condition = { field: 'scale', op: 'one_of', value: [3] };

  it('reports an earlier rule whose conditions some answers match together with the later ones', () => {
    expect(
      conflictsOf([
        jump({ all: [q1a, scale3] }, 'p2'),
        jump({ field: 'scale', op: 'present' }, 'p3'),
        jump({ any: [q1b, scale3] }, 'the-end'),
      ])
    ).toEqual([[], [0], [0, 1]]);
  });

  it('ignores an earlier rule whose conditions can never match together with the later ones', () => {
    expect(
      conflictsOf([
        jump({ all: [q1a, scale3] }, 'p2'),
        jump({ all: [q1b, { field: 'scale', op: 'present' }] }, 'p3'),
        jump({ any: [q1b, { field: 'scale', op: 'absent' }] }, 'p3'),
      ])
    ).toEqual([[], [], []]);
  });

  it('finds the numbers between two comparisons among other values', () => {
    const fields = [page('p1'), age, page('p2'), page('p3')];
    const between: Jump['when'] = {
      all: [
        { field: 'age', op: 'gt', value: 10 },
        { field: 'age', op: 'lt', value: 12 },
      ],
    };
    const jumps = [
      jump(between, 'p2'),
      jump(
        {
          all: [
            { field: 'age', op: 'gt', value: 0 },
            { field: 'age', op: 'lt', value: 100 },
          ],
        },
        'p3'
      ),
      jump(
        {
          all: [
            { field: 'age', op: 'gte', value: 12 },
            { field: 'age', op: 'lt', value: 100 },
          ],
        },
        'p3'
      ),
    ];

    expect(jumpConflicts(fields, jumps)).toEqual([[], [0], []]);
  });

  it('combines more than two answers of a multiple choice question', () => {
    const fields = [
      page('p1'),
      choice('m', 'multiselect'),
      page('p2'),
      page('p3'),
    ];
    const ticked = (value: string): Condition => ({
      field: 'm',
      op: 'contains_any',
      value: [value],
    });
    const jumps = [
      jump({ all: [ticked('m-a'), ticked('m-b'), ticked('m-c')] }, 'p2'),
      jump({ field: 'm', op: 'contains_other_than', value: ['m-a'] }, 'p3'),
    ];

    expect(jumpConflicts(fields, jumps)).toEqual([[], [0]]);
  });
});

describe('on a matrix question', () => {
  const matrix = makeCustomField({
    id: 'matrix',
    input_type: 'matrix_linear_scale',
    maximum: 5,
    matrix_statements: [
      { id: 'safety', key: 'safety', title_multiloc: {} },
      { id: 'clean', key: 'clean', title_multiloc: {} },
    ],
  });
  const fields = [page('p1'), matrix, page('p2'), page('p3')];
  const on = (
    statement: string,
    op: Condition['op'],
    value?: unknown
  ): Condition => ({
    field: 'matrix',
    statement,
    op,
    ...(value !== undefined && { value }),
  });

  it('offers the scale operators, without "is not answered" when required', () => {
    expect(jumpOperators(matrix)).toEqual([
      'one_of',
      'none_of',
      'present',
      'absent',
    ]);
    expect(jumpOperators({ ...matrix, required: true })).toEqual([
      'one_of',
      'none_of',
      'present',
    ]);
  });

  it('starts a condition on the first statement, or keeps the given one', () => {
    expect(conditionFor(matrix, 'one_of')).toEqual(on('safety', 'one_of', [1]));
    expect(conditionFor(matrix, 'none_of', 'clean')).toEqual(
      on('clean', 'none_of', [1])
    );
    expect(conditionFor(matrix, 'absent', 'clean')).toEqual(
      on('clean', 'absent')
    );
  });

  it('only reports overlapping answers of the same statement', () => {
    const jumps = [
      jump(on('safety', 'one_of', [1]), 'p2'),
      jump(on('safety', 'none_of', [1]), 'p3'),
      jump(on('clean', 'one_of', [1]), 'p3'),
      jump(on('safety', 'present'), 'p2'),
    ];

    expect(jumpConflicts(fields, jumps)).toEqual([[], [], [0], [1, 2]]);
  });
});

describe('jumpConflicts on a number question', () => {
  const fields = [page('p1'), age, page('p2'), page('p3')];
  const conflictsOf = (jumps: Jump[]) => jumpConflicts(fields, jumps);

  it('reports comparisons that some answers match both of', () => {
    expect(
      conflictsOf([
        jump({ field: 'age', op: 'lt', value: 18 }, 'p2'),
        jump({ field: 'age', op: 'lt', value: 65 }, 'p3'),
        jump({ field: 'age', op: 'gt', value: 17 }, 'p3'),
        jump({ field: 'age', op: 'present' }, 'p3'),
      ])
    ).toEqual([[], [0], [0], [0]]);
  });

  it('ignores comparisons no answer matches both of', () => {
    expect(
      conflictsOf([
        jump({ field: 'age', op: 'lt', value: 18 }, 'p2'),
        jump({ field: 'age', op: 'gte', value: 18 }, 'p3'),
        jump({ field: 'age', op: 'eq', value: 10.5 }, 'p3'),
        jump({ field: 'age', op: 'absent' }, 'p3'),
      ])
    ).toEqual([[], [], [0], []]);
  });

  it('finds an overlap between two close values', () => {
    expect(
      conflictsOf([
        jump({ field: 'age', op: 'gt', value: 17.99 }, 'p2'),
        jump({ field: 'age', op: 'lt', value: 18 }, 'p3'),
      ])
    ).toEqual([[], [0]]);
  });
});

describe('jumpError', () => {
  it('reports a comparison without a number', () => {
    const fields = [page('p1'), age, page('p2')];

    expect(
      jumpError(fields, 'p1', jump({ field: 'age', op: 'lt' }, 'p2'))
    ).toEqual('answers');
    expect(
      jumpError(fields, 'p1', jump({ field: 'age', op: 'lt', value: 0 }, 'p2'))
    ).toBeUndefined();
  });

  it('reports a target that is not after the page', () => {
    expect(
      jumpError(form(), 'p2', jump({ field: 'q2', op: 'present' }, 'p1'))
    ).toEqual('target');
  });

  it('reports an operator without answers', () => {
    expect(
      jumpError(
        form(),
        'p1',
        jump({ field: 'q1', op: 'none_of', value: [] }, 'p2')
      )
    ).toEqual('answers');
  });

  it('reports any condition of a rule without answers', () => {
    expect(
      jumpError(
        form(),
        'p1',
        jump(
          {
            any: [
              { field: 'q1', op: 'present' },
              { field: 'scale', op: 'none_of', value: [] },
            ],
          },
          'p2'
        )
      )
    ).toEqual('answers');
  });

  it('accepts the end and later pages', () => {
    expect(
      jumpError(form(), 'p1', jump({ field: 'q1', op: 'present' }, 'end'))
    ).toBeUndefined();
    expect(
      jumpError(form(), 'p1', jump({ field: 'q1', op: 'present' }, 'p3'))
    ).toBeUndefined();
  });
});

describe('hasLogic', () => {
  const field = (fields: IFlatCustomField[], id: string) => {
    const found = fields.find((f) => f.id === id);
    if (!found) throw new Error(id);
    return found;
  };

  it('is true for a page with rules and for the questions they use', () => {
    const fields = form([jump({ field: 'q1', op: 'present' }, 'p3')]);
    expect(hasLogic(fields, field(fields, 'p1'))).toBe(true);
    expect(hasLogic(fields, field(fields, 'q1'))).toBe(true);
    expect(hasLogic(fields, field(fields, 'scale'))).toBe(false);
    expect(hasLogic(fields, field(fields, 'p2'))).toBe(false);
  });

  it('is true for each question a rule on several conditions uses', () => {
    const fields = form([
      jump(
        {
          all: [
            { field: 'q1', op: 'present' },
            { field: 'scale', op: 'present' },
          ],
        },
        'p3'
      ),
    ]);
    expect(hasLogic(fields, field(fields, 'q1'))).toBe(true);
    expect(hasLogic(fields, field(fields, 'scale'))).toBe(true);
    expect(hasLogic(fields, field(fields, 'text'))).toBe(false);
  });

  it('is true for a page that goes to another page and for a condition', () => {
    const q1Answered: Rule = { all: [{ field: 'q1', op: 'present' }] };
    const fields = form().map((f) => {
      if (f.id === 'p2') return { ...f, logic: { next: 'end' } };
      if (f.id === 'q2') {
        return { ...f, logic: { display: q1Answered } };
      }
      return f;
    });
    expect(hasLogic(fields, field(fields, 'p2'))).toBe(true);
    expect(hasLogic(fields, field(fields, 'q2'))).toBe(true);
  });
});

describe('hasJumpConflict', () => {
  it('is true when an earlier rule wins for some answers of a later one', () => {
    const conflicting = form([
      jump({ field: 'q1', op: 'present' }, 'p2'),
      jump({ field: 'q1', op: 'one_of', value: ['q1-a'] }, 'p3'),
    ]);
    const separate = form([
      jump({ field: 'q1', op: 'one_of', value: ['q1-a'] }, 'p2'),
      jump({ field: 'q1', op: 'one_of', value: ['q1-b'] }, 'p3'),
    ]);
    expect(hasJumpConflict(conflicting, conflicting[0])).toBe(true);
    expect(hasJumpConflict(separate, separate[0])).toBe(false);
  });
});
