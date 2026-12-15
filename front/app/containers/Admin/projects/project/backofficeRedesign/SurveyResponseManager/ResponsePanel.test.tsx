import React from 'react';

import { ideaData } from 'api/ideas/__mocks__/_mockServer';
import { IIdeaData, SpamReason } from 'api/ideas/types';

import { render, screen, userEvent } from 'utils/testUtils/rtl';

import ResponsePanel from './ResponsePanel';

let mockResponse: IIdeaData;

jest.mock('api/ideas/useIdeaById', () => () => ({
  data: { data: mockResponse },
  isPlaceholderData: false,
}));

const mockDismissSpam = jest.fn();
jest.mock('api/spam_checks/useDismissSpam', () => () => ({
  mutate: mockDismissSpam,
  isPending: false,
}));

jest.mock('../InputManager/SidePanel/AutoTagsProperty', () => () => null);
jest.mock('./AnswerHistory', () => () => null);
jest.mock('./ResponseAnswers', () => () => null);
jest.mock('./ResponseAnswerForm', () => () => <div>Answer form</div>);

const onlineResponse: IIdeaData = {
  ...ideaData[0],
  attributes: { ...ideaData[0].attributes, channel: 'online' },
};

const renderPanel = (onDelete = jest.fn(), isDeleting = false) =>
  render(
    <ResponsePanel
      responseId={mockResponse.id}
      phaseId="phase"
      questions={[]}
      context="Survey"
      navigation={undefined}
      onClose={jest.fn()}
      onDelete={onDelete}
      isDeleting={isDeleting}
    />
  );

const flagged = (spamReasons: SpamReason[]): IIdeaData => ({
  ...onlineResponse,
  attributes: {
    ...onlineResponse.attributes,
    likely_spam: true,
    spam_reasons: spamReasons,
  },
});

describe('ResponsePanel', () => {
  it('opens the answer form of a response submitted online', async () => {
    mockResponse = onlineResponse;
    renderPanel();

    const editButton = screen.getByRole('button', { name: 'Edit answers' });
    expect(editButton).not.toHaveAttribute('aria-disabled', 'true');

    await userEvent.click(editButton);

    expect(screen.getByText('Answer form')).toBeInTheDocument();
  });

  it('shows a likely spam response as a flag, which can be marked as not a problem', async () => {
    mockResponse = flagged(['gibberish']);
    renderPanel();

    expect(screen.getByText('Flag')).toBeInTheDocument();
    expect(screen.getByText('Likely spam')).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();

    await userEvent.click(
      screen.getByRole('button', { name: 'Not a problem' })
    );

    expect(mockDismissSpam).toHaveBeenCalledWith([mockResponse.id]);
  });

  it('deletes a duplicate response once the delete dialog is confirmed', async () => {
    const onDelete = jest.fn();
    mockResponse = flagged(['duplicate']);
    renderPanel(onDelete);

    await userEvent.click(
      screen.getByRole('button', { name: 'Delete duplicate' })
    );
    expect(screen.getByRole('alertdialog')).toHaveTextContent(
      'This cannot be undone.'
    );
    await userEvent.click(screen.getByRole('button', { name: /Delete/ }));

    expect(onDelete).toHaveBeenCalledWith(mockResponse.id);
  });

  it('keeps the delete and Delete duplicate off while another delete runs', async () => {
    const onDelete = jest.fn();
    mockResponse = flagged(['duplicate']);
    renderPanel(onDelete, true);

    const deleteButton = screen.getByRole('button', { name: 'Delete' });
    const duplicateButton = screen.getByRole('button', {
      name: 'Delete duplicate',
    });
    expect(deleteButton).toHaveAttribute('aria-disabled', 'true');
    expect(duplicateButton).toHaveAttribute('aria-disabled', 'true');

    await userEvent.click(deleteButton);
    await userEvent.click(duplicateButton);

    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
    expect(onDelete).not.toHaveBeenCalled();
  });
});
