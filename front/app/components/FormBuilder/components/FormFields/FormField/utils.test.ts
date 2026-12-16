import { makeCustomField } from 'utils/testUtils/customFields';

import { buildFieldCopy } from './utils';

describe('buildFieldCopy', () => {
  const select = makeCustomField({
    id: 'q',
    key: 'q_key',
    input_type: 'select',
    required: true,
    title_multiloc: { en: 'Colour', 'fr-FR': '' },
    options: [
      { id: 'option-a', key: 'a', title_multiloc: { en: 'Red' } },
      { id: 'option-b', key: 'b', title_multiloc: { en: 'Blue' } },
    ],
    logic: { display: { all: [{ field: 'other', op: 'present' }] } },
  });

  it('gives the copy a new id and no key or logic', () => {
    const copy = buildFieldCopy(select, 'copy');

    expect(copy.id).not.toBe('q');
    expect(copy).not.toHaveProperty('key');
    expect(copy.logic).toEqual({});
    expect(copy.required).toBe(true);
  });

  it('marks non-empty titles as a copy', () => {
    expect(buildFieldCopy(select, 'copy').title_multiloc).toEqual({
      en: 'Colour (copy)',
      'fr-FR': '',
    });
  });

  it('copies the options as new options', () => {
    const options = buildFieldCopy(select, 'copy').options ?? [];

    expect(options.map((option) => option.title_multiloc)).toEqual([
      { en: 'Red' },
      { en: 'Blue' },
    ]);
    const ids = options.map((option) => option.id);
    ids.forEach((id) => expect(id).toEqual(expect.any(String)));
    expect(new Set([...ids, 'option-a', 'option-b']).size).toBe(4);
  });

  it('copies matrix statements as new statements', () => {
    const matrix = makeCustomField({
      id: 'm',
      input_type: 'matrix_linear_scale',
      matrix_statements: [
        { id: 'statement-1', key: 's1', title_multiloc: { en: 'Parks' } },
      ],
    });

    const [statement] = buildFieldCopy(matrix, 'copy').matrix_statements ?? [];

    expect(statement.id).toEqual(expect.any(String));
    expect(statement.id).not.toBe('statement-1');
    expect(statement.title_multiloc).toEqual({ en: 'Parks' });
  });

  it('leaves out options and statements the field has none of', () => {
    const text = makeCustomField({ id: 't', input_type: 'text' });

    const copy = buildFieldCopy(text, 'copy');

    expect(copy).not.toHaveProperty('options');
    expect(copy).not.toHaveProperty('matrix_statements');
  });

  it('turns a point question into a multipoint question limited to one location', () => {
    const point = makeCustomField({ id: 'p', input_type: 'point' });

    expect(buildFieldCopy(point, 'copy')).toMatchObject({
      input_type: 'multipoint',
      select_count_enabled: true,
      maximum_select_count: 1,
      minimum_select_count: undefined,
    });
  });

  it('keeps a multipoint question as it is', () => {
    const multipoint = makeCustomField({
      id: 'mp',
      input_type: 'multipoint',
      select_count_enabled: true,
      maximum_select_count: 3,
    });

    expect(buildFieldCopy(multipoint, 'copy')).toMatchObject({
      input_type: 'multipoint',
      maximum_select_count: 3,
    });
  });
});
