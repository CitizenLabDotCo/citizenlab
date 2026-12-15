import React from 'react';

import { ResultUngrouped } from 'api/survey_results/types';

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
  logic: {
    answer: {
      0: { id: 'age_rule_0', op: 'lt', value: 18, nextPageNumber: 3 },
      1: { id: 'age_rule_1', op: 'gte', value: 64.5, nextPageNumber: 999 },
      2: { id: 'age_rule_2', op: 'absent', nextPageNumber: 4 },
    },
  },
} as ResultUngrouped;

const logicConfig = {
  toggleLogicIds: jest.fn(),
  filterLogicIds: [],
  isLoading: false,
};

describe('NumberJumps', () => {
  it('lists each rule of the question in order', () => {
    render(<NumberJumps result={result} logicConfig={logicConfig} />);

    expect(
      screen
        .getAllByText(/Less than|At least|No answer/)
        .map((el) => el.textContent)
    ).toEqual(['Less than 18', 'At least 64.5', 'No answer']);
  });

  it('shows nothing when the question has no jumps', () => {
    render(
      <NumberJumps
        result={{ ...result, logic: {} }}
        logicConfig={logicConfig}
      />
    );

    expect(screen.queryByText('Less than 18')).not.toBeInTheDocument();
  });
});
