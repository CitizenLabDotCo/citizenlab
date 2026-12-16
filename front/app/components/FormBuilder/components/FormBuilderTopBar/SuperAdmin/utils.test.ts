import { IFlatCustomField } from 'api/custom_fields/types';

import { makeCustomField } from 'utils/testUtils/customFields';

import { replaceIdsWithNewUuids, replaceUuidsInText } from './utils';

const optionJump = {
  when: {
    all: [{ field: 'select-q', op: 'one_of' as const, value: ['option-a'] }],
  },
  goto: 'page-2',
};
const pageOne = makeCustomField({
  id: 'page-1',
  input_type: 'page',
  logic: {
    jumps: [
      optionJump,
      {
        when: {
          all: [{ field: 'select-q', op: 'none_of', value: ['option-a'] }],
        },
        goto: 'page-3',
      },
      { when: { all: [{ field: 'select-q', op: 'absent' }] }, goto: 'end' },
    ],
    next: 'page-3',
  },
});
const select = makeCustomField({
  id: 'select-q',
  input_type: 'select',
  options: [
    { id: 'option-a', key: 'a', title_multiloc: {} },
    { id: 'option-b', key: 'b', title_multiloc: {} },
  ],
});
const pageTwo = makeCustomField({
  id: 'page-2',
  input_type: 'page',
  logic: {
    jumps: [
      {
        when: { all: [{ field: 'scale-q', op: 'one_of', value: [3] }] },
        goto: 'page-end',
      },
    ],
  },
});
const scale = makeCustomField({
  id: 'scale-q',
  input_type: 'linear_scale',
  maximum: 5,
});
const pageThree = makeCustomField({ id: 'page-3', input_type: 'page' });
const endPage = makeCustomField({
  id: 'page-end',
  key: 'form_end',
  input_type: 'page',
});

const fields = [pageOne, select, pageTwo, scale, pageThree, endPage];

const idAt = (result: IFlatCustomField[], index: number) => result[index].id;

describe('replaceIdsWithNewUuids', () => {
  it('gives every field and option a new id', () => {
    const result = replaceIdsWithNewUuids(fields);
    const oldIds = new Set(fields.map((f) => f.id));

    result.forEach((f) => expect(oldIds.has(f.id)).toBe(false));
    expect(result[1].options?.map((option) => option.id)).not.toContain(
      'option-a'
    );
    expect(new Set(result.map((f) => f.id)).size).toBe(fields.length);
  });

  it('points jumps and next pages to the new question, option and page ids', () => {
    const result = replaceIdsWithNewUuids(fields);
    const newSelect = idAt(result, 1);
    const newOptionA = result[1].options?.[0].id;

    expect(result[0].logic).toEqual({
      jumps: [
        {
          when: {
            all: [{ field: newSelect, op: 'one_of', value: [newOptionA] }],
          },
          goto: idAt(result, 2),
        },
        {
          when: {
            all: [{ field: newSelect, op: 'none_of', value: [newOptionA] }],
          },
          goto: idAt(result, 4),
        },
        { when: { all: [{ field: newSelect, op: 'absent' }] }, goto: 'end' },
      ],
      next: idAt(result, 4),
    });
  });

  it('keeps integer scale values', () => {
    const result = replaceIdsWithNewUuids(fields);

    expect(result[2].logic).toEqual({
      jumps: [
        {
          when: { all: [{ field: idAt(result, 3), op: 'one_of', value: [3] }] },
          goto: idAt(result, 5),
        },
      ],
    });
  });

  it('keeps ids in jumps that refer to nothing in the copied fields', () => {
    const orphan = makeCustomField({
      id: 'p',
      input_type: 'page',
      logic: {
        jumps: [
          {
            when: {
              all: [{ field: 'q', op: 'one_of', value: ['unknown-option'] }],
            },
            goto: 'unknown-page',
          },
        ],
      },
    });

    const [result] = replaceIdsWithNewUuids([orphan]);

    expect(result.logic).toEqual(orphan.logic);
  });

  it('does not change the fields it is given', () => {
    replaceIdsWithNewUuids(fields);

    expect(pageOne.logic.jumps?.[0]).toEqual(optionJump);
    expect(pageOne.logic.next).toBe('page-3');
  });
});

describe('replaceUuidsInText', () => {
  it('replaces each uuid consistently, ignoring case', () => {
    const pageId = '6b4cde0a-0715-40dc-904d-74cb7f65d7ba';
    const text = `"goto_page_id": "${pageId}", "next_page_id": "${pageId.toUpperCase()}", "if": 3`;

    const result = replaceUuidsInText(text);
    const uuids = result.match(
      /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/gi
    );

    expect(uuids).toHaveLength(2);
    expect(uuids?.[0]).toBe(uuids?.[1]);
    expect(uuids?.[0]).not.toBe(pageId);
    expect(result).toContain('"if": 3');
  });
});
