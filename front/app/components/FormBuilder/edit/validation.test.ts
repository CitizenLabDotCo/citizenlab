import { FormatMessage } from 'typings';

import { IFlatCustomField } from 'api/custom_fields/types';

import { makeCustomField } from 'utils/testUtils/customFields';

import { BuilderField, toBuilderFields } from './state';
import { createValidationSchema } from './utils';
import {
  createFieldResolver,
  mapServerErrors,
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
    expect(errors[fields[1].uid]?.title_multiloc).toMatchObject({
      en: { message: titleError },
    });
  });

  it('reports page logic that goes back to an earlier page', () => {
    const fields = makeForm({
      page2Attributes: { logic: { next_page_id: 'p1' } },
    });

    const errors = validateFields(fields, schema);

    expect(errors[fields[2].uid]?.logic).toMatchObject({
      message: logicError,
    });
  });

  it('reports a select rule that goes to the page the question is on', () => {
    const fields = makeForm({
      selectAttributes: {
        logic: { rules: [{ if: 'a', goto_page_id: 'p1' }] },
      },
    });

    const errors = validateFields(fields, schema);

    expect(errors[fields[1].uid]?.logic).toMatchObject({
      message: logicError,
    });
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

describe('createFieldResolver', () => {
  const options = { fields: {}, shouldUseNativeValidation: false };

  it('validates the values in the panel instead of the stored field', async () => {
    const fields = makeForm({
      selectAttributes: { title_multiloc: { en: '' } },
    });
    const resolver = createFieldResolver(fields, schema);
    const values: BuilderField = {
      ...fields[1],
      title_multiloc: { en: 'Fixed' },
    };

    const result = await resolver(values, undefined, options);

    expect(result.errors).toEqual({});
    expect(result.values).toBe(values);
  });

  it('returns the errors of the field being edited', async () => {
    const fields = makeForm();
    const resolver = createFieldResolver(fields, schema);

    const result = await resolver(
      { ...fields[1], title_multiloc: { en: '' } },
      undefined,
      options
    );

    expect(result.values).toEqual({});
    expect(result.errors).toMatchObject({
      title_multiloc: { en: { message: titleError } },
    });
  });

  it('checks logic against the other fields', async () => {
    const fields = makeForm();
    const resolver = createFieldResolver(fields, schema);

    const result = await resolver(
      { ...fields[2], logic: { next_page_id: 'p1' } },
      undefined,
      options
    );

    expect(result.errors).toMatchObject({ logic: { message: logicError } });
  });

  it("ignores another field's errors", async () => {
    const fields = makeForm({
      selectAttributes: { title_multiloc: { en: '' } },
    });
    const resolver = createFieldResolver(fields, schema);

    const result = await resolver(fields[2], undefined, options);

    expect(result.errors).toEqual({});
  });

  it('lets values through that are not a builder field', async () => {
    const resolver = createFieldResolver(makeForm(), schema);
    const values = { title_multiloc: { en: '' } };

    const result = await resolver(values, undefined, options);

    expect(result).toEqual({ values, errors: {} });
  });
});

describe('mapServerErrors', () => {
  const sent = makeForm();

  it('treats an error without the API shape as a general error', () => {
    expect(mapServerErrors(new Error('Network'), sent)).toEqual({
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
        title_multiloc: { type: 'server', error: 'blank' },
        key: { type: 'server', error: 'taken' },
      },
    });
    expect(result.general).toBe(true);
  });

  it('reports stale data on its own', () => {
    expect(
      mapServerErrors({ errors: { form: [{ error: 'stale_data' }] } }, sent)
    ).toEqual({ byUid: {}, staleData: true, general: false });
  });

  it('treats another form error as general', () => {
    expect(
      mapServerErrors({ errors: { form: [{ error: 'invalid' }] } }, sent)
    ).toEqual({ byUid: {}, staleData: false, general: true });
  });

  it('treats an error for a position that was not sent as general', () => {
    const result = mapServerErrors(
      { errors: { 9: { title_multiloc: [{ error: 'blank' }] } } },
      sent
    );

    expect(result).toEqual({ byUid: {}, staleData: false, general: true });
  });
});
