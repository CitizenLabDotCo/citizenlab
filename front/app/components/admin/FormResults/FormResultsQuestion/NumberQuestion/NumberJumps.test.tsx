import React from 'react';

import { QuestionJump, ResultUngrouped } from 'api/survey_results/types';

import { render, screen } from 'utils/testUtils/rtl';

import NumberJumps from './NumberJumps';

const result = {
  inputType: 'number',
  question: { en: 'How old are you?' },
  description: {},
  customFieldId: 'age',
  required: false,
  grouped: false,
  hidden: false,
  totalResponseCount: 3,
  questionResponseCount: 2,
  totalPickCount: 3,
  pageNumber: 1,
  questionNumber: 1,
  numberResponses: [{ answer: 12 }, { answer: 70 }],
} as ResultUngrouped;

const jumps: QuestionJump[] = [
  {
    when: { all: [{ field: 'age', op: 'lt', value: 18 }] },
    goto: 'page-3',
    nextPageNumber: 3,
    numQuestionsSkipped: 1,
    ref: 'page-1:0',
  },
  {
    when: { all: [{ field: 'age', op: 'gte', value: 64.5 }] },
    goto: 'end',
    numQuestionsSkipped: 4,
    ref: 'page-1:1',
  },
  {
    when: { all: [{ field: 'age', op: 'absent' }] },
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

describe('NumberJumps', () => {
  it('lists each rule of the question in order', () => {
    render(<NumberJumps result={result} logicConfig={logicConfig(jumps)} />);

    expect(
      screen
        .getAllByText(/Less than|At least|No answer/)
        .map((el) => el.textContent)
    ).toEqual(['Less than 18', 'At least 64.5', 'No answer']);
  });

  it('shows nothing when the question has no jumps', () => {
    render(<NumberJumps result={result} logicConfig={logicConfig([])} />);

    expect(screen.queryByText('Less than 18')).not.toBeInTheDocument();
  });
});
