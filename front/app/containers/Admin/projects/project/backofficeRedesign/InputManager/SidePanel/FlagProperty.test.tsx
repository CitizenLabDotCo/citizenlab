import React from 'react';

import { ideaData } from 'api/ideas/__mocks__/_mockServer';
import { IIdeaData } from 'api/ideas/types';

import { render, screen, userEvent } from 'utils/testUtils/rtl';

import FlagProperty from './FlagProperty';

const mockDeleteIdea = jest.fn();

jest.mock('api/ideas/useDeleteIdea', () => () => ({
  mutate: mockDeleteIdea,
  isPending: false,
}));
jest.mock('api/spam_checks/useDismissSpam', () => () => ({
  mutate: jest.fn(),
  isPending: false,
}));
jest.mock('../useInputTermLabels', () => () => ({ inputTerm: 'idea' }));

const duplicate: IIdeaData = {
  ...ideaData[0],
  attributes: {
    ...ideaData[0].attributes,
    likely_spam: true,
    spam_reasons: ['duplicate'],
  },
};

describe('FlagProperty', () => {
  beforeEach(() => {
    mockDeleteIdea.mockReset();
  });

  it('deletes a duplicate as soon as the delete is confirmed', async () => {
    const user = userEvent.setup();
    const onDeleted = jest.fn();
    mockDeleteIdea.mockImplementation((_id, { onSuccess }) => onSuccess());

    render(<FlagProperty idea={duplicate} onDeleted={onDeleted} />);

    await user.click(screen.getByRole('button', { name: 'Delete duplicate' }));
    expect(mockDeleteIdea).not.toHaveBeenCalled();

    await user.click(screen.getByRole('button', { name: 'Confirm' }));

    expect(mockDeleteIdea).toHaveBeenCalledTimes(1);
    expect(mockDeleteIdea.mock.calls[0][0]).toBe(duplicate.id);
    expect(onDeleted).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
  });

  it("leaves a survey response's delete to the caller's dialog", async () => {
    const user = userEvent.setup();
    const onDeleteDuplicate = jest.fn();

    render(
      <FlagProperty idea={duplicate} onDeleteDuplicate={onDeleteDuplicate} />
    );

    await user.click(screen.getByRole('button', { name: 'Delete duplicate' }));

    expect(onDeleteDuplicate).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
    expect(mockDeleteIdea).not.toHaveBeenCalled();
  });
});
