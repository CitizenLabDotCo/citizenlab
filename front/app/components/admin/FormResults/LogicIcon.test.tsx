import React from 'react';

import { fireEvent, render, screen, userEvent } from 'utils/testUtils/rtl';

import LogicIcon from './LogicIcon';

const logicConfig = (toggleLogicIds = jest.fn()) => ({
  toggleLogicIds,
  filterLogicIds: [],
  isLoading: false,
  questionJumps: () => [],
});

describe('LogicIcon', () => {
  it('toggles the logic filter of the answer when clicked', () => {
    const toggleLogicIds = jest.fn();
    render(
      <LogicIcon
        logicConfig={logicConfig(toggleLogicIds)}
        logicFilterId="rule-1"
        fieldLogic={{
          goto: 'page-3',
          nextPageNumber: 3,
          numQuestionsSkipped: 2,
        }}
        type="option"
      />
    );

    fireEvent.click(screen.getByRole('button'));

    expect(toggleLogicIds).toHaveBeenCalledWith('rule-1');
  });

  it('shows the skipped page and question count on hover', async () => {
    render(
      <LogicIcon
        logicConfig={logicConfig()}
        logicFilterId="rule-1"
        fieldLogic={{
          goto: 'page-3',
          nextPageNumber: 3,
          numQuestionsSkipped: 2,
        }}
        type="option"
      />
    );

    await userEvent.hover(screen.getByRole('button'));

    expect(
      await screen.findByText(/skips all pages until page 3 \(2 questions/)
    ).toBeInTheDocument();
  });

  it.each([
    ['page', /Logic on this page skips to the survey end \(4 questions/],
    [
      'option',
      /selects this answer logic skips to the survey end \(4 questions/,
    ],
    ['rule', /matches this rule, logic skips to the survey end \(4 questions/],
  ] as const)(
    'says a %s that goes to the end skips to the survey end',
    async (type, text) => {
      render(
        <LogicIcon
          logicConfig={logicConfig()}
          logicFilterId="rule-1"
          fieldLogic={{ goto: 'end', numQuestionsSkipped: 4 }}
          type={type}
        />
      );

      await userEvent.hover(screen.getByRole('button'));

      expect(await screen.findByText(text)).toBeInTheDocument();
    }
  );

  it.each([
    [
      'there is no logic filter id',
      null,
      { goto: 'page-3', nextPageNumber: 3, numQuestionsSkipped: 0 },
    ],
    ['the answer has no logic', 'rule-1', undefined],
  ])('renders nothing when %s', (_, logicFilterId, fieldLogic) => {
    render(
      <LogicIcon
        logicConfig={logicConfig()}
        logicFilterId={logicFilterId}
        fieldLogic={fieldLogic}
        type="option"
      />
    );

    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  it('renders nothing without a logic config', () => {
    render(
      <LogicIcon
        logicFilterId="rule-1"
        fieldLogic={{
          goto: 'page-3',
          nextPageNumber: 3,
          numQuestionsSkipped: 0,
        }}
        type="option"
      />
    );

    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });
});
