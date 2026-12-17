import { IFlatCustomField } from 'api/custom_fields/types';

import { Condition, Rule } from 'utils/formLogic/types';
import { makeCustomField } from 'utils/testUtils/customFields';

import {
  builderOperators,
  displaySources,
  displayConditionError,
  followNewDisplaySource,
  pruneDisplayConditions,
  sourceValues,
} from './displayConditions';

const page = (id: string) =>
  makeCustomField({ id, input_type: 'page', logic: {} });

const select = makeCustomField({
  id: 'colour',
  input_type: 'select',
  logic: {},
  options: [
    { id: 'red', title_multiloc: { en: 'Red' } },
    { id: 'blue', title_multiloc: { en: 'Blue' } },
  ],
});
const scale = makeCustomField({
  id: 'score',
  input_type: 'linear_scale',
  maximum: 3,
  logic: {},
});
const text = makeCustomField({ id: 'why', input_type: 'text', logic: {} });
const checkbox = makeCustomField({
  id: 'agree',
  input_type: 'checkbox',
  logic: {},
});

// A single condition becomes a rule of one condition.
const withDisplay = (
  field: IFlatCustomField,
  display: Condition | Rule
): IFlatCustomField => ({
  ...field,
  logic: {
    ...field.logic,
    display: 'field' in display ? { all: [display] } : display,
  },
});

describe('builderOperators', () => {
  it('follows the operators the backend allows for the type', () => {
    expect(builderOperators(select)).toEqual([
      'one_of',
      'none_of',
      'present',
      'absent',
    ]);
    expect(builderOperators(scale)).toEqual([
      'one_of',
      'none_of',
      'present',
      'absent',
    ]);
    expect(
      builderOperators(makeCustomField({ id: 'm', input_type: 'multiselect' }))
    ).toEqual([
      'contains_any',
      'contains_all',
      'none_of',
      'contains_other_than',
      'present',
      'absent',
    ]);
    expect(builderOperators(text)).toEqual(['present', 'absent']);
    expect(builderOperators(checkbox)).toEqual([]);
  });
});

describe('sourceValues', () => {
  it('lists options by id, and scale values', () => {
    expect(sourceValues(select).map(({ value }) => value)).toEqual([
      'red',
      'blue',
    ]);
    expect(sourceValues(scale).map(({ value }) => value)).toEqual([1, 2, 3]);
  });
});

describe('displaySources', () => {
  it('gives the enabled questions before the field that support a condition', () => {
    const disabled = { ...text, id: 'off', enabled: false };
    const later = { ...text, id: 'later' };
    const fields = [page('p1'), select, checkbox, disabled, page('p2'), scale];

    expect(displaySources(page('p2'), fields).map(({ id }) => id)).toEqual([
      'colour',
    ]);
    expect(
      displaySources(scale, [...fields, later]).map(({ id }) => id)
    ).toEqual(['colour']);
    expect(displaySources(page('p1'), fields)).toEqual([]);
  });
});

describe('displayConditionError', () => {
  it('accepts a condition on an earlier question with an operator it supports', () => {
    const field = withDisplay(text, {
      field: 'colour',
      op: 'one_of',
      value: ['red'],
    });

    expect(
      displayConditionError(field, [page('p1'), select, field])
    ).toBeUndefined();
  });

  it('rejects a condition on a later question, or with an operator its type lacks', () => {
    const later = withDisplay(text, { field: 'colour', op: 'present' });
    const wrongOperator = withDisplay(text, {
      field: 'colour',
      op: 'contains_any',
      value: ['red'],
    });

    expect(displayConditionError(later, [page('p1'), later, select])).toBe(
      'source'
    );
    expect(
      displayConditionError(wrongOperator, [page('p1'), select, wrongOperator])
    ).toBe('source');
  });

  it('rejects a list without answers', () => {
    const field = withDisplay(text, {
      field: 'colour',
      op: 'one_of',
      value: [],
    });

    expect(displayConditionError(field, [page('p1'), select, field])).toBe(
      'answers'
    );
  });
});

describe('pruneDisplayConditions', () => {
  it('returns the same fields when nothing is left out', () => {
    const fields = [
      page('p1'),
      select,
      withDisplay(text, { field: 'colour', op: 'one_of', value: ['red'] }),
    ];

    expect(pruneDisplayConditions(fields)).toBe(fields);
  });

  it('drops a condition on a deleted question, keeping the rest of the logic', () => {
    const page2 = {
      ...page('p2'),
      logic: {
        next: 'p3',
        display: { all: [{ field: 'gone', op: 'present' }] },
      },
    } satisfies IFlatCustomField;

    expect(pruneDisplayConditions([page('p1'), page2])[1].logic).toEqual({
      next: 'p3',
    });
  });

  it('takes a deleted option out of the list', () => {
    const field = withDisplay(text, {
      field: 'colour',
      op: 'one_of',
      value: ['red', 'deleted'],
    });

    expect(
      pruneDisplayConditions([page('p1'), select, field])[2].logic.display
    ).toEqual({ all: [{ field: 'colour', op: 'one_of', value: ['red'] }] });
  });

  it('drops a condition left without options, unless it excludes them', () => {
    const including = withDisplay(text, {
      field: 'colour',
      op: 'one_of',
      value: ['deleted'],
    });
    const excluding = withDisplay(
      { ...text, id: 'other' },
      { field: 'colour', op: 'none_of', value: ['deleted'] }
    );

    const pruned = pruneDisplayConditions([
      page('p1'),
      select,
      including,
      excluding,
    ]);

    expect(pruned[2].logic).toEqual({});
    expect(pruned[3].logic.display).toEqual({
      all: [{ field: 'colour', op: 'present' }],
    });
  });

  it('drops scale values above a lowered maximum', () => {
    const field = withDisplay(text, {
      field: 'score',
      op: 'one_of',
      value: [1, 5],
    });

    expect(
      pruneDisplayConditions([page('p1'), scale, field])[2].logic.display
    ).toEqual({ all: [{ field: 'score', op: 'one_of', value: [1] }] });
  });
});

describe('followNewDisplaySource', () => {
  // A type switch replaces the question with one with a new id, and the
  // builder then prunes conditions on questions that are gone.
  const switchType = (
    fields: IFlatCustomField[],
    oldId: string,
    switched: IFlatCustomField
  ) =>
    pruneDisplayConditions(
      followNewDisplaySource(
        fields.map((field) => (field.id === oldId ? switched : field)),
        oldId,
        switched.id
      )
    );

  it('keeps "is answered" when a short answer becomes a long answer', () => {
    const shown = withDisplay(
      makeCustomField({ id: 'shown', input_type: 'text', logic: {} }),
      { field: 'why', op: 'present' }
    );
    const longAnswer = makeCustomField({
      id: 'why-long',
      input_type: 'multiline_text',
      logic: {},
    });

    const fields = switchType([page('p1'), text, shown], 'why', longAnswer);

    expect(fields[2].logic.display).toEqual({
      all: [{ field: 'why-long', op: 'present' }],
    });
  });

  it('keeps conditions on answers when a single choice question becomes multiple choice', () => {
    const shown = withDisplay(
      makeCustomField({ id: 'shown', input_type: 'text', logic: {} }),
      {
        any: [
          { field: 'colour', op: 'one_of', value: ['red'] },
          { field: 'colour', op: 'none_of', value: ['red', 'blue'] },
          { field: 'colour', op: 'absent' },
        ],
      }
    );
    const multiselect = makeCustomField({
      ...select,
      id: 'colour-multi',
      input_type: 'multiselect',
    });

    const fields = switchType(
      [page('p1'), select, shown],
      'colour',
      multiselect
    );

    expect(fields[2].logic.display).toEqual({
      any: [
        { field: 'colour-multi', op: 'contains_any', value: ['red'] },
        {
          field: 'colour-multi',
          op: 'contains_other_than',
          value: ['red', 'blue'],
        },
        { field: 'colour-multi', op: 'absent' },
      ],
    });
  });
});
