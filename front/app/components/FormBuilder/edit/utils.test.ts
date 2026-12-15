import { v4 as uuidv4 } from 'uuid';

import {
  ICustomFieldInputType,
  IFlatCustomField,
} from 'api/custom_fields/types';

import { LIST_LAYOUT_MAX_OPTIONS } from 'components/CustomFieldsForm/constants';

import { Jump } from 'utils/formLogic/types';
import { makeCustomField } from 'utils/testUtils/customFields';

import { questionDNDType } from '../components/FormFields/constants';

import {
  LogicConflictType,
  applyDrop,
  detectConflictsByPage,
  getReorderedFields,
  transformFieldForSubmission,
  NestedGroupingStructure,
} from './utils';

describe('getReorderedFields', () => {
  const nestedGroupData = [
    {
      groupElement: {
        id: '7d3f530e-d365-4a50-b713-3346f9ac9201',
      },
      questions: [
        {
          id: 'ec91435a-6da5-47cc-a2b4-5c0cce56872d',
        },
        {
          id: '492663bc-fc6a-4fd2-a29a-4a3482b47818',
        },
      ],
      id: '7d3f530e-d365-4a50-b713-3346f9ac9201',
    },
    {
      groupElement: {
        id: '68bcb486-836f-4ed0-a6ac-dc929cfb6ac6',
      },
      questions: [
        {
          id: 'ac4ccb64-f5df-40b1-9dae-fcd5eb463b9f',
        },
        {
          id: 'fac04300-1574-44b0-9ba2-2361195beab0',
        },
      ],
      id: '68bcb486-836f-4ed0-a6ac-dc929cfb6ac6',
    },
    {
      groupElement: {
        id: '1a680ef9-7fb5-4ca8-9a79-50f776b6ccbc',
      },
      questions: [
        {
          id: 'c877d916-5b02-4333-bd8f-80007bf38b15',
        },
        {
          id: '32b94f84-2f9e-4036-86d6-f23c3529b282',
        },
        {
          id: '1f194455-60cd-4b7a-a706-29d7ac376c6d',
        },
      ],
      id: '1a680ef9-7fb5-4ca8-9a79-50f776b6ccbc',
    },
  ];

  it('correctly reorders section', () => {
    const result = {
      draggableId: '1a680ef9-7fb5-4ca8-9a79-50f776b6ccbc',
      type: 'droppable-page',
      source: {
        index: 2,
        droppableId: 'droppable',
      },
      reason: 'DROP',
      mode: 'FLUID',
      destination: {
        droppableId: 'droppable',
        index: 1,
      },
      combine: null,
    };

    const output = [
      {
        id: '7d3f530e-d365-4a50-b713-3346f9ac9201',
      },
      {
        id: 'ec91435a-6da5-47cc-a2b4-5c0cce56872d',
      },
      {
        id: '492663bc-fc6a-4fd2-a29a-4a3482b47818',
      },
      {
        id: '1a680ef9-7fb5-4ca8-9a79-50f776b6ccbc',
      },
      {
        id: 'c877d916-5b02-4333-bd8f-80007bf38b15',
      },
      {
        id: '32b94f84-2f9e-4036-86d6-f23c3529b282',
      },
      {
        id: '1f194455-60cd-4b7a-a706-29d7ac376c6d',
      },
      {
        id: '68bcb486-836f-4ed0-a6ac-dc929cfb6ac6',
      },
      {
        id: 'ac4ccb64-f5df-40b1-9dae-fcd5eb463b9f',
      },
      {
        id: 'fac04300-1574-44b0-9ba2-2361195beab0',
      },
    ];

    expect(getReorderedFields(result, nestedGroupData as any)).toEqual(output);
  });

  it('correctly reorders question within same page', () => {
    const result = {
      draggableId: '492663bc-fc6a-4fd2-a29a-4a3482b47818',
      type: 'droppable-question',
      source: {
        index: 1,
        droppableId: '7d3f530e-d365-4a50-b713-3346f9ac9201',
      },
      reason: 'DROP',
      mode: 'FLUID',
      destination: {
        droppableId: '7d3f530e-d365-4a50-b713-3346f9ac9201',
        index: 0,
      },
      combine: null,
    };

    const output = [
      {
        id: '7d3f530e-d365-4a50-b713-3346f9ac9201',
      },
      {
        id: '492663bc-fc6a-4fd2-a29a-4a3482b47818',
      },
      {
        id: 'ec91435a-6da5-47cc-a2b4-5c0cce56872d',
      },
      {
        id: '68bcb486-836f-4ed0-a6ac-dc929cfb6ac6',
      },
      {
        id: 'ac4ccb64-f5df-40b1-9dae-fcd5eb463b9f',
      },
      {
        id: 'fac04300-1574-44b0-9ba2-2361195beab0',
      },
      {
        id: '1a680ef9-7fb5-4ca8-9a79-50f776b6ccbc',
      },
      {
        id: 'c877d916-5b02-4333-bd8f-80007bf38b15',
      },
      {
        id: '32b94f84-2f9e-4036-86d6-f23c3529b282',
      },
      {
        id: '1f194455-60cd-4b7a-a706-29d7ac376c6d',
      },
    ];

    expect(getReorderedFields(result, nestedGroupData as any)).toEqual(output);
  });

  it('correctly reorders question to different page', () => {
    const result = {
      draggableId: '32b94f84-2f9e-4036-86d6-f23c3529b282',
      type: 'droppable-question',
      source: {
        index: 1,
        droppableId: '1a680ef9-7fb5-4ca8-9a79-50f776b6ccbc',
      },
      reason: 'DROP',
      mode: 'FLUID',
      destination: {
        droppableId: '7d3f530e-d365-4a50-b713-3346f9ac9201',
        index: 1,
      },
      combine: null,
    };

    const output = [
      {
        id: '7d3f530e-d365-4a50-b713-3346f9ac9201',
      },
      {
        id: 'ec91435a-6da5-47cc-a2b4-5c0cce56872d',
      },
      {
        id: '32b94f84-2f9e-4036-86d6-f23c3529b282',
      },
      {
        id: '492663bc-fc6a-4fd2-a29a-4a3482b47818',
      },
      {
        id: '68bcb486-836f-4ed0-a6ac-dc929cfb6ac6',
      },
      {
        id: 'ac4ccb64-f5df-40b1-9dae-fcd5eb463b9f',
      },
      {
        id: 'fac04300-1574-44b0-9ba2-2361195beab0',
      },
      {
        id: '1a680ef9-7fb5-4ca8-9a79-50f776b6ccbc',
      },
      {
        id: 'c877d916-5b02-4333-bd8f-80007bf38b15',
      },
      {
        id: '1f194455-60cd-4b7a-a706-29d7ac376c6d',
      },
    ];

    expect(getReorderedFields(result, nestedGroupData as any)).toEqual(output);
  });
});

type TestRule = { if?: string | number; goto_page_id: string };

// The rules of the questions made by makeQuestion, which makeGroup stores as
// jumps on its page.
const rulesOfQuestion = new Map<string, TestRule[]>();

// Utility to create a group (representing one "page")
function makeGroup(
  pageId: string,
  pageLogic: { next_page_id?: string } = {},
  questions: IFlatCustomField[]
): NestedGroupingStructure {
  const jumps: Jump[] = questions.flatMap((question) =>
    (rulesOfQuestion.get(question.id) ?? []).map((rule, index) => ({
      when:
        typeof rule.if === 'number'
          ? { field: question.id, op: 'eq' as const, value: rule.if }
          : {
              field: question.id,
              op: 'one_of' as const,
              value: [rule.if ?? `option-${index}`],
            },
      goto: rule.goto_page_id,
    }))
  );
  return {
    groupElement: {
      id: pageId,
      input_type: 'page',
      logic: {
        ...(jumps.length > 0 ? { jumps } : {}),
        ...(pageLogic.next_page_id ? { next: pageLogic.next_page_id } : {}),
      },
    } as IFlatCustomField,
    questions,
    id: pageId,
  };
}

// Utility to quickly create a question with specific logic rules
function makeQuestion(
  id: string,
  inputType: string,
  rules: TestRule[] = []
): IFlatCustomField {
  rulesOfQuestion.set(id, rules);
  return {
    id,
    input_type: inputType,
    logic: {},
  } as IFlatCustomField;
}

describe('detectConflictsByPage', () => {
  it('should detect MULTIPLE_GOTO_IN_MULTISELECT conflict when a multiselect question has multiple distinct goto_page_ids', () => {
    // multiselect question with 2 different goto IDs
    const question = makeQuestion('q1', 'multiselect', [
      { goto_page_id: 'page2' },
      { goto_page_id: 'page3' },
    ]);

    const groupedData: NestedGroupingStructure[] = [
      makeGroup('page1', {}, [question]),
    ];

    const conflicts = detectConflictsByPage(groupedData);
    expect(conflicts['page1']).toBeDefined();
    expect(conflicts['page1']?.[0].conflictType).toBe(
      LogicConflictType.MULTIPLE_GOTO_IN_MULTISELECT
    );
  });

  it('should NOT detect MULTIPLE_GOTO_IN_MULTISELECT if only one distinct goto_page_id is used', () => {
    // multiselect question but all rules point to the same page
    const question = makeQuestion('q1', 'multiselect_image', [
      { goto_page_id: 'page2' },
      { goto_page_id: 'page2' },
    ]);

    const groupedData: NestedGroupingStructure[] = [
      makeGroup('page1', {}, [question]),
    ];

    const conflicts = detectConflictsByPage(groupedData);
    // Expect no conflicts for page1
    expect(conflicts['page1']).toBeUndefined();
  });

  it('should detect QUESTION_VS_PAGE_LOGIC conflict if a page next_page_id differs from a question goto_page_id', () => {
    const question = makeQuestion('q1', 'select', [{ goto_page_id: 'page2' }]);
    // Page logic says next_page_id = 'page3'
    const groupedData: NestedGroupingStructure[] = [
      makeGroup('page1', { next_page_id: 'page3' }, [question]),
    ];

    const conflicts = detectConflictsByPage(groupedData);
    expect(conflicts['page1']).toBeDefined();
    expect(conflicts['page1']?.[0].conflictType).toBe(
      LogicConflictType.QUESTION_VS_PAGE_LOGIC
    );
  });

  it('should NOT detect QUESTION_VS_PAGE_LOGIC if page has no next_page_id', () => {
    // If pageNextId is undefined, no conflict is possible in this category
    const question = makeQuestion('q1', 'select', [{ goto_page_id: 'page2' }]);
    const groupedData = [makeGroup('page1', {}, [question])];

    const conflicts = detectConflictsByPage(groupedData);
    expect(conflicts['page1']).toBeUndefined();
  });

  it('should detect INTER-QUESTION_CONFLICT if two or more questions in a single page have goto_page_id', () => {
    const question1 = makeQuestion('q1', 'select', [{ goto_page_id: 'page2' }]);
    const question2 = makeQuestion('q2', 'select', [{ goto_page_id: 'page3' }]);

    const groupedData = [makeGroup('page1', {}, [question1, question2])];

    const conflicts = detectConflictsByPage(groupedData);
    expect(conflicts['page1']).toBeDefined();
    expect(conflicts['page1']?.[0].conflictType).toBe(
      LogicConflictType.INTER_QUESTION_CONFLICT
    );
  });

  it('should NOT detect INTER-QUESTION_CONFLICT if only zero or one question has goto_page_id', () => {
    const question1 = makeQuestion('q1', 'select', []); // no goto
    const question2 = makeQuestion('q2', 'select', [{ goto_page_id: 'page2' }]);
    // Only one question with goto => no conflict
    const groupedData = [makeGroup('page1', {}, [question1, question2])];

    const conflicts = detectConflictsByPage(groupedData);
    expect(conflicts['page1']).toBeUndefined();
  });

  it('should aggregate multiple conflict types on the same page if they occur simultaneously', () => {
    // For example, a page-level mismatch plus two questions with goto
    const question1 = makeQuestion('q1', 'select', [{ goto_page_id: 'page2' }]);
    const question2 = makeQuestion('q2', 'select', [{ goto_page_id: 'page3' }]);
    // Page logic says next_page_id = 'page5'
    const groupedData = [
      makeGroup('page1', { next_page_id: 'page5' }, [question1, question2]),
    ];

    const conflicts = detectConflictsByPage(groupedData);
    expect(conflicts['page1']).toHaveLength(2);
    const conflictTypes = conflicts['page1']?.map((c) => c.conflictType);
    expect(conflictTypes).toContain(LogicConflictType.QUESTION_VS_PAGE_LOGIC);
    expect(conflictTypes).toContain(LogicConflictType.INTER_QUESTION_CONFLICT);
  });
});

describe('transformFieldForSubmission', () => {
  const optionsField = (
    inputType: ICustomFieldInputType,
    optionCount: number,
    dropdownLayout: boolean
  ) =>
    ({
      id: 'field1',
      input_type: inputType,
      key: 'field1',
      logic: {},
      dropdown_layout: dropdownLayout,
      options: Array.from({ length: optionCount }, (_, index) => ({
        id: `option-${index}`,
      })),
    } as IFlatCustomField);

  it('sends the logic of a page, and only the display condition of a question', () => {
    const logic = {
      jumps: [{ when: { field: 'q', op: 'absent' as const }, goto: 'end' }],
    };
    const page = makeCustomField({ id: 'p', input_type: 'page', logic });
    const question = makeCustomField({
      id: 'q',
      input_type: 'select',
      logic: {
        display: { field: 'other', op: 'present' },
        required_if: { field: 'other', op: 'absent' },
      },
    });

    expect(transformFieldForSubmission(page, [page, question]).logic).toEqual(
      logic
    );
    expect(
      transformFieldForSubmission(question, [page, question]).logic
    ).toEqual({ display: { field: 'other', op: 'present' } });
  });

  it('keeps the layout the admin picked for a short option list', () => {
    const field = optionsField('select', LIST_LAYOUT_MAX_OPTIONS, false);

    expect(transformFieldForSubmission(field, [field])).toMatchObject({
      dropdown_layout: false,
    });
  });

  // The question renders as a dropdown above the threshold whatever is stored,
  // so what gets saved has to say the same.
  it('saves the dropdown layout once the option list is too long', () => {
    const field = optionsField('select', LIST_LAYOUT_MAX_OPTIONS + 1, false);

    expect(transformFieldForSubmission(field, [field])).toMatchObject({
      dropdown_layout: true,
    });
  });

  it('leaves a long multiselect alone', () => {
    const field = optionsField('multiselect', 50, false);

    expect(transformFieldForSubmission(field, [field])).toMatchObject({
      dropdown_layout: false,
    });
  });

  // Left out of the request, an emptied limit would keep its saved value.
  it('sends an emptied character limit as null', () => {
    const field = makeCustomField({
      id: 'field1',
      input_type: 'text',
      min_characters: undefined,
      max_characters: 10,
    });

    expect(transformFieldForSubmission(field, [field])).toMatchObject({
      min_characters: null,
      max_characters: 10,
    });
  });

  it('sends an emptied maximum select count as null', () => {
    const field = makeCustomField({
      id: 'field1',
      input_type: 'multiselect',
      select_count_enabled: true,
      maximum_select_count: undefined,
    });

    expect(transformFieldForSubmission(field, [field])).toMatchObject({
      maximum_select_count: null,
    });
  });

  // The server creates a field it doesn't know yet with this id.
  it('sends the id of a new field', () => {
    const field = makeCustomField({ id: uuidv4(), input_type: 'page' });

    const result = transformFieldForSubmission(field, [field]);

    expect(result).toMatchObject({ id: field.id });
  });

  it('sends the display condition of a question without jump logic', () => {
    const display = { field: 'q1', op: 'present' as const };
    const field = makeCustomField({
      id: 'why',
      input_type: 'text',
      logic: { display },
    });
    const plain = makeCustomField({ id: 'other', input_type: 'text' });

    expect(transformFieldForSubmission(field, [field]).logic).toEqual({
      display,
    });
    expect(transformFieldForSubmission(plain, [plain]).logic).toEqual({});
  });

  const multipointField = (
    overrides: Partial<IFlatCustomField> = {}
  ): IFlatCustomField =>
    ({
      id: 'field-1',
      input_type: 'multipoint',
      key: 'locations',
      required: false,
      enabled: true,
      title_multiloc: { en: 'Which locations?' },
      logic: {},
      ...overrides,
    } as IFlatCustomField);

  it('submits the pin counts for a multipoint field', () => {
    const result = transformFieldForSubmission(
      multipointField({
        minimum_select_count: 2,
        maximum_select_count: 5,
      }),
      []
    );

    expect(result).toMatchObject({
      select_count_enabled: true,
      minimum_select_count: 2,
      maximum_select_count: 5,
    });
  });

  it('keeps the pin counts enabled when they are left empty, so empty reads as no limit', () => {
    const result = transformFieldForSubmission(multipointField(), []);

    expect(result).toMatchObject({
      select_count_enabled: true,
      minimum_select_count: null,
      maximum_select_count: null,
    });
  });

  it('submits one pin count when only the other is set', () => {
    const result = transformFieldForSubmission(
      multipointField({ maximum_select_count: 3 }),
      []
    );

    expect(result).toMatchObject({
      select_count_enabled: true,
      minimum_select_count: null,
      maximum_select_count: 3,
    });
  });

  // transformFieldForSubmission reads a handful of attributes, so the fixture
  // carries those rather than every attribute a saved field has.
  const topicsField = (
    overrides: Partial<IFlatCustomField> = {}
  ): IFlatCustomField =>
    ({
      id: 'field-2',
      input_type: 'topic_ids',
      key: 'topics',
      required: false,
      enabled: true,
      title_multiloc: { en: 'Which tags?' },
      logic: {},
      ...overrides,
    } as IFlatCustomField);

  it('still clears the tag counts when the topics limit is turned off', () => {
    const result = transformFieldForSubmission(
      topicsField({
        select_count_enabled: false,
        minimum_select_count: 2,
        maximum_select_count: 5,
      }),
      []
    );

    expect(result).toMatchObject({
      select_count_enabled: false,
      minimum_select_count: null,
      maximum_select_count: null,
    });
  });
});

describe('detectConflictsByPage combinations', () => {
  const conflictTypes = (groups: NestedGroupingStructure[], pageId: string) =>
    detectConflictsByPage(groups)[pageId]?.map(
      (conflict) => conflict.conflictType
    );

  it('reports no conflict when every question target equals the page default', () => {
    const question = makeQuestion('q', 'select', [
      { if: 'option-a', goto_page_id: 'page3' },
      { if: 'any_other_answer', goto_page_id: 'page3' },
    ]);

    expect(
      conflictTypes(
        [makeGroup('page1', { next_page_id: 'page3' }, [question])],
        'page1'
      )
    ).toBeUndefined();
  });

  it('reports a question-vs-page conflict once when one of several targets differs from the page default', () => {
    const question = makeQuestion('q', 'select', [
      { if: 'option-a', goto_page_id: 'page3' },
      { if: 'option-b', goto_page_id: 'page4' },
      { if: 'option-c', goto_page_id: 'page5' },
    ]);

    expect(
      conflictTypes(
        [makeGroup('page1', { next_page_id: 'page3' }, [question])],
        'page1'
      )
    ).toEqual([LogicConflictType.QUESTION_VS_PAGE_LOGIC]);
  });

  it.each(['any_other_answer', 'no_answer'])(
    'counts a %s rule like any other rule',
    (condition) => {
      const question = makeQuestion('q', 'select', [
        { if: condition, goto_page_id: 'page4' },
      ]);

      expect(
        conflictTypes(
          [makeGroup('page1', { next_page_id: 'page3' }, [question])],
          'page1'
        )
      ).toEqual([LogicConflictType.QUESTION_VS_PAGE_LOGIC]);
    }
  );

  it('reports an inter-question conflict for rating and linear scale questions on one page', () => {
    const rating = makeQuestion('q1', 'rating', [
      { if: 1, goto_page_id: 'page3' },
    ]);
    const scale = makeQuestion('q2', 'linear_scale', [
      { if: 5, goto_page_id: 'page4' },
    ]);

    expect(
      conflictTypes([makeGroup('page1', {}, [rating, scale])], 'page1')
    ).toEqual([LogicConflictType.INTER_QUESTION_CONFLICT]);
  });

  it('reports no inter-question conflict when both questions jump to the same page', () => {
    const first = makeQuestion('q1', 'select', [
      { if: 'option-a', goto_page_id: 'page3' },
    ]);
    const second = makeQuestion('q2', 'select', [
      { if: 'option-b', goto_page_id: 'page3' },
    ]);

    expect(
      conflictTypes([makeGroup('page1', {}, [first, second])], 'page1')
    ).toBeUndefined();
  });

  it('does not report a select question whose options jump to different pages', () => {
    const question = makeQuestion('q', 'select', [
      { if: 'option-a', goto_page_id: 'page3' },
      { if: 'option-b', goto_page_id: 'page4' },
    ]);

    expect(
      conflictTypes([makeGroup('page1', {}, [question])], 'page1')
    ).toBeUndefined();
  });

  it('reports a multiselect with different targets on a page with a default as two conflicts', () => {
    const question = makeQuestion('q', 'multiselect', [
      { if: 'option-a', goto_page_id: 'page3' },
      { if: 'option-b', goto_page_id: 'page4' },
    ]);

    expect(
      conflictTypes(
        [makeGroup('page1', { next_page_id: 'page3' }, [question])],
        'page1'
      )
    ).toEqual([
      LogicConflictType.MULTIPLE_GOTO_IN_MULTISELECT,
      LogicConflictType.QUESTION_VS_PAGE_LOGIC,
    ]);
  });

  it('does not count a question with an empty rules list', () => {
    const empty = makeQuestion('q1', 'select', []);
    const withRule = makeQuestion('q2', 'select', [
      { if: 'option-a', goto_page_id: 'page3' },
    ]);

    expect(
      conflictTypes(
        [makeGroup('page1', { next_page_id: 'page3' }, [empty, withRule])],
        'page1'
      )
    ).toBeUndefined();
  });

  it('reports conflicts under the page they occur on only', () => {
    const first = makeQuestion('q1', 'select', [
      { if: 'option-a', goto_page_id: 'page4' },
    ]);
    const second = makeQuestion('q2', 'select', [
      { if: 'option-a', goto_page_id: 'page3' },
    ]);
    const groups = [
      makeGroup('page1', { next_page_id: 'page3' }, []),
      makeGroup('page2', {}, [first, second]),
      makeGroup('page3', {}, []),
      makeGroup('page4', {}, []),
    ];

    expect(detectConflictsByPage(groups)).toEqual({
      page2: [
        {
          conflictType: LogicConflictType.INTER_QUESTION_CONFLICT,
          pageId: 'page2',
        },
      ],
    });
  });
});

describe('applyDrop', () => {
  const makeFields = () => [
    makeCustomField({ id: 'p1', input_type: 'page' }),
    makeCustomField({ id: 'q1', input_type: 'text' }),
    makeCustomField({ id: 'q2', input_type: 'text' }),
    makeCustomField({
      id: 'title',
      key: 'title_multiloc',
      input_type: 'text_multiloc',
      enabled: false,
    }),
    makeCustomField({ id: 'end', key: 'form_end', input_type: 'page' }),
  ];

  const drop = (
    fields: IFlatCustomField[],
    draggableId: string,
    destination: { droppableId: string; index: number } | null,
    source = { droppableId: fields[0].id, index: 0 }
  ) =>
    applyDrop({
      result: {
        draggableId,
        type: questionDNDType,
        source,
        destination,
        reason: 'DROP',
        mode: 'FLUID',
      },
      fields,
      builtInFields: ['title_multiloc'],
      createField: (inputType) =>
        makeCustomField({ id: 'new', input_type: inputType }),
    });

  const ids = (fields: IFlatCustomField[] | undefined) =>
    fields?.map((field) => field.id);

  it('reorders the questions on a page without opening one', () => {
    const fields = makeFields();
    const result = drop(
      fields,
      fields[2].id,
      { droppableId: fields[0].id, index: 0 },
      { droppableId: fields[0].id, index: 1 }
    );

    expect(ids(result?.fields)).toEqual(['p1', 'q2', 'q1', 'title', 'end']);
    expect(result?.selectId).toBeUndefined();
  });

  it('adds a field from the toolbox where it was dropped and opens it', () => {
    const fields = makeFields();
    const result = drop(fields, 'toolbox_text', {
      droppableId: fields[0].id,
      index: 1,
    });

    expect(ids(result?.fields)).toEqual([
      'p1',
      'q1',
      'new',
      'q2',
      'title',
      'end',
    ]);
    expect(result?.selectId).toBe('new');
  });

  it('enables a disabled built-in field and opens it', () => {
    const fields = makeFields();
    const result = drop(fields, 'toolbox_title_multiloc', {
      droppableId: fields[0].id,
      index: 0,
    });

    expect(ids(result?.fields)).toEqual(['p1', 'title', 'q1', 'q2', 'end']);
    expect(result?.fields.find((field) => field.id === 'title')?.enabled).toBe(
      true
    );
    expect(result?.selectId).toBe(fields[3].id);
  });

  it('changes nothing when dropped outside the form', () => {
    expect(drop(makeFields(), 'toolbox_text', null)).toBeNull();
  });
});
