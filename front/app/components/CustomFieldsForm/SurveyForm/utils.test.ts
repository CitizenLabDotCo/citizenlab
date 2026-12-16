import { makeCustomField } from 'utils/testUtils/customFields';

import { parseAnswerParams } from './utils';

const scale = makeCustomField({
  id: 'scale-id',
  key: 'scale',
  input_type: 'sentiment_linear_scale',
});
const text = makeCustomField({
  id: 'text-id',
  key: 'text',
  input_type: 'text',
});
const customFields = [scale, text];

describe('parseAnswerParams', () => {
  it('returns the question and its answer', () => {
    expect(parseAnswerParams(customFields, 'scale-id', '4')).toEqual({
      field: scale,
      value: 4,
    });
  });

  it.each([
    ['no parameters', undefined, undefined],
    ['a question the survey does not have', 'other-id', '4'],
    ['a question that is not a face scale', 'text-id', '4'],
    ['a value below the scale', 'scale-id', '0'],
    ['a value above the scale', 'scale-id', '6'],
    ['a value between two faces', 'scale-id', '2.5'],
    ['a value that is not a number', 'scale-id', 'abc'],
    ['no value', 'scale-id', undefined],
  ])('returns nothing for %s', (_case, fieldId, value) => {
    expect(parseAnswerParams(customFields, fieldId, value)).toBeUndefined();
  });

  it('returns nothing while the questions are loading', () => {
    expect(parseAnswerParams(undefined, 'scale-id', '4')).toBeUndefined();
  });
});
