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

const onlineResponse: IIdeaData = {
  ...ideaData[0],
  attributes: { ...ideaData[0].attributes, channel: 'online' },
};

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
  it('opens the answer form of a response submitted online', async () => {
    mockResponse = onlineResponse;
    renderPanel();

    const editButton = screen.getByRole('button', { name: 'Edit answers' });
    expect(editButton).not.toHaveAttribute('aria-disabled', 'true');

    await userEvent.click(editButton);

    expect(screen.getByText('Answer form')).toBeInTheDocument();
  });
});
