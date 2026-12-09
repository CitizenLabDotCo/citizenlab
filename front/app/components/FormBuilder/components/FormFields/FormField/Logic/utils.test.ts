import { makeCustomField } from 'utils/testUtils/customFields';

import {
  getLinearOrRatingOptions,
  getTitleFromAnswerId,
  getTitleFromPageId,
} from './utils';

const select = makeCustomField({
  id: 'q',
  input_type: 'select',
  options: [
    { id: 'option-a', title_multiloc: { en: 'Option A' } },
    { id: 'option-b', title_multiloc: { en: 'Option B' } },
  ],
});

describe('getLinearOrRatingOptions', () => {
  it('lists the values from 1 to the maximum', () => {
    expect(getLinearOrRatingOptions(3)).toEqual([
      { key: 1, label: '1' },
      { key: 2, label: '2' },
      { key: 3, label: '3' },
    ]);
  });
});

describe('getTitleFromAnswerId', () => {
  it('returns scale values as text', () => {
    expect(getTitleFromAnswerId(select, 4, 'en')).toBe('4');
  });

  it('returns the label of a sentiment value, or the value without one', () => {
    const sentiment = makeCustomField({
      id: 's',
      input_type: 'sentiment_linear_scale',
      maximum: 5,
      linear_scale_label_1_multiloc: { en: 'Very bad' },
      linear_scale_label_2_multiloc: {},
    });

    expect(getTitleFromAnswerId(sentiment, 1, 'en')).toBe('Very bad');
    expect(getTitleFromAnswerId(sentiment, 2, 'en')).toBe('2');
  });

  it('returns the option title for an option id', () => {
    expect(getTitleFromAnswerId(select, 'option-a', 'en')).toBe('Option A');
    expect(getTitleFromAnswerId(select, 'option-b', 'en')).toBe('Option B');
  });

  it('returns nothing for catch-all conditions and missing options', () => {
    expect(
      getTitleFromAnswerId(select, 'any_other_answer', 'en')
    ).toBeUndefined();
    expect(getTitleFromAnswerId(select, 'deleted', 'en')).toBeUndefined();
    expect(getTitleFromAnswerId(select, undefined, 'en')).toBeUndefined();
  });

  it('returns nothing without a locale', () => {
    expect(getTitleFromAnswerId(select, 'option-a', null)).toBeUndefined();
  });
});

describe('getTitleFromPageId', () => {
  const fields = [
    makeCustomField({ id: 'page-1', input_type: 'page' }),
    makeCustomField({ id: 'page-2', input_type: 'page' }),
    makeCustomField({ id: 'page-end', key: 'form_end', input_type: 'page' }),
  ];
  const fieldNumbers = { 'page-1': 1, 'page-2': 2, 'page-end': 3 };
  const title = (pageId: string | undefined) =>
    getTitleFromPageId({
      pageId,
      fieldNumbers,
      formCustomFields: fields,
      pageMessage: 'Page',
      lastPageMessage: 'Last page',
      pageNotInFormMessage: 'Page no longer exists',
    });

  it('names the page by its number', () => {
    expect(title('page-2')).toBe('Page 2');
  });

  it('names the last field the last page', () => {
    expect(title('page-end')).toBe('Last page');
  });

  it('returns nothing without a page id', () => {
    expect(title(undefined)).toBeUndefined();
  });

  it('says that a page that is not in the form no longer exists', () => {
    expect(title('deleted-page')).toBe('Page no longer exists');
  });
});
