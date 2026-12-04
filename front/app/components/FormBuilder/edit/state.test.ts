import { IFlatCustomField } from 'api/custom_fields/types';

import { makeCustomField } from 'utils/testUtils/customFields';

import {
  deleteField,
  hasLogicTargeting,
  insertField,
  moveField,
  newId,
  removeLogicTargeting,
  replaceField,
} from './state';

const page = (id: string, attributes: Partial<IFlatCustomField> = {}) =>
  makeCustomField({ id, input_type: 'page', ...attributes });

const question = (id: string, attributes: Partial<IFlatCustomField> = {}) =>
  makeCustomField({ id, input_type: 'text', ...attributes });

const ids = (fields: IFlatCustomField[]) => fields.map((field) => field.id);

describe('newId', () => {
  // The server creates a new field, option or statement with this id, so it
  // must be a uuid.
  it('hands out a different uuid every time', () => {
    const id = newId();

    expect(id).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/
    );
    expect(newId()).not.toBe(id);
  });
});

describe('list operations', () => {
  const fields = [page('p1'), question('q1'), question('q2'), page('p2')];

  it('replaceField changes only the field with that id', () => {
    const result = replaceField(fields, fields[1].id, (field) => ({
      ...field,
      required: true,
    }));

    expect(result[1].required).toBe(true);
    // Other fields keep their identity, so memoized rows don't re-render.
    expect(result[0]).toBe(fields[0]);
    expect(result[2]).toBe(fields[2]);
    expect(fields[1].required).toBe(false);
  });

  it('insertField puts the field at the index without changing the input', () => {
    const newField = question('new');

    const result = insertField(fields, 2, newField);

    expect(ids(result)).toEqual(['p1', 'q1', 'new', 'q2', 'p2']);
    expect(ids(fields)).toEqual(['p1', 'q1', 'q2', 'p2']);
  });

  it('moveField moves the field without changing the input', () => {
    const result = moveField(fields, 1, 2);

    expect(ids(result)).toEqual(['p1', 'q2', 'q1', 'p2']);
    expect(ids(fields)).toEqual(['p1', 'q1', 'q2', 'p2']);
  });
});

describe('logic targeting a page', () => {
  const makeFields = () => [
    page('p1', { logic: { next_page_id: 'p3' } }),
    makeCustomField({
      id: 'q1',
      input_type: 'select',
      logic: {
        rules: [
          { if: 'a', goto_page_id: 'p2' },
          { if: 'b', goto_page_id: 'p3' },
        ],
      },
    }),
    page('p2'),
    page('p3'),
    page('end', { key: 'form_end' }),
  ];

  it('finds rules and page logic that go to a page', () => {
    const fields = makeFields();

    expect(hasLogicTargeting(fields, fields[2])).toBe(true);
    expect(hasLogicTargeting(fields, fields[3])).toBe(true);
    expect(hasLogicTargeting(fields, fields[4])).toBe(false);
  });

  it('removes only the logic that goes to the page', () => {
    const fields = makeFields();

    const result = removeLogicTargeting(fields, fields[3]);

    expect(result[0].logic).toEqual({});
    expect(result[1].logic.rules).toEqual([{ if: 'a', goto_page_id: 'p2' }]);
    expect(hasLogicTargeting(result, result[3])).toBe(false);
    expect(result[2]).toBe(fields[2]);
  });

  it('leaves fields without logic to the page untouched', () => {
    const fields = makeFields();

    const result = removeLogicTargeting(fields, fields[4]);

    result.forEach((field, index) => expect(field).toBe(fields[index]));
  });
});

describe('deleteField', () => {
  const makeFields = () => [
    page('p1'),
    question('q1'),
    question('built-in', { code: 'title_multiloc' }),
    page('p2'),
    question('q2'),
    page('end', { key: 'form_end' }),
  ];

  it('removes a custom question', () => {
    const fields = makeFields();

    expect(ids(deleteField(fields, fields[1].id))).toEqual([
      'p1',
      'built-in',
      'p2',
      'q2',
      'end',
    ]);
  });

  it('disables a built-in question instead of removing it', () => {
    const fields = makeFields();

    const result = deleteField(fields, fields[2].id);

    expect(result).toHaveLength(fields.length);
    expect(result[2].enabled).toBe(false);
  });

  it('moves the next page to the front when the first page is deleted', () => {
    const fields = makeFields();

    expect(ids(deleteField(fields, fields[0].id))).toEqual([
      'p2',
      'q1',
      'built-in',
      'q2',
      'end',
    ]);
  });

  it('removes a page that is not the first', () => {
    const fields = makeFields();

    expect(ids(deleteField(fields, fields[3].id))).toEqual([
      'p1',
      'q1',
      'built-in',
      'q2',
      'end',
    ]);
  });

  it('returns the same list for an unknown id', () => {
    const fields = makeFields();

    expect(deleteField(fields, 'unknown')).toBe(fields);
  });
});
