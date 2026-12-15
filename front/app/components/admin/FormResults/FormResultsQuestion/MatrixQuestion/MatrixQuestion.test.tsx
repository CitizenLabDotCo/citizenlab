import React from 'react';

import { QuestionJump, ResultUngrouped } from 'api/survey_results/types';

import { render, screen, within } from 'utils/testUtils/rtl';

import MatrixQuestion from '.';

const scaleAnswers = [1, 2, 3].map((answer) => ({
  answer,
  count: 1,
  percentage: 33,
}));

const result = {
  inputType: 'matrix_linear_scale',
  question: { en: 'Your street' },
  description: {},
  customFieldId: 'street',
  required: false,
  grouped: false,
  hidden: false,
  totalResponseCount: 3,
  questionResponseCount: 3,
  totalPickCount: 3,
  pageNumber: 1,
  questionNumber: 1,
  multilocs: {
    answer: {
      1: { title_multiloc: { en: '1 - Very poor' } },
      2: { title_multiloc: { en: '2' } },
      3: { title_multiloc: { en: '3 - Very good' } },
    },
  },
  linear_scales: {
    safety: {
      id: 'safety-id',
      question: { en: 'Safety' },
      questionResponseCount: 3,
      answers: scaleAnswers,
    },
    cleanliness: {
      id: 'cleanliness-id',
      question: { en: 'Cleanliness' },
      questionResponseCount: 3,
      answers: scaleAnswers,
    },
  },
} as unknown as ResultUngrouped;

const jumps: QuestionJump[] = [
  {
    when: { field: 'street', statement: 'safety-id', op: 'eq', value: 1 },
    goto: 'page-3',
    nextPageNumber: 3,
    numQuestionsSkipped: 1,
    ref: 'page-1:0',
  },
  {
    when: {
      field: 'street',
      statement: 'cleanliness-id',
      op: 'none_of',
      value: [3],
    },
    goto: 'end',
    numQuestionsSkipped: 4,
    ref: 'page-1:1',
  },
  {
    when: { field: 'street', statement: 'safety-id', op: 'absent' },
    goto: 'page-4',
    nextPageNumber: 4,
    numQuestionsSkipped: 1,
    ref: 'page-1:2',
  },
];

const logicConfig = (questionJumps: QuestionJump[]) => ({
  toggleLogicIds: jest.fn(),
  filterLogicIds: [],
  isLoading: false,
  questionJumps: () => questionJumps,
});

// Per statement row: the answers that jump, and how many logic icons.
const rowJumps = () =>
  Array.from(document.querySelectorAll('tbody tr')).map((row) => ({
    labels: ['1 - Very poor', '2', 'No answer'].filter(
      (label) => within(row as HTMLElement).queryByText(label) !== null
    ),
    icons: within(row as HTMLElement).queryAllByRole('button').length,
  }));

describe('MatrixQuestion', () => {
  it('lists under each statement the answers that jump', () => {
    render(<MatrixQuestion result={result} logicConfig={logicConfig(jumps)} />);

    expect(rowJumps()).toEqual([
      { labels: ['1 - Very poor', 'No answer'], icons: 2 },
      { labels: ['1 - Very poor', '2'], icons: 2 },
    ]);
  });

  it('shows no jumps without logic', () => {
    render(<MatrixQuestion result={result} />);

    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });
});
