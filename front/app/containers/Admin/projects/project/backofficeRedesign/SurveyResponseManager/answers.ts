import {
  ICustomFieldInputType,
  IFlatCustomField,
} from 'api/custom_fields/types';
import { IIdeaData } from 'api/ideas/types';

import { Localize } from 'hooks/useLocalize';

// Questions answered with an uploaded file: shown by name, images as a picture.
const FILE_TYPES: ICustomFieldInputType[] = ['file_upload', 'shapefile_upload'];

// Questions whose answer reads in two lines of a column.
const COLUMN_TYPES: ICustomFieldInputType[] = [
  ...FILE_TYPES,
  'select',
  'multiselect',
  'multiselect_image',
  'rating',
  'linear_scale',
  'sentiment_linear_scale',
  'text',
  'multiline_text',
  'number',
  'checkbox',
  'date',
];

// Answers the panel can show. Maps are left to the export.
const PANEL_TYPES: ICustomFieldInputType[] = [
  ...COLUMN_TYPES,
  'ranking',
  'matrix_linear_scale',
];

// The list scrolls sideways, so most surveys show every question at first.
const INITIAL_COLUMN_COUNT = 10;

export const columnQuestions = (fields: IFlatCustomField[]) =>
  fields.filter(
    (field) => field.enabled && COLUMN_TYPES.includes(field.input_type)
  );

export const panelQuestions = (fields: IFlatCustomField[]) =>
  fields.filter(
    (field) => field.enabled && PANEL_TYPES.includes(field.input_type)
  );

export const initialColumns = (fields: IFlatCustomField[]) =>
  columnQuestions(fields)
    .slice(0, INITIAL_COLUMN_COUNT)
    .map((field) => field.key);

// The API lists each answer among the input's attributes, under its question's key.
export const answerOf = (idea: IIdeaData, key: string): unknown =>
  Object.hasOwn(idea.attributes, key)
    ? Reflect.get(idea.attributes, key)
    : undefined;

export const isBlank = (value: unknown) =>
  value === undefined ||
  value === null ||
  value === '' ||
  (Array.isArray(value) && value.length === 0);

const textOf = (value: unknown) =>
  typeof value === 'string' || typeof value === 'number'
    ? String(value)
    : undefined;

export interface Labels {
  localize: Localize;
  yes: string;
  no: string;
}

const optionLabels = (
  field: IFlatCustomField,
  value: unknown,
  otherText: string | undefined,
  localize: Localize
) => {
  const keys = (Array.isArray(value) ? value : [value]).flatMap(
    (key) => textOf(key) ?? []
  );

  return keys
    .map((key) => {
      const option = field.options?.find((option) => option.key === key);
      if (!option) return key;

      const label = localize(option.title_multiloc);
      return option.other && otherText ? `${label}: ${otherText}` : label;
    })
    .join(', ');
};

const statementScores = (
  field: IFlatCustomField,
  value: unknown,
  localize: Localize
) => {
  if (typeof value !== 'object' || value === null) return undefined;

  return (field.matrix_statements ?? [])
    .flatMap((statement) => {
      const score = textOf(Reflect.get(value, statement.key));
      return score === undefined
        ? []
        : [`${localize(statement.title_multiloc)}: ${score}`];
    })
    .join('; ');
};

export const isFileQuestion = (field: IFlatCustomField) =>
  FILE_TYPES.includes(field.input_type);

export interface FileAnswer {
  id: string;
  name: string;
}

const fileOf = (value: unknown): FileAnswer | undefined => {
  if (typeof value !== 'object' || value === null) return undefined;

  const id = textOf(Reflect.get(value, 'id'));
  const name = textOf(Reflect.get(value, 'name'));
  return id && name ? { id, name } : undefined;
};

/** The file a response uploaded for a question. Undefined when none. */
export const fileAnswer = (field: IFlatCustomField, idea: IIdeaData) =>
  isFileQuestion(field) ? fileOf(answerOf(idea, field.key)) : undefined;

// The image types an upload accepts; browsers show all of them.
const IMAGE_EXTENSIONS = ['jpg', 'jpeg', 'gif', 'png', 'webp', 'avif'];

/** How a file shows: images as a picture, PDFs open in the browser. */
export const fileKind = (name: string): 'image' | 'pdf' | 'other' => {
  const extension = name.split('.').pop()?.toLowerCase() ?? '';
  if (IMAGE_EXTENSIONS.includes(extension)) return 'image';
  return extension === 'pdf' ? 'pdf' : 'other';
};

/** An answer value to a question, as text. Undefined when blank. */
export const valueText = (
  field: IFlatCustomField,
  value: unknown,
  otherText: string | undefined,
  { localize, yes, no }: Labels
): string | undefined => {
  if (isBlank(value)) return undefined;

  switch (field.input_type) {
    case 'select':
    case 'multiselect':
    case 'multiselect_image':
    case 'ranking':
      return optionLabels(field, value, otherText, localize);
    case 'checkbox':
      return value === true ? yes : no;
    case 'matrix_linear_scale':
      return statementScores(field, value, localize) || undefined;
    case 'file_upload':
    case 'shapefile_upload':
      return fileOf(value)?.name;
    default:
      return textOf(value);
  }
};

/** One response's answer to one question, as text. Undefined when unanswered. */
export const answerText = (
  field: IFlatCustomField,
  idea: IIdeaData,
  labels: Labels
): string | undefined =>
  valueText(
    field,
    answerOf(idea, field.key),
    textOf(answerOf(idea, `${field.key}_other`)),
    labels
  );

/** The text some questions ask for after the main answer. */
export const followUpText = (field: IFlatCustomField, idea: IIdeaData) =>
  textOf(answerOf(idea, `${field.key}_follow_up`));
