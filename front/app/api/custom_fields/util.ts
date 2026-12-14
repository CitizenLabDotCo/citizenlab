import { ICustomFieldInputType } from './types';

// The types AnswerValue can show
const PUBLIC_ANSWER_INPUT_TYPES: ICustomFieldInputType[] = [
  'text',
  'multiline_text',
  'select',
  'multiselect',
  'linear_scale',
  'number',
  'sentiment_linear_scale',
  'rating',
  'multiselect_image',
  'matrix_linear_scale',
  'ranking',
];

export const supportsPublicAnswers = (inputType: ICustomFieldInputType) =>
  PUBLIC_ANSWER_INPUT_TYPES.includes(inputType);

const ANSWER_FILTER_INPUT_TYPES: ICustomFieldInputType[] = [
  'select',
  'multiselect',
];

export const supportsAnswerFilter = (inputType: ICustomFieldInputType) =>
  ANSWER_FILTER_INPUT_TYPES.includes(inputType);
