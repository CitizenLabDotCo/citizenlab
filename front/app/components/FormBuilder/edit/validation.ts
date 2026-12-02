import { get as getPath, isPlainObject } from 'lodash-es';
import { ErrorOption, FieldErrors, Resolver, get, set } from 'react-hook-form';
import { ValidationError } from 'yup';

import { isCLErrorsWrapper } from 'utils/errorUtils';

import { BuilderField, isBuilderField } from './state';
import { createValidationSchema } from './utils';

export type ValidationSchema = ReturnType<typeof createValidationSchema>;

export type FieldErrorsByUid = Partial<
  Record<string, FieldErrors<BuilderField>>
>;

// Validates the whole form at once: some rules (logic targets must come
// after their question) depend on the other fields. Errors get the shape
// react-hook-form gives them, keeping the first error per path.
export const validateFields = (
  fields: BuilderField[],
  schema: ValidationSchema
): FieldErrorsByUid => {
  try {
    schema.validateSync({ customFields: fields }, { abortEarly: false });
    return {};
  } catch (error) {
    if (!(error instanceof ValidationError)) throw error;

    const errors = {};
    const validationErrors = error.inner.length > 0 ? error.inner : [error];
    validationErrors.forEach(({ path, type, message }) => {
      if (path && !get(errors, path)) {
        set(errors, path, { type: type ?? 'validation', message });
      }
    });

    const errorsByUid: FieldErrorsByUid = {};
    fields.forEach((field, index) => {
      const fieldErrors = get(errors, `customFields.${index}`);
      if (fieldErrors) errorsByUid[field.uid] = fieldErrors;
    });
    return errorsByUid;
  }
};

// The settings panel validates its own field in the context of all the
// others, so it shows the same errors a save would.
export const createFieldResolver =
  (fields: BuilderField[], schema: ValidationSchema): Resolver =>
  (values) => {
    if (!isBuilderField(values)) return { values, errors: {} };

    const fieldsWithValues = fields.map((field) =>
      field.uid === values.uid ? values : field
    );
    const errors = validateFields(fieldsWithValues, schema)[values.uid];
    return errors ? { values: {}, errors } : { values, errors: {} };
  };

// Per attribute of a field. Besides the ErrorOption fields, a server error
// keeps the API's own keys (`error`, ...), which the inputs read.
export type ServerFieldErrors = Record<string, ErrorOption>;

export type SaveErrors = {
  byUid: Partial<Record<string, ServerFieldErrors>>;
  staleData: boolean;
  // An error that isn't about one field, or a failed request.
  general: boolean;
};

export const noSaveErrors: SaveErrors = {
  byUid: {},
  staleData: false,
  general: false,
};

// update_all keys field errors by the field's position in the request.
export const mapServerErrors = (
  error: unknown,
  sent: BuilderField[]
): SaveErrors => {
  if (!isCLErrorsWrapper(error)) {
    return { ...noSaveErrors, general: true };
  }

  const saveErrors: SaveErrors = {
    byUid: {},
    staleData: false,
    general: false,
  };
  Object.entries(error.errors).forEach(([key, value]) => {
    const field = sent.find((_, index) => String(index) === key);

    if (key === 'form') {
      const errors: unknown[] = Array.isArray(value) ? value : [];
      saveErrors.staleData = errors.some(
        (error) => get(error, 'error') === 'stale_data'
      );
      saveErrors.general = !saveErrors.staleData;
    } else if (field && isPlainObject(value)) {
      const fieldErrors: ServerFieldErrors = {};
      Object.entries(value).forEach(([attribute, attributeErrors]) => {
        // Each attribute holds a list of errors (or a hash keyed by
        // index, for options); only the first one is shown. Not
        // react-hook-form's get, which returns nothing for arrays.
        const first: unknown = getPath(attributeErrors, '0');
        const error: ErrorOption = { type: 'server' };
        Object.assign(
          error,
          typeof first === 'string' ? { error: first } : first
        );
        fieldErrors[attribute] = error;
      });
      saveErrors.byUid[field.uid] = fieldErrors;
    } else {
      saveErrors.general = true;
    }
  });

  if (Object.keys(saveErrors.byUid).length > 0) saveErrors.general = true;
  return saveErrors;
};
