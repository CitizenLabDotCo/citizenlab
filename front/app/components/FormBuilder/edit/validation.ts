import { get, isPlainObject } from 'lodash-es';
import { CLError } from 'typings';
import { ValidationError } from 'yup';

import { IFlatCustomField } from 'api/custom_fields/types';

import { isCLError, isCLErrorsWrapper } from 'utils/errorUtils';

import { createValidationSchema } from './utils';

export type ValidationSchema = ReturnType<typeof createValidationSchema>;

// A field's validation messages by the path of the attribute that has them,
// e.g. `title_multiloc.en`, `logic` or `options[2].title_multiloc.en`.
export type FieldValidationErrors = Record<string, string>;

export type ValidationErrorsById = Partial<
  Record<string, FieldValidationErrors>
>;

const fieldErrorPath = /^customFields\[(\d+)\]\.?(.*)$/;

// Validates the whole form at once: some rules (logic targets must come
// after their question) depend on the other fields. Keeps the first message
// per path.
export const validateFields = (
  fields: IFlatCustomField[],
  schema: ValidationSchema
): ValidationErrorsById => {
  try {
    schema.validateSync({ customFields: fields }, { abortEarly: false });
    return {};
  } catch (error) {
    if (!(error instanceof ValidationError)) throw error;

    const errorsById: ValidationErrorsById = {};
    const validationErrors = error.inner.length > 0 ? error.inner : [error];
    validationErrors.forEach(({ path, message }) => {
      const match = path?.match(fieldErrorPath);
      if (!match) return;
      const field = fields.at(Number(match[1]));
      if (!field) return;

      const fieldErrors = (errorsById[field.id] ??= {});
      const attributePath = match[2];
      if (!(attributePath in fieldErrors)) {
        fieldErrors[attributePath] = message;
      }
    });
    return errorsById;
  }
};

// A field's server errors by attribute: the first error the API returned for
// each. The error code is turned into a message where it's shown.
export type ServerFieldErrors = Partial<Record<string, CLError>>;

export type SaveErrors = {
  // The fields as they were sent. A field's errors apply while it's still the
  // object that was sent: any change to it replaces the object.
  sent: IFlatCustomField[];
  byId: Partial<Record<string, ServerFieldErrors>>;
  staleData: boolean;
  // An error that isn't about one field, or a failed request.
  general: boolean;
};

export const noSaveErrors: SaveErrors = {
  sent: [],
  byId: {},
  staleData: false,
  general: false,
};

// The server's errors for this field, unless it changed since it was sent.
export const serverErrorsFor = (
  saveErrors: SaveErrors,
  field: IFlatCustomField
): ServerFieldErrors | undefined =>
  saveErrors.sent.includes(field) ? saveErrors.byId[field.id] : undefined;

// update_all keys field errors by the field's position in the request.
export const mapServerErrors = (
  error: unknown,
  sent: IFlatCustomField[]
): SaveErrors => {
  if (!isCLErrorsWrapper(error)) {
    return { ...noSaveErrors, general: true };
  }

  const saveErrors: SaveErrors = {
    sent,
    byId: {},
    staleData: false,
    general: false,
  };
  Object.entries(error.errors).forEach(([key, value]) => {
    const field = /^\d+$/.test(key) ? sent.at(Number(key)) : undefined;

    if (key === 'form') {
      const errors: unknown[] = Array.isArray(value) ? value : [];
      const staleData = errors.some(
        (error) => isCLError(error) && error.error === 'stale_data'
      );
      if (staleData) {
        saveErrors.staleData = true;
      } else {
        saveErrors.general = true;
      }
    } else if (field && isPlainObject(value)) {
      const fieldErrors: ServerFieldErrors = {};
      Object.entries(value).forEach(([attribute, attributeErrors]) => {
        // Each attribute holds a list of errors (or a hash keyed by index,
        // for options); only the first one is shown.
        const first: unknown = get(attributeErrors, '0');
        if (typeof first === 'string') {
          fieldErrors[attribute] = { error: first };
        } else if (isCLError(first)) {
          fieldErrors[attribute] = first;
        }
      });
      // Also without an error that can be shown on an input: the field
      // still gets marked as having one.
      saveErrors.byId[field.id] = fieldErrors;
    } else {
      saveErrors.general = true;
    }
  });

  return saveErrors;
};

type VisibleErrorsParams = {
  fields: IFlatCustomField[];
  validationErrors: ValidationErrorsById;
  saveErrors: SaveErrors;
  saveFailed: boolean;
  visitedIds: ReadonlySet<string>;
};

// The fields shown with errors on the canvas: validation errors once the
// field was left or a save failed, server errors while the field is unchanged.
// Logic errors show right away: moving a question or page can cause them in
// fields the admin never opened.
export const fieldsWithVisibleErrors = ({
  fields,
  validationErrors,
  saveErrors,
  saveFailed,
  visitedIds,
}: VisibleErrorsParams): ReadonlySet<string> =>
  new Set(
    fields
      .filter((field) => {
        const errors = validationErrors[field.id];
        return (
          (errors &&
            (saveFailed || visitedIds.has(field.id) || 'logic' in errors)) ||
          serverErrorsFor(saveErrors, field)
        );
      })
      .map((field) => field.id)
  );

// The attributes with an error, from validation or the server.
const errorAttributes = (
  field: IFlatCustomField,
  validationErrors: ValidationErrorsById,
  saveErrors: SaveErrors
) => [
  ...Object.keys(validationErrors[field.id] ?? {}),
  ...Object.keys(serverErrorsFor(saveErrors, field) ?? {}),
];

// The pages and questions whose logic has an error.
export const fieldsWithLogicErrors = (
  fields: IFlatCustomField[],
  validationErrors: ValidationErrorsById,
  saveErrors: SaveErrors
): ReadonlySet<string> =>
  new Set(
    fields
      .filter((field) =>
        errorAttributes(field, validationErrors, saveErrors).includes('logic')
      )
      .map((field) => field.id)
  );

// The pages, in form order, whose logic or whose questions' logic has an
// error.
export const pagesWithLogicErrors = (
  fields: IFlatCustomField[],
  idsWithLogicErrors: ReadonlySet<string>
): IFlatCustomField[] => {
  const pages: IFlatCustomField[] = [];
  let page: IFlatCustomField | undefined;
  fields.forEach((field) => {
    if (field.input_type === 'page') page = field;
    if (page && !pages.includes(page) && idsWithLogicErrors.has(field.id)) {
      pages.push(page);
    }
  });
  return pages;
};

// Whether a field shown with errors has one that isn't about logic.
export const hasErrorsBesidesLogic = (
  fields: IFlatCustomField[],
  idsWithErrors: ReadonlySet<string>,
  validationErrors: ValidationErrorsById,
  saveErrors: SaveErrors
) =>
  fields.some(
    (field) =>
      idsWithErrors.has(field.id) &&
      errorAttributes(field, validationErrors, saveErrors).some(
        (attribute) => attribute !== 'logic'
      )
  );
