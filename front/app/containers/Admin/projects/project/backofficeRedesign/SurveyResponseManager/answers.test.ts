import { IFlatCustomField } from 'api/custom_fields/types';
import { ideaData } from 'api/ideas/__mocks__/_mockServer';
import { IIdeaData } from 'api/ideas/types';

import {
  answerText,
  columnQuestions,
  fileAnswer,
  fileKind,
  followUpText,
  initialColumns,
  panelQuestions,
} from './answers';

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
    { key: 'other', title_multiloc: { en: 'Other' }, other: true },
  ],
});

describe('answerText', () => {
  it('names the chosen options, with the text given for "other"', () => {
    const multi = field('colours', 'multiselect', { options: colour.options });

    expect(answerText(colour, response({ colour: 'red' }), labels)).toBe('Red');
    expect(
      answerText(
        multi,
        response({ colours: ['red', 'other'], colours_other: 'Teal' }),
        labels
      )
    ).toBe('Red, Other: Teal');
  });

  it('shows scales, numbers and text as given', () => {
    expect(
      answerText(field('score', 'linear_scale'), response({ score: 4 }), labels)
    ).toBe('4');
    expect(
      answerText(field('wish', 'text'), response({ wish: 'Trees' }), labels)
    ).toBe('Trees');
  });

  it('answers a checkbox with yes or no', () => {
    const agree = field('agree', 'checkbox');

    expect(answerText(agree, response({ agree: true }), labels)).toBe('Yes');
    expect(answerText(agree, response({ agree: false }), labels)).toBe('No');
  });

  it('lists the score of each matrix statement', () => {
    const matrix = field('matrix', 'matrix_linear_scale', {
      matrix_statements: [
        { id: '1', key: 'parks', title_multiloc: { en: 'Parks' } },
        { id: '2', key: 'roads', title_multiloc: { en: 'Roads' } },
      ],
    });

    expect(
      answerText(matrix, response({ matrix: { parks: 5, roads: 2 } }), labels)
    ).toBe('Parks: 5; Roads: 2');
  });

  it('is undefined for unanswered questions', () => {
    expect(answerText(colour, response({}), labels)).toBeUndefined();
    expect(
      answerText(colour, response({ colour: '' }), labels)
    ).toBeUndefined();
    expect(
      answerText(
        field('colours', 'multiselect'),
        response({ colours: [] }),
        labels
      )
    ).toBeUndefined();
  });
});

describe('followUpText', () => {
  it('reads the text given after the main answer', () => {
    const mood = field('mood', 'sentiment_linear_scale');

    expect(followUpText(mood, response({ mood_follow_up: 'Busy' }))).toBe(
      'Busy'
    );
    expect(followUpText(mood, response({}))).toBeUndefined();
  });
});

describe('question lists', () => {
  const fields = [
    field('page', 'page'),
    colour,
    field('story', 'multiline_text'),
    field('score', 'rating'),
    field('hidden', 'text', { enabled: false }),
    field('where', 'point'),
    field('wish', 'text'),
    field('age', 'number'),
    field('photo', 'file_upload'),
  ];

  it('offers the answers that read in two lines as columns and shows them', () => {
    expect(columnQuestions(fields).map(({ key }) => key)).toEqual([
      'colour',
      'story',
      'score',
      'wish',
      'age',
      'photo',
    ]);
    expect(initialColumns(fields)).toEqual([
      'colour',
      'story',
      'score',
      'wish',
      'age',
      'photo',
    ]);
  });

  it('shows the first ten answers', () => {
    const many = Array.from({ length: 12 }, (_, index) =>
      field(`q${index}`, 'text')
    );
    expect(initialColumns(many)).toEqual(
      many.slice(0, 10).map(({ key }) => key)
    );
  });

  it('shows the text and file answers in the panel', () => {
    expect(panelQuestions(fields).map(({ key }) => key)).toEqual([
      'colour',
      'story',
      'score',
      'wish',
      'age',
      'photo',
    ]);
  });
});

describe('file answers', () => {
  const photo = field('photo', 'file_upload');
  const plan = field('plan', 'shapefile_upload');
  const uploaded = { id: 'file-1', name: 'Pothole.JPG' };

  it('finds the uploaded file and names it', () => {
    const withPhoto = response({ photo: uploaded });

    expect(fileAnswer(photo, withPhoto)).toEqual(uploaded);
    expect(answerText(photo, withPhoto, labels)).toBe('Pothole.JPG');
    expect(fileAnswer(plan, response({ plan: uploaded }))).toEqual(uploaded);
  });

  it('has no file when none was uploaded or the question takes none', () => {
    expect(fileAnswer(photo, response({}))).toBeUndefined();
    expect(fileAnswer(photo, response({ photo: null }))).toBeUndefined();
    expect(answerText(photo, response({}), labels)).toBeUndefined();
    expect(fileAnswer(colour, response({ colour: uploaded }))).toBeUndefined();
  });

  it('shows images as pictures and opens PDFs, whatever the case', () => {
    expect(fileKind('Pothole.JPG')).toBe('image');
    expect(fileKind('street.webp')).toBe('image');
    expect(fileKind('plan.Pdf')).toBe('pdf');
    expect(fileKind('budget.xlsx')).toBe('other');
    expect(fileKind('areas.zip')).toBe('other');
    expect(fileKind('README')).toBe('other');
  });
});
