import { FormatMessage } from 'typings';

import { IFlatCustomField } from 'api/custom_fields/types';

import { makeCustomField } from 'utils/testUtils/customFields';

import { createValidationSchema } from './utils';
import {
  fieldsWithVisibleErrors,
  hasErrorsBesidesLogic,
  mapServerErrors,
  noSaveErrors,
  fieldsWithLogicErrors,
  pagesWithLogicErrors,
  serverErrorsFor,
  validateFields,
} from './validation';

const formatMessage: FormatMessage = ({ defaultMessage }) =>
  typeof defaultMessage === 'string' ? defaultMessage : '';
const schema = createValidationSchema(formatMessage, {
  displayConditionsEnabled: true,
});

const titleError = 'Provide a question title';
const logicError = 'Logic may not link to prior pages';

const page = (id: string, attributes: Partial<IFlatCustomField> = {}) =>
  makeCustomField({ id, input_type: 'page', ...attributes });

const select = (id: string, attributes: Partial<IFlatCustomField> = {}) =>
  makeCustomField({
    id,
    input_type: 'select',
    options: [{ id: 'option-a', key: 'a', title_multiloc: { en: 'A' } }],
    ...attributes,
  });

const optionJump = (goto: string) => ({
  when: { all: [{ field: 'q1', op: 'one_of' as const, value: ['option-a'] }] },
  goto,
});

// Page 1 has a select, page 2 is in between, then the end page.
const makeForm = ({
  page1Attributes = {},
  selectAttributes = {},
  page2Attributes = {},
}: {
  page1Attributes?: Partial<IFlatCustomField>;
  selectAttributes?: Partial<IFlatCustomField>;
  page2Attributes?: Partial<IFlatCustomField>;
} = {}) => [
  page('p1', page1Attributes),
  select('q1', selectAttributes),
  page('p2', page2Attributes),
  page('end', { key: 'form_end' }),
];

describe('validateFields', () => {
  it('returns no errors for a valid form', () => {
    expect(validateFields(makeForm(), schema)).toEqual({});
  });

  it('keys the errors by the id of the field that has them', () => {
    const fields = makeForm({
      selectAttributes: { title_multiloc: { en: '' } },
    });

    const errors = validateFields(fields, schema);

    expect(Object.keys(errors)).toEqual([fields[1].id]);
    expect(errors[fields[1].id]).toEqual({
      'title_multiloc.en': titleError,
    });
  });

  it('reports page logic that goes back to an earlier page', () => {
    const fields = makeForm({
      page2Attributes: { logic: { next: 'p1' } },
    });

    const errors = validateFields(fields, schema);

    expect(errors[fields[2].id]?.logic).toBe(logicError);
  });

  it('reports a select rule that goes to the page the question is on', () => {
    const fields = makeForm({
      page1Attributes: { logic: { jumps: [optionJump('p1')] } },
    });

    const errors = validateFields(fields, schema);

    expect(errors[fields[1].id]?.logic).toBe(logicError);
  });

  it('accepts a rule that goes to a later page', () => {
    const fields = makeForm({
      page1Attributes: { logic: { jumps: [optionJump('end')] } },
    });

    expect(validateFields(fields, schema)).toEqual({});
  });

  it('accepts a page shown only for an answer to an earlier question', () => {
    const fields = makeForm({
      page2Attributes: {
        logic: {
          display: {
            all: [{ field: 'q1', op: 'one_of', value: ['option-a'] }],
          },
        },
      },
    });

    expect(validateFields(fields, schema)).toEqual({});
  });

  it('reports a display condition on a question that does not come before', () => {
    const fields = makeForm({
      selectAttributes: {
        logic: { display: { all: [{ field: 'q1', op: 'present' }] } },
      },
    });

    const errors = validateFields(fields, schema);

    expect(errors[fields[1].id]?.logic).toBe(
      'The condition can only use a question that comes before this one'
    );
  });

  it('ignores display conditions when the platform has them switched off', () => {
    const schemaWithoutDisplayConditions = createValidationSchema(
      formatMessage,
      { displayConditionsEnabled: false }
    );
    const fields = makeForm({
      selectAttributes: {
        logic: { display: { all: [{ field: 'q1', op: 'present' }] } },
      },
    });

    expect(validateFields(fields, schemaWithoutDisplayConditions)).toEqual({});
  });

  it('reports the errors of several fields at once', () => {
    const fields = makeForm({
      selectAttributes: { title_multiloc: { en: '' } },
      page2Attributes: { logic: { next: 'p1' } },
    });

    expect(Object.keys(validateFields(fields, schema)).sort()).toEqual(
      [fields[1].id, fields[2].id].sort()
    );
  });
});

describe('mapServerErrors', () => {
  const sent = makeForm();

  it('treats an error without the API shape as a general error', () => {
    expect(mapServerErrors(new Error('Network'), sent)).toEqual({
      sent: [],
      byId: {},
      staleData: false,
      general: true,
    });
  });

  it('maps errors keyed by position to the field sent at that position', () => {
    const result = mapServerErrors(
      {
        errors: {
          1: {
            title_multiloc: [{ error: 'blank' }, { error: 'too_long' }],
            key: ['taken'],
          },
        },
      },
      sent
    );

    expect(result.byId).toEqual({
      [sent[1].id]: {
        // Only the first error per attribute.
        title_multiloc: { error: 'blank' },
        key: { error: 'taken' },
      },
    });
    // The field shows its own errors; nothing else went wrong.
    expect(result.general).toBe(false);
  });

  it('reports stale data on its own', () => {
    expect(
      mapServerErrors({ errors: { form: [{ error: 'stale_data' }] } }, sent)
    ).toEqual({ sent, byId: {}, staleData: true, general: false });
  });

  it('treats another form error as general', () => {
    expect(
      mapServerErrors({ errors: { form: [{ error: 'invalid' }] } }, sent)
    ).toEqual({ sent, byId: {}, staleData: false, general: true });
  });

  it('keeps a general error next to stale data', () => {
    const result = mapServerErrors(
      {
        errors: {
          9: { title_multiloc: [{ error: 'blank' }] },
          form: [{ error: 'stale_data' }],
        },
      },
      sent
    );

    expect(result.staleData).toBe(true);
    expect(result.general).toBe(true);
  });

  it('treats an error for a position that was not sent as general', () => {
    const result = mapServerErrors(
      { errors: { 9: { title_multiloc: [{ error: 'blank' }] } } },
      sent
    );

    expect(result).toEqual({
      sent,
      byId: {},
      staleData: false,
      general: true,
    });
  });
});

describe('serverErrorsFor', () => {
  const sent = makeForm();
  const saveErrors = mapServerErrors(
    { errors: { 1: { title_multiloc: [{ error: 'blank' }] } } },
    sent
  );

  it('returns the errors of a field that did not change since it was sent', () => {
    expect(serverErrorsFor(saveErrors, sent[1])).toEqual({
      title_multiloc: { error: 'blank' },
    });
  });

  it('drops the errors once the field changed', () => {
    const edited = { ...sent[1], title_multiloc: { en: 'Edited' } };

    expect(serverErrorsFor(saveErrors, edited)).toBeUndefined();
  });

  it('returns nothing for a field without errors', () => {
    expect(serverErrorsFor(saveErrors, sent[2])).toBeUndefined();
  });
});

describe('fieldsWithVisibleErrors', () => {
  const fields = makeForm({
    selectAttributes: { title_multiloc: { en: '' } },
  });
  const validationErrors = validateFields(fields, schema);
  const invalid = fields[1];

  const visibleErrors = (
    params: Partial<Parameters<typeof fieldsWithVisibleErrors>[0]> = {}
  ) =>
    fieldsWithVisibleErrors({
      fields,
      validationErrors,
      saveErrors: noSaveErrors,
      saveFailed: false,
      visitedIds: new Set(),
      ...params,
    });

  it('hides validation errors of a field that was not left yet', () => {
    expect(visibleErrors()).toEqual(new Set());
  });

  it('shows validation errors once the field was left', () => {
    expect(visibleErrors({ visitedIds: new Set([invalid.id]) })).toEqual(
      new Set([invalid.id])
    );
  });

  it('shows all validation errors after a failed save', () => {
    expect(visibleErrors({ saveFailed: true })).toEqual(new Set([invalid.id]));
  });

  it('shows server errors while the field is unchanged', () => {
    const saveErrors = mapServerErrors(
      { errors: { 2: { key: [{ error: 'taken' }] } } },
      fields
    );

    expect(visibleErrors({ saveErrors })).toEqual(new Set([fields[2].id]));
    expect(
      visibleErrors({
        fields: fields.map((field, index) =>
          index === 2 ? { ...field, key: 'changed' } : field
        ),
        saveErrors,
      })
    ).toEqual(new Set());
  });
});

describe('logic errors', () => {
  // q1 was moved from page 1 to page 2, and its rule went to page 2.
  const movedForm = (selectAttributes: Partial<IFlatCustomField> = {}) => [
    page('p1'),
    page('p2', { logic: { jumps: [optionJump('p2')] } }),
    select('q1', selectAttributes),
    page('end', { key: 'form_end' }),
  ];

  it('shows logic errors right away, before the field was left or saved', () => {
    const fields = movedForm();

    expect(
      fieldsWithVisibleErrors({
        fields,
        validationErrors: validateFields(fields, schema),
        saveErrors: noSaveErrors,
        saveFailed: false,
        visitedIds: new Set(),
      })
    ).toEqual(new Set(['p2', 'q1']));
  });

  it('finds the pages and questions whose logic has an error', () => {
    const fields = movedForm();

    expect(
      fieldsWithLogicErrors(
        fields,
        validateFields(fields, schema),
        noSaveErrors
      )
    ).toEqual(new Set(['p2', 'q1']));
  });

  it('names the pages whose logic or questions have a logic error, once each', () => {
    const fields = movedForm();

    expect(pagesWithLogicErrors(fields, new Set(['p2', 'q1']))).toEqual([
      fields[1],
    ]);
  });

  it('includes logic errors from the server', () => {
    const fields = makeForm();
    const saveErrors = mapServerErrors(
      { errors: { 1: { logic: [{ error: 'invalid' }] } } },
      fields
    );

    expect(fieldsWithLogicErrors(fields, {}, saveErrors)).toEqual(
      new Set(['q1'])
    );
  });

  it('tells whether a field shown with errors also has another one', () => {
    const fields = movedForm();
    const validationErrors = validateFields(fields, schema);
    const idsWithErrors = new Set(['p2', 'q1']);
    expect(
      hasErrorsBesidesLogic(
        fields,
        idsWithErrors,
        validationErrors,
        noSaveErrors
      )
    ).toBe(false);

    const untitled = movedForm({ title_multiloc: { en: '' } });
    expect(
      hasErrorsBesidesLogic(
        untitled,
        idsWithErrors,
        validateFields(untitled, schema),
        noSaveErrors
      )
    ).toBe(true);
  });
});
