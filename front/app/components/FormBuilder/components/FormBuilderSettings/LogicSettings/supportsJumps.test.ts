import {
  ICustomFieldInputType,
  IFlatCustomField,
} from 'api/custom_fields/types';

import { makeCustomField } from 'utils/testUtils/customFields';

import { supportsJumps } from './supportsJumps';

const multiselectRules = {
  rules: [{ if: 'option-a', goto_page_id: 'page-2' }],
};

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

describe('supportsJumps', () => {
  it.each(['select', 'linear_scale', 'rating', 'page'] as const)(
    'is true for a %s field',
    (inputType) => {
      expect(supportsJumps(field(inputType))).toBe(true);
    }
  );

  it.each([
    'multiselect',
    'ranking',
    'text',
    'sentiment_linear_scale',
  ] as const)('is false for a %s field', (inputType) => {
    expect(supportsJumps(field(inputType))).toBe(false);
  });

  it('is false for the end page', () => {
    expect(supportsJumps(field('page', { key: 'form_end' }))).toBe(false);
  });

  it.each(['multiselect', 'multiselect_image'] as const)(
    'is true for a %s field created before 2026-01-18 that has rules',
    (inputType) => {
      expect(
        supportsJumps(
          field(inputType, {
            created_at: '2026-01-17T23:59:59.000Z',
            logic: multiselectRules,
          })
        )
      ).toBe(true);
    }
  );

  it('is false for a multiselect field created on 2026-01-18 that has rules', () => {
    expect(
      supportsJumps(
        field('multiselect', {
          created_at: '2026-01-18T00:00:00.000Z',
          logic: multiselectRules,
        })
      )
    ).toBe(false);
  });

  it('is false for an old multiselect field without rules', () => {
    expect(
      supportsJumps(
        field('multiselect', {
          created_at: '2025-01-01T00:00:00.000Z',
          logic: { rules: [] },
        })
      )
    ).toBe(false);
  });
});
