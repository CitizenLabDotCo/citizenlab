import { array, object, string } from 'yup';

import { IFlatCustomField, LogicType } from 'api/custom_fields/types';

import { Jump } from 'utils/formLogic/types';

import validateLogic, { isPageRuleValid, isRuleValid } from './validateLogic';

const displayMessages = {
  source: 'Display condition source is invalid',
  answers: 'Display condition has no answers',
};

describe('validateLogic rules', () => {
  const schemaWith = (messages: typeof displayMessages | null) =>
    object().shape({
      customFields: array().of(
        object().shape({
          input_type: string(),
          logic: validateLogic('Logic is invalid', messages),
        })
      ),
    });
  const schema = schemaWith(displayMessages);

  type TestField = {
    id: string;
    input_type: string;
    logic: LogicType;
  };

  const page = (id: string, logic: LogicType = {}): TestField => ({
    id,
    input_type: 'page',
    logic,
  });

  // A question on the second page, between page-2 and page-3, with jumps on
  // page-2.
  const formWithQuestion = (inputType: string, jumps: Jump[]): TestField[] => [
    page('page-1'),
    page('page-2', { jumps }),
    { id: 'q', input_type: inputType, logic: {} },
    page('page-3'),
    page('page-end'),
  ];

  const optionJump = (goto: string): Jump => ({
    when: { all: [{ field: 'q', op: 'one_of', value: ['option-id'] }] },
    goto,
  });

  const isValid = (customFields: TestField[]) =>
    schema.isValid({ customFields });

  it.each([
    'select',
    'multiselect',
    'multiselect_image',
    'rating',
    'sentiment_linear_scale',
  ])('rejects a %s rule that targets an earlier page', async (inputType) => {
    expect(
      await isValid(formWithQuestion(inputType, [optionJump('page-1')]))
    ).toBe(false);
  });

  it('rejects a linear scale rule that targets an earlier page', async () => {
    const jump: Jump = {
      when: { all: [{ field: 'q', op: 'one_of', value: [3] }] },
      goto: 'page-1',
    };

    expect(await isValid(formWithQuestion('linear_scale', [jump]))).toBe(false);
  });

  it('rejects a rule that targets the page the question is on', async () => {
    expect(
      await isValid(formWithQuestion('select', [optionJump('page-2')]))
    ).toBe(false);
  });

  it('rejects a rule that targets a page that is not in the form', async () => {
    expect(
      await isValid(formWithQuestion('select', [optionJump('deleted-page')]))
    ).toBe(false);
  });

  it.each(['page-3', 'page-end', 'end'])(
    'accepts a rule that targets the later page %s',
    async (target) => {
      const jumps: Jump[] = [
        optionJump(target),
        {
          when: { all: [{ field: 'q', op: 'none_of', value: ['option-id'] }] },
          goto: target,
        },
        { when: { all: [{ field: 'q', op: 'absent' }] }, goto: target },
      ];

      expect(await isValid(formWithQuestion('select', jumps))).toBe(true);
    }
  );

  it('rejects the form when only one of several rules targets an earlier page', async () => {
    const jumps: Jump[] = [
      optionJump('page-3'),
      { when: { all: [{ field: 'q', op: 'absent' }] }, goto: 'page-1' },
    ];

    expect(await isValid(formWithQuestion('select', jumps))).toBe(false);
  });

  it.each(['ranking', 'text', 'number'])(
    'does not check the rules of a %s question without advanced logic',
    async (inputType) => {
      expect(
        await schemaWith(null).isValid({
          customFields: formWithQuestion(inputType, [optionJump('page-1')]),
        })
      ).toBe(true);
    }
  );

  it('checks every jump of a page with advanced logic', async () => {
    expect(
      await isValid(formWithQuestion('text', [optionJump('page-1')]))
    ).toBe(false);
  });

  it('rejects a jump without answers with advanced logic', async () => {
    const jump: Jump = {
      when: { all: [{ field: 'q', op: 'none_of', value: [] }] },
      goto: 'page-3',
    };
    const fields = formWithQuestion('select', [jump]);

    expect(await isValid(fields)).toBe(false);
    expect(await schemaWith(null).isValid({ customFields: fields })).toBe(true);
  });

  it('validates the default next page of a page', async () => {
    const fields = (next: string): TestField[] => [
      page('page-1'),
      page('page-2', { next }),
      page('page-3'),
      page('page-end'),
    ];

    expect(await isValid(fields('page-3'))).toBe(true);
    expect(await isValid(fields('page-end'))).toBe(true);
    expect(await isValid(fields('end'))).toBe(true);
    expect(await isValid(fields('page-1'))).toBe(false);
    expect(await isValid(fields('page-2'))).toBe(false);
    expect(await isValid(fields('deleted-page'))).toBe(false);
  });

  it('accepts a page without a default next page', async () => {
    expect(await isValid([page('page-1'), page('page-end')])).toBe(true);
  });
});

describe('isRuleValid and isPageRuleValid', () => {
  const field = (
    id: string,
    input_type: IFlatCustomField['input_type']
  ): IFlatCustomField => ({
    id,
    type: 'custom_field',
    key: id,
    input_type,
    title_multiloc: {},
    description_multiloc: {},
    required: false,
    answers_visible_to: 'moderators',
    show_as_filter: false,
    enabled: true,
    ordering: 0,
    created_at: '',
    updated_at: '',
    logic: {},
  });

  const fields = [
    field('page-1', 'page'),
    field('q', 'select'),
    field('page-2', 'page'),
  ];

  it('accepts a missing rule', () => {
    expect(isRuleValid(undefined, 'q', fields)).toBe(true);
  });

  it('accepts only targets after the source question', () => {
    expect(isRuleValid({ if: 'x', goto: 'page-2' }, 'q', fields)).toBe(true);
    expect(isRuleValid({ if: 'x', goto: 'page-1' }, 'q', fields)).toBe(false);
  });

  it('accepts any target when the source question is not in the fields', () => {
    expect(isRuleValid({ if: 'x', goto: 'page-1' }, 'unknown', fields)).toBe(
      true
    );
  });

  it('accepts a page without a next page and checks the order otherwise', () => {
    expect(isPageRuleValid(fields, 'page-1')).toBe(true);
    expect(isPageRuleValid(fields, 'page-1', 'page-2')).toBe(true);
    expect(isPageRuleValid(fields, 'page-2', 'page-1')).toBe(false);
    expect(isPageRuleValid(fields, 'page-1', 'deleted-page')).toBe(false);
  });
});
