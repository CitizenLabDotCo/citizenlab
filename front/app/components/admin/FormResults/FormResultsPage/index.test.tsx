import React from 'react';

import { ResultUngrouped } from 'api/survey_results/types';

import { render, screen, userEvent } from 'utils/testUtils/rtl';

import FormResultsPage from '.';

const pageResult = (
  attributes: Partial<Omit<ResultUngrouped, 'grouped'>> = {}
): ResultUngrouped => ({
  inputType: 'page',
  grouped: false,
  question: { en: 'Blue page' },
  description: {},
  customFieldId: 'page-2',
  required: false,
  hidden: false,
  totalResponseCount: 4,
  totalPickCount: 0,
  questionResponseCount: 4,
  questionNumber: 0,
  pageNumber: 2,
  logic: {},
  ...attributes,
});

const logicConfig = {
  toggleLogicIds: jest.fn(),
  filterLogicIds: [],
  isLoading: false,
};

describe('FormResultsPage', () => {
  it('marks a page that is shown for some answers, and explains why on hover', async () => {
    render(
      <FormResultsPage
        result={pageResult({ shownForSomeAnswers: true })}
        totalSubmissions={10}
        logicConfig={logicConfig}
      />
    );

    await userEvent.hover(screen.getByText('Shown for some answers'));

    expect(
      await screen.findByText(/met the condition of this page/)
    ).toBeInTheDocument();
  });

  it('does not mark a page that everyone is shown', () => {
    render(
      <FormResultsPage
        result={pageResult()}
        totalSubmissions={4}
        logicConfig={logicConfig}
      />
    );

    expect(
      screen.queryByText('Shown for some answers')
    ).not.toBeInTheDocument();
  });
});
