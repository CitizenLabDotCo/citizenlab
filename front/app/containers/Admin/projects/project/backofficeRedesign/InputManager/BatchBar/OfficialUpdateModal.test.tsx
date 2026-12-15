import React from 'react';

import { render, screen, userEvent } from 'utils/testUtils/rtl';

import OfficialUpdateModal, {
  EMPTY_UPDATE_DRAFT,
  OfficialUpdateDraft,
} from './OfficialUpdateModal';

jest.mock('hooks/useAppConfigurationLocales', () => () => ['en']);

const renderModal = (draft: OfficialUpdateDraft) => {
  const onDraftChange = jest.fn();
  const onSend = jest.fn();
  render(
    <OfficialUpdateModal
      inputTerm="idea"
      count={2}
      isOpen
      onOpenChange={jest.fn()}
      draft={draft}
      onDraftChange={onDraftChange}
      onSend={onSend}
    />
  );
  return { onDraftChange, onSend };
};

describe('OfficialUpdateModal', () => {
  it('keeps an empty update from being sent', () => {
    renderModal(EMPTY_UPDATE_DRAFT);

    expect(screen.getByRole('button', { name: 'Send' })).toBeDisabled();
  });

  it('sends a new update with a new request id', async () => {
    const { onSend, onDraftChange } = renderModal({
      body: { en: 'Thanks' },
      author: { en: 'The city' },
    });

    await userEvent.click(screen.getByRole('button', { name: 'Send' }));

    const requestId = onSend.mock.calls[0][2];
    expect(onSend).toHaveBeenCalledWith(
      { en: 'Thanks' },
      { en: 'The city' },
      expect.any(String)
    );
    expect(onDraftChange).toHaveBeenCalledWith({
      body: { en: 'Thanks' },
      author: { en: 'The city' },
      requestId,
    });
  });

  it('repeats a sent update with its request id, until it is edited', async () => {
    const { onSend, onDraftChange } = renderModal({
      requestId: 'batch-id',
      body: { en: 'Thanks' },
      author: { en: 'The city' },
    });

    await userEvent.click(screen.getByRole('button', { name: 'Send' }));
    expect(onSend).toHaveBeenCalledWith(
      { en: 'Thanks' },
      { en: 'The city' },
      'batch-id'
    );

    await userEvent.click(screen.getByRole('button', { name: 'Edit' }));
    expect(onDraftChange).toHaveBeenLastCalledWith({
      body: { en: 'Thanks' },
      author: { en: 'The city' },
    });
  });
});
