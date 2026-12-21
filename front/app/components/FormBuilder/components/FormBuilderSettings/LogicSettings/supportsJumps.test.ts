import {
  ICustomFieldInputType,
  IFlatCustomField,
} from 'api/custom_fields/types';

import { makeCustomField } from 'utils/testUtils/customFields';

import { supportsJumps } from './supportsJumps';

const field = (
  inputType: ICustomFieldInputType,
  attributes: Partial<IFlatCustomField> = {}
) =>
  makeCustomField({
    id: 'field-1',
    input_type: inputType,
    created_at: '2025-06-01T00:00:00.000Z',
    ...attributes,
  });

// The form around a field, with a jump from its page on its first answer when
// `withRule`.
const formOf = (question: IFlatCustomField, withRule = false) => [
  makeCustomField({
    id: 'page-1',
    input_type: 'page',
    logic: withRule
      ? {
          jumps: [
            {
              when: {
                all: [
                  {
                    field: question.id,
                    op: 'contains_any',
                    value: ['option-a'],
                  },
                ],
              },
              goto: 'page-2',
            },
          ],
        }
      : {},
  }),
  question,
  makeCustomField({ id: 'page-2', input_type: 'page', logic: {} }),
];

const supports = (
  question: IFlatCustomField,
  withRule = false,
  advancedLogic = false
) => supportsJumps(question, formOf(question, withRule), { advancedLogic });

describe('supportsJumps', () => {
  it.each(['select', 'linear_scale', 'rating', 'page'] as const)(
    'is true for a %s field',
    (inputType) => {
      expect(supports(field(inputType))).toBe(true);
    }
  );

  it.each([
    'multiselect',
    'ranking',
    'text',
    'sentiment_linear_scale',
    'number',
    'matrix_linear_scale',
  ] as const)('is false for a %s field', (inputType) => {
    expect(supports(field(inputType))).toBe(false);
  });

  it.each([
    'sentiment_linear_scale',
    'number',
    'matrix_linear_scale',
    'multiselect',
    'multiselect_image',
  ] as const)(
    'is true for a %s field with advanced survey logic',
    (inputType) => {
      expect(supports(field(inputType), false, true)).toBe(true);
    }
  );

  it('is false for the end page', () => {
    expect(supports(field('page', { key: 'form_end' }))).toBe(false);
  });

  it.each(['multiselect', 'multiselect_image'] as const)(
    'is true for a %s field created before 2026-01-18 that has rules',
    (inputType) => {
      expect(
        supports(
          field(inputType, { created_at: '2026-01-17T23:59:59.000Z' }),
          true
        )
      ).toBe(true);
    }
  );

  it('compares the creation time, whatever its time zone', () => {
    expect(
      supports(
        field('multiselect', { created_at: '2026-01-18T00:30:00.000+01:00' }),
        true
      )
    ).toBe(true);
    expect(
      supports(
        field('multiselect', { created_at: '2026-01-17T23:30:00.000-05:00' }),
        true
      )
    ).toBe(false);
  });

  it('is false for a multiselect field created on 2026-01-18 that has rules', () => {
    expect(
      supports(
        field('multiselect', { created_at: '2026-01-18T00:00:00.000Z' }),
        true
      )
    ).toBe(false);
  });

  it('is true for an old multiselect field whose rule has several conditions', () => {
    const question = field('multiselect', {
      created_at: '2025-01-01T00:00:00.000Z',
    });
    const [page, , nextPage] = formOf(question);
    const fields: IFlatCustomField[] = [
      {
        ...page,
        logic: {
          jumps: [
            {
              when: {
                all: [
                  { field: question.id, op: 'contains_any', value: ['a'] },
                  { field: question.id, op: 'contains_all', value: ['b'] },
                ],
              },
              goto: 'page-2',
            },
          ],
        },
      },
      question,
      nextPage,
    ];

    expect(supportsJumps(question, fields, { advancedLogic: false })).toBe(
      true
    );
  });

  it('is false for an old multiselect field without rules', () => {
    expect(
      supports(field('multiselect', { created_at: '2025-01-01T00:00:00.000Z' }))
    ).toBe(false);
  });
});
