import React from 'react';

import { ideaData } from 'api/ideas/__mocks__/_mockServer';
import { IIdeaData } from 'api/ideas/types';

import { render, screen, userEvent } from 'utils/testUtils/rtl';

import ResponsePanel from './ResponsePanel';

let mockResponse: IIdeaData;

jest.mock('api/ideas/useIdeaById', () => () => ({
  data: { data: mockResponse },
  isPlaceholderData: false,
}));

jest.mock('../InputManager/SidePanel/AutoTagsProperty', () => () => null);
jest.mock('../InputManager/SidePanel/LikelySpamBanner', () => () => null);
jest.mock('../InputManager/SidePanel/TagsProperty', () => () => null);
jest.mock('./AnswerHistory', () => () => null);
jest.mock('./ResponseAnswers', () => () => null);
jest.mock('./ResponseAnswerForm', () => () => <div>Answer form</div>);

const responseWith = (answersEditable: boolean): IIdeaData => ({
  ...ideaData[0],
  attributes: { ...ideaData[0].attributes, answers_editable: answersEditable },
});

const renderPanel = () =>
  render(
    <ResponsePanel
      responseId={mockResponse.id}
      questions={[]}
      context="Survey"
      navigation={undefined}
      onClose={jest.fn()}
      onDelete={jest.fn()}
      onRestore={jest.fn()}
    />
  );

describe('ResponsePanel', () => {
  it('opens the answer form of a response from another channel', async () => {
    mockResponse = responseWith(true);
    renderPanel();

    await userEvent.click(screen.getByRole('button', { name: 'Edit answers' }));

    expect(screen.getByText('Answer form')).toBeInTheDocument();
  });

  it('does not let managers edit an online response, and says why', async () => {
    mockResponse = responseWith(false);
    renderPanel();

    const editButton = screen.getByRole('button', { name: 'Edit answers' });
    expect(editButton).toHaveAttribute('aria-disabled', 'true');

    // The reason shows in the tooltip of the focused button.
    for (let i = 0; i < 10 && document.activeElement !== editButton; i++) {
      await userEvent.tab();
    }
    expect(
      await screen.findByText(/Online responses can't be edited/)
    ).toBeInTheDocument();

    await userEvent.click(editButton);
    expect(screen.queryByText('Answer form')).not.toBeInTheDocument();
  });
});
