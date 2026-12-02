import { FormatMessage } from 'typings';

import { IFlatCustomField } from 'api/custom_fields/types';

import { makeCustomField } from 'utils/testUtils/customFields';

import { toBuilderFields } from './state';
import { createValidationSchema } from './utils';
import {
  fieldsWithVisibleErrors,
  mapServerErrors,
  noSaveErrors,
  serverErrorsFor,
  validateFields,
} from './validation';

const formatMessage: FormatMessage = ({ defaultMessage }) =>
  typeof defaultMessage === 'string' ? defaultMessage : '';
const schema = createValidationSchema(formatMessage);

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

// Page 1 has a select, page 2 is in between, then the end page.
const makeForm = ({
  selectAttributes = {},
  page2Attributes = {},
}: {
  selectAttributes?: Partial<IFlatCustomField>;
  page2Attributes?: Partial<IFlatCustomField>;
} = {}) =>
  toBuilderFields([
    page('p1'),
    select('q1', selectAttributes),
    page('p2', page2Attributes),
    page('end', { key: 'form_end' }),
  ]);

describe('validateFields', () => {
  it('returns no errors for a valid form', () => {
    expect(validateFields(makeForm(), schema)).toEqual({});
  });

  it('keys the errors by the uid of the field that has them', () => {
    const fields = makeForm({
      selectAttributes: { title_multiloc: { en: '' } },
    });

    const errors = validateFields(fields, schema);

    expect(Object.keys(errors)).toEqual([fields[1].uid]);
    expect(errors[fields[1].uid]).toEqual({
      'title_multiloc.en': titleError,
    });
  });

  it('reports page logic that goes back to an earlier page', () => {
    const fields = makeForm({
      page2Attributes: { logic: { next_page_id: 'p1' } },
    });

    const errors = validateFields(fields, schema);

    expect(errors[fields[2].uid]?.logic).toBe(logicError);
  });

  it('reports a select rule that goes to the page the question is on', () => {
    const fields = makeForm({
      selectAttributes: {
        logic: { rules: [{ if: 'a', goto_page_id: 'p1' }] },
      },
    });

    const errors = validateFields(fields, schema);

    expect(errors[fields[1].uid]?.logic).toBe(logicError);
  });

  it('accepts a rule that goes to a later page', () => {
    const fields = makeForm({
      selectAttributes: {
        logic: { rules: [{ if: 'a', goto_page_id: 'end' }] },
      },
    });

    expect(validateFields(fields, schema)).toEqual({});
  });

  it('reports the errors of several fields at once', () => {
    const fields = makeForm({
      selectAttributes: { title_multiloc: { en: '' } },
      page2Attributes: { logic: { next_page_id: 'p1' } },
    });

    expect(Object.keys(validateFields(fields, schema)).sort()).toEqual(
      [fields[1].uid, fields[2].uid].sort()
    );
  });
});

describe('mapServerErrors', () => {
  const sent = makeForm();

  it('treats an error without the API shape as a general error', () => {
    expect(mapServerErrors(new Error('Network'), sent)).toEqual({
      sent: [],
      byUid: {},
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

    expect(result.byUid).toEqual({
      [sent[1].uid]: {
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
    ).toEqual({ sent, byUid: {}, staleData: true, general: false });
  });

  it('treats another form error as general', () => {
    expect(
      mapServerErrors({ errors: { form: [{ error: 'invalid' }] } }, sent)
    ).toEqual({ sent, byUid: {}, staleData: false, general: true });
  });

  it('treats an error for a position that was not sent as general', () => {
    const result = mapServerErrors(
      { errors: { 9: { title_multiloc: [{ error: 'blank' }] } } },
      sent
    );

    expect(result).toEqual({
      sent,
      byUid: {},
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
      visitedUids: new Set(),
      ...params,
    });

  it('hides validation errors of a field that was not left yet', () => {
    expect(visibleErrors()).toEqual(new Set());
  });

  it('shows validation errors once the field was left', () => {
    expect(visibleErrors({ visitedUids: new Set([invalid.uid]) })).toEqual(
      new Set([invalid.uid])
    );
  });

  it('shows all validation errors after a failed save', () => {
    expect(visibleErrors({ saveFailed: true })).toEqual(new Set([invalid.uid]));
  });

  it('shows server errors while the field is unchanged', () => {
    const saveErrors = mapServerErrors(
      { errors: { 2: { key: [{ error: 'taken' }] } } },
      fields
    );

    expect(visibleErrors({ saveErrors })).toEqual(new Set([fields[2].uid]));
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
