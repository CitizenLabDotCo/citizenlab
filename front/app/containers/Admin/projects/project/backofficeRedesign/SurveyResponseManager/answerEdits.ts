import {
  ICustomFieldInputType,
  IFlatCustomField,
} from 'api/custom_fields/types';
import { AnswerChange, IdeaAnswers } from 'api/idea_answers/types';
import { IIdeaData } from 'api/ideas/types';

import { Labels, answerOf, isBlank, valueText } from './answers';

// Must match IdeaAnswerEditService::EDITABLE_INPUT_TYPES on the server.
const EDITABLE_TYPES: ICustomFieldInputType[] = [
  'select',
  'multiselect',
  'rating',
  'linear_scale',
  'sentiment_linear_scale',
  'text',
  'multiline_text',
];

export const isEditable = (field: IFlatCustomField) =>
  EDITABLE_TYPES.includes(field.input_type);

const otherKey = (field: IFlatCustomField) => `${field.key}_other`;

const otherOption = (field: IFlatCustomField) =>
  field.options?.find((option) => option.other);

/** The answers being edited, by answer key. Blank answers are absent. */
export type AnswerDraft = Record<string, unknown>;

/** The editable answers of a response, as the starting point of an edit. */
export const draftOf = (
  fields: IFlatCustomField[],
  idea: IIdeaData
): AnswerDraft => {
  const keys = fields
    .filter(isEditable)
    .flatMap((field) =>
      otherOption(field) ? [field.key, otherKey(field)] : [field.key]
    );

  return Object.fromEntries(
    keys.flatMap((key) => {
      const value = answerOf(idea, key);
      return isBlank(value) ? [] : [[key, value]];
    })
  );
};

/** Whether the "Other" option is chosen, so its text field applies. */
export const choosesOther = (field: IFlatCustomField, draft: AnswerDraft) => {
  const option = otherOption(field);
  if (!option?.key) return false;

  const value = draft[field.key];
  return Array.isArray(value)
    ? value.includes(option.key)
    : value === option.key;
};

// Multiple choice answers are compared regardless of order.
const sameValue = (a: unknown, b: unknown) => {
  if (Array.isArray(a) && Array.isArray(b)) {
    return a.length === b.length && a.every((item) => b.includes(item));
  }
  return a === b;
};

/**
 * The answers to send: only those that differ from the response's, with null
 * for an answer that was cleared. The "Other" text is cleared when "Other" is
 * no longer chosen.
 */
export const changedAnswers = (
  fields: IFlatCustomField[],
  idea: IIdeaData,
  draft: AnswerDraft
): IdeaAnswers => {
  const stored = draftOf(fields, idea);
  const next: AnswerDraft = { ...draft };

  fields.filter(isEditable).forEach((field) => {
    if (otherOption(field) && !choosesOther(field, draft)) {
      delete next[otherKey(field)];
    }
  });

  const keys = new Set([...Object.keys(stored), ...Object.keys(next)]);
  const changes: IdeaAnswers = {};
  keys.forEach((key) => {
    const value = isBlank(next[key]) ? undefined : next[key];
    if (!sameValue(stored[key], value)) changes[key] = value ?? null;
  });
  return changes;
};

/** Sets or clears one answer in a draft. */
export const withAnswer = (
  draft: AnswerDraft,
  key: string,
  value: unknown
): AnswerDraft => {
  const { [key]: _previous, ...rest } = draft;
  return isBlank(value) ? rest : { ...rest, [key]: value };
};

/** The question a change was made to: an "Other" text belongs to its question. */
export const questionOf = (fields: IFlatCustomField[], key: string) =>
  fields.find((field) => field.key === key || `${field.key}_other` === key);

/** A recorded change as text: the old and the new answer. */
export const changeText = (
  field: IFlatCustomField | undefined,
  change: AnswerChange,
  labels: Labels
) => {
  const text = (value: unknown) => {
    if (isBlank(value)) return undefined;
    // An "Other" text, or a question that no longer exists, is shown as it was stored.
    if (!field || change.key !== field.key) {
      return typeof value === 'string' || typeof value === 'number'
        ? String(value)
        : JSON.stringify(value);
    }
    return valueText(field, value, undefined, labels);
  };

  return { old: text(change.old), new: text(change.new) };
};
