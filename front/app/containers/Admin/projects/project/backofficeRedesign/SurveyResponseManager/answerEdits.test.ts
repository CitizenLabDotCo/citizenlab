import { IFlatCustomField } from 'api/custom_fields/types';
import { ideaData } from 'api/ideas/__mocks__/_mockServer';
import { IIdeaData } from 'api/ideas/types';

import {
  changeText,
  changedAnswers,
  choosesOther,
  draftOf,
  isEditable,
  newResponseAnswers,
  questionOf,
  withAnswer,
} from './answerEdits';

const labels = {
  localize: (multiloc: Record<string, string> | null | undefined) =>
    multiloc?.en ?? '',
  yes: 'Yes',
  no: 'No',
};

const field = (
  key: string,
  input_type: IFlatCustomField['input_type'],
  extra: Partial<IFlatCustomField> = {}
): IFlatCustomField => ({
  id: key,
  type: 'custom_field',
  key,
  input_type,
  title_multiloc: { en: `Question ${key}` },
  description_multiloc: {},
  logic: {},
  required: false,
  answers_visible_to: 'moderators',
  show_as_filter: false,
  enabled: true,
  ordering: 0,
  created_at: '2026-01-01T00:00:00Z',
  updated_at: '2026-01-01T00:00:00Z',
  ...extra,
});

const response = (answers: Record<string, unknown>): IIdeaData => ({
  ...ideaData[0],
  attributes: { ...ideaData[0].attributes, ...answers },
});

const colour = field('colour', 'select', {
  options: [
    { key: 'red', title_multiloc: { en: 'Red' } },
    { key: 'blue', title_multiloc: { en: 'Blue' } },
    { key: 'other', title_multiloc: { en: 'Other' }, other: true },
  ],
});
const pets = field('pets', 'multiselect', {
  options: [
    { key: 'cat', title_multiloc: { en: 'Cat' } },
    { key: 'dog', title_multiloc: { en: 'Dog' } },
  ],
});
const score = field('score', 'linear_scale', { maximum: 5 });
const remark = field('remark', 'multiline_text');
const location = field('location', 'point');
const fields = [colour, pets, score, remark, location];

const stored = response({
  colour: 'other',
  colour_other: 'Teal',
  pets: ['cat', 'dog'],
  score: 3,
  location: { type: 'Point', coordinates: [4, 50] },
});

describe('isEditable', () => {
  it('allows choice, scale and text questions only', () => {
    expect(fields.filter(isEditable).map((f) => f.key)).toEqual([
      'colour',
      'pets',
      'score',
      'remark',
    ]);
  });
});

describe('draftOf', () => {
  it('takes the editable answers, with the Other text, and leaves out blanks', () => {
    expect(draftOf(fields, stored)).toEqual({
      colour: 'other',
      colour_other: 'Teal',
      pets: ['cat', 'dog'],
      score: 3,
    });
  });
});

describe('changedAnswers', () => {
  const draft = draftOf(fields, stored);

  it('is empty when nothing changed, whatever the order of multiple choices', () => {
    expect(
      changedAnswers(fields, stored, { ...draft, pets: ['dog', 'cat'] })
    ).toEqual({});
  });

  it('sends only the changed answers', () => {
    expect(
      changedAnswers(fields, stored, {
        ...draft,
        score: 5,
        remark: 'Too loud at night',
      })
    ).toEqual({ score: 5, remark: 'Too loud at night' });
  });

  it('sends null for a cleared answer', () => {
    expect(
      changedAnswers(fields, stored, withAnswer(draft, 'pets', []))
    ).toEqual({ pets: null });
  });

  it('clears the Other text when Other is no longer chosen', () => {
    expect(
      changedAnswers(fields, stored, { ...draft, colour: 'blue' })
    ).toEqual({ colour: 'blue', colour_other: null });
  });

  it('sends a new Other text', () => {
    expect(
      changedAnswers(fields, stored, { ...draft, colour_other: 'Navy' })
    ).toEqual({ colour_other: 'Navy' });
  });
});

describe('newResponseAnswers', () => {
  it('sends the answered questions only, leaving required ones empty if unanswered', () => {
    const required = field('age', 'text', { required: true });

    expect(
      newResponseAnswers([...fields, required], {
        colour: 'red',
        score: 4,
        remark: '',
      })
    ).toEqual({ colour: 'red', score: 4 });
  });

  it('keeps the Other text only while Other is chosen', () => {
    expect(
      newResponseAnswers(fields, { colour: 'other', colour_other: 'Teal' })
    ).toEqual({ colour: 'other', colour_other: 'Teal' });
    expect(
      newResponseAnswers(fields, { colour: 'blue', colour_other: 'Teal' })
    ).toEqual({ colour: 'blue' });
  });

  it('leaves out questions that cannot be typed in', () => {
    expect(
      newResponseAnswers(fields, {
        pets: ['cat'],
        location: { type: 'Point', coordinates: [4, 50] },
      })
    ).toEqual({ pets: ['cat'] });
  });
});

describe('withAnswer', () => {
  it('sets an answer, and removes it when blank', () => {
    expect(withAnswer({ score: 3 }, 'remark', 'Hi')).toEqual({
      score: 3,
      remark: 'Hi',
    });
    expect(withAnswer({ score: 3, remark: 'Hi' }, 'remark', '')).toEqual({
      score: 3,
    });
  });
});

describe('choosesOther', () => {
  it('is true when the Other option is among the answers', () => {
    expect(choosesOther(colour, { colour: 'other' })).toBe(true);
    expect(choosesOther(colour, { colour: 'red' })).toBe(false);
    expect(choosesOther(pets, { pets: ['cat'] })).toBe(false);
  });
});

describe('questionOf and changeText', () => {
  it('shows option labels for a choice question', () => {
    const change = { key: 'colour', old: 'red', new: 'blue' };
    expect(changeText(questionOf(fields, 'colour'), change, labels)).toEqual({
      old: 'Red',
      new: 'Blue',
    });
  });

  it('shows the Other text under its question', () => {
    const change = { key: 'colour_other', old: 'Teal', new: null };
    expect(questionOf(fields, 'colour_other')).toBe(colour);
    expect(changeText(colour, change, labels)).toEqual({
      old: 'Teal',
      new: undefined,
    });
  });

  it('shows a multiple choice and a scale value as text', () => {
    expect(
      changeText(
        pets,
        { key: 'pets', old: ['cat'], new: ['cat', 'dog'] },
        labels
      )
    ).toEqual({ old: 'Cat', new: 'Cat, Dog' });
    expect(changeText(score, { key: 'score', old: 2, new: 4 }, labels)).toEqual(
      { old: '2', new: '4' }
    );
  });
});
