import { IFlatCustomField } from 'api/custom_fields/types';

import { makeCustomField } from 'utils/testUtils/customFields';

import {
  BuilderField,
  adoptSavedFields,
  deleteField,
  hasLogicTargeting,
  insertField,
  isBuilderField,
  moveField,
  newUid,
  removeLogicTargeting,
  replaceField,
  toBuilderFields,
} from './state';

const page = (id: string, attributes: Partial<IFlatCustomField> = {}) =>
  makeCustomField({ id, input_type: 'page', ...attributes });

const question = (id: string, attributes: Partial<IFlatCustomField> = {}) =>
  makeCustomField({ id, input_type: 'text', ...attributes });

const uids = (fields: BuilderField[]) => fields.map((field) => field.uid);
const ids = (fields: BuilderField[]) => fields.map((field) => field.id);

describe('isBuilderField', () => {
  it('accepts a field with a uid', () => {
    expect(isBuilderField({ ...question('q'), uid: 'builder-field-1' })).toBe(
      true
    );
  });

  it.each([
    ['null', null],
    ['a string', 'q'],
    ['a field without a uid', question('q')],
    ['a field with a numeric uid', { ...question('q'), uid: 1 }],
    ['a uid without a field', { uid: 'builder-field-1' }],
  ])('rejects %s', (_, value) => {
    expect(isBuilderField(value)).toBe(false);
  });
});

describe('toBuilderFields', () => {
  it('gives each field its own uid and keeps its attributes', () => {
    const fields = toBuilderFields([page('p1'), question('q1')]);

    expect(new Set(uids(fields)).size).toBe(2);
    expect(fields[1]).toMatchObject({ id: 'q1', input_type: 'text' });
  });

  it('never hands out the same uid twice', () => {
    const first = toBuilderFields([question('q1')]);
    const second = toBuilderFields([question('q1')]);

    expect(first[0].uid).not.toBe(second[0].uid);
    expect(newUid()).not.toBe(newUid());
  });
});

describe('adoptSavedFields', () => {
  const sent = toBuilderFields([
    page('p1'),
    question('local-1', { temp_id: 'TEMP-1' }),
    page('end', { key: 'form_end' }),
  ]);

  it('keeps the uids when the saved fields line up with the sent ones', () => {
    const saved = [
      page('p1'),
      question('server-1'),
      page('end', { key: 'form_end' }),
    ];

    const adopted = adoptSavedFields(sent, saved);

    expect(uids(adopted)).toEqual(uids(sent));
    // The server's version wins, e.g. the new field's real id.
    expect(adopted[1].id).toBe('server-1');
  });

  it('gives new uids when the number of fields differs', () => {
    const adopted = adoptSavedFields(sent, [page('p1'), question('server-1')]);

    expect(ids(adopted)).toEqual(['p1', 'server-1']);
    adopted.forEach((field) => expect(uids(sent)).not.toContain(field.uid));
  });

  it('gives new uids when a field has another type at the same position', () => {
    const saved = [page('p1'), page('p2'), page('end', { key: 'form_end' })];

    const adopted = adoptSavedFields(sent, saved);

    adopted.forEach((field) => expect(uids(sent)).not.toContain(field.uid));
  });
});

describe('list operations', () => {
  const fields = toBuilderFields([
    page('p1'),
    question('q1'),
    question('q2'),
    page('p2'),
  ]);

  it('replaceField changes only the field with that uid', () => {
    const result = replaceField(fields, fields[1].uid, (field) => ({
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
    const [newField] = toBuilderFields([question('new')]);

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
  const makeFields = () =>
    toBuilderFields([
      page('p1', { logic: { next_page_id: 'TEMP-p3' } }),
      makeCustomField({
        id: 'q1',
        input_type: 'select',
        logic: {
          rules: [
            { if: 'a', goto_page_id: 'p2' },
            { if: 'b', goto_page_id: 'TEMP-p3' },
          ],
        },
      }),
      page('p2'),
      // Not saved yet: logic refers to it by its temp_id.
      page('local-p3', { temp_id: 'TEMP-p3' }),
      page('end', { key: 'form_end' }),
    ]);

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
  const makeFields = () =>
    toBuilderFields([
      page('p1'),
      question('q1'),
      question('built-in', { code: 'title_multiloc' }),
      page('p2'),
      question('q2'),
      page('end', { key: 'form_end' }),
    ]);

  it('removes a custom question', () => {
    const fields = makeFields();

    expect(ids(deleteField(fields, fields[1].uid))).toEqual([
      'p1',
      'built-in',
      'p2',
      'q2',
      'end',
    ]);
  });

  it('disables a built-in question instead of removing it', () => {
    const fields = makeFields();

    const result = deleteField(fields, fields[2].uid);

    expect(result).toHaveLength(fields.length);
    expect(result[2].enabled).toBe(false);
  });

  it('moves the next page to the front when the first page is deleted', () => {
    const fields = makeFields();

    expect(ids(deleteField(fields, fields[0].uid))).toEqual([
      'p2',
      'q1',
      'built-in',
      'q2',
      'end',
    ]);
  });

  it('removes a page that is not the first', () => {
    const fields = makeFields();

    expect(ids(deleteField(fields, fields[3].uid))).toEqual([
      'p1',
      'q1',
      'built-in',
      'q2',
      'end',
    ]);
  });

  it('returns the same list for an unknown uid', () => {
    const fields = makeFields();

    expect(deleteField(fields, 'unknown')).toBe(fields);
  });
});
