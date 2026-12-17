import { IFlatCustomField } from 'api/custom_fields/types';

import { makeCustomField } from 'utils/testUtils/customFields';

import { deleteField, insertField, moveField, replaceField } from './state';

const page = (id: string, attributes: Partial<IFlatCustomField> = {}) =>
  makeCustomField({ id, input_type: 'page', ...attributes });

const question = (id: string, attributes: Partial<IFlatCustomField> = {}) =>
  makeCustomField({ id, input_type: 'text', ...attributes });

const ids = (fields: IFlatCustomField[]) => fields.map((field) => field.id);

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

  it("removes a deleted question's rules from its page", () => {
    const otherJump = {
      when: { all: [{ field: 'q2', op: 'present' as const }] },
      goto: 'end',
    };
    const fields = [
      page('p1', {
        logic: {
          jumps: [
            { when: { all: [{ field: 'q1', op: 'absent' }] }, goto: 'p2' },
            otherJump,
          ],
        },
      }),
      question('q1', { input_type: 'select' }),
      page('p2'),
      question('q2', { input_type: 'select' }),
      page('end', { key: 'form_end' }),
    ];

    const result = deleteField(fields, 'q1');

    expect(result[0].logic).toEqual({ jumps: [otherJump] });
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

  describe('with jumps on the deleted page', () => {
    const jump = (field: string, goto: string) => ({
      when: { all: [{ field, op: 'absent' as const }] },
      goto,
    });
    const makeFieldsWithJumps = () => [
      page('p1', { logic: { jumps: [jump('q1', 'p3')] } }),
      question('q1'),
      page('p2', { logic: { jumps: [jump('q2', 'end')], next: 'p3' } }),
      question('q2'),
      page('p3'),
      page('end', { key: 'form_end' }),
    ];

    it('gives them to the page before, after its own, which gets its questions', () => {
      const result = deleteField(makeFieldsWithJumps(), 'p2');

      expect(ids(result)).toEqual(['p1', 'q1', 'q2', 'p3', 'end']);
      expect(result[0].logic).toEqual({
        jumps: [jump('q1', 'p3'), jump('q2', 'end')],
      });
    });

    it('gives those of the first page to the next page', () => {
      const result = deleteField(makeFieldsWithJumps(), 'p1');

      expect(ids(result)).toEqual(['p2', 'q1', 'q2', 'p3', 'end']);
      expect(result[0].logic).toEqual({
        jumps: [jump('q2', 'end'), jump('q1', 'p3')],
        next: 'p3',
      });
    });
  });
});
