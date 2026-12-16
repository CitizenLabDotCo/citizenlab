import { makeCustomField } from 'utils/testUtils/customFields';

import { getWidgetQuestions } from './utils';

const page = (id: string) => makeCustomField({ id, input_type: 'page' });

const faceScale = (id: string) =>
  makeCustomField({ id, input_type: 'sentiment_linear_scale' });

describe('getWidgetQuestions', () => {
  it("returns the first page's face scale questions that are always visible", () => {
    const first = faceScale('first');
    const second = faceScale('second');
    const conditional = makeCustomField({
      id: 'conditional',
      input_type: 'sentiment_linear_scale',
      logic: { display: { all: [{ field: 'first', op: 'present' }] } },
    });

    const questions = getWidgetQuestions([
      page('page-1'),
      first,
      conditional,
      makeCustomField({ id: 'text', input_type: 'text' }),
      second,
      page('page-2'),
      faceScale('on-a-later-page'),
    ]);

    expect(questions).toEqual([first, second]);
  });

  it('returns nothing for a survey without fields', () => {
    expect(getWidgetQuestions([])).toEqual([]);
  });
});
