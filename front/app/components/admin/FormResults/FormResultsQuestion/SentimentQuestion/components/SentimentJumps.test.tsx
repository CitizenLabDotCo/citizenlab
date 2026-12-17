import React from 'react';

import { QuestionJump, ResultUngrouped } from 'api/survey_results/types';

import { render, screen } from 'utils/testUtils/rtl';

import SentimentJumps from './SentimentJumps';

const result = {
  inputType: 'sentiment_linear_scale',
  question: { en: 'How do you feel?' },
  description: {},
  customFieldId: 'mood',
  required: false,
  grouped: false,
  hidden: false,
  totalResponseCount: 3,
  questionResponseCount: 2,
  totalPickCount: 3,
  pageNumber: 1,
  questionNumber: 1,
  answers: [
    { answer: 1, count: 1 },
    { answer: 2, count: 1 },
    { answer: null, count: 1 },
  ],
  multilocs: {
    answer: {
      1: { title_multiloc: { en: '1 - Very bad' } },
      2: { title_multiloc: { en: '2 - Bad' } },
    },
  },
} as ResultUngrouped;

const jumps: QuestionJump[] = [
  {
    when: { all: [{ field: 'mood', op: 'one_of', value: [1] }] },
    goto: 'page-3',
    nextPageNumber: 3,
    numQuestionsSkipped: 2,
    ref: 'page-1:0',
  },
  {
    when: { all: [{ field: 'mood', op: 'absent' }] },
    goto: 'end',
    numQuestionsSkipped: 4,
    ref: 'page-1:1',
  },
];

const logicConfig = (questionJumps: QuestionJump[]) => ({
  toggleLogicIds: jest.fn(),
  filterLogicIds: [],
  isLoading: false,
  questionJumps: () => questionJumps,
});

describe('SentimentJumps', () => {
  it('lists the answers that jump to another page', () => {
    render(<SentimentJumps result={result} logicConfig={logicConfig(jumps)} />);

    expect(screen.getByText('1 - Very bad')).toBeInTheDocument();
    expect(screen.getByText('No answer')).toBeInTheDocument();
    expect(screen.queryByText('2 - Bad')).not.toBeInTheDocument();
  });

  it('shows nothing when the question has no jumps', () => {
    render(<SentimentJumps result={result} logicConfig={logicConfig([])} />);

    expect(screen.queryByText('1 - Very bad')).not.toBeInTheDocument();
    expect(screen.queryByText('No answer')).not.toBeInTheDocument();
  });
});
