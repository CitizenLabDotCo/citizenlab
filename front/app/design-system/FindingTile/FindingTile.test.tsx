import React from 'react';

import { render, screen, userEvent } from 'utils/testUtils/rtl';

import FindingTile from '.';

const renderTile = (props: { isSummarizing?: boolean } = {}) => {
  const onPress = jest.fn();
  const onSummarize = jest.fn();
  render(
    <FindingTile
      basis="Based on 12 ideas"
      onPress={onPress}
      summarizeLabel="Summarize in the chat"
      onSummarize={onSummarize}
      {...props}
    >
      Ideas about Cycling come 57% more often from people who answered Old Town
      to Place of residence than average.
    </FindingTile>
  );
  return { onPress, onSummarize };
};

describe('FindingTile', () => {
  it('opens the finding', async () => {
    const { onPress, onSummarize } = renderTile();

    await userEvent.click(screen.getByText('Based on 12 ideas'));
    expect(onPress).toHaveBeenCalled();
    expect(onSummarize).not.toHaveBeenCalled();
  });

  it('summarizes the finding without opening it', async () => {
    const { onPress, onSummarize } = renderTile();

    await userEvent.click(
      screen.getByRole('button', { name: 'Summarize in the chat' })
    );
    expect(onSummarize).toHaveBeenCalled();
    expect(onPress).not.toHaveBeenCalled();
  });

  it('does not summarize twice', () => {
    renderTile({ isSummarizing: true });

    expect(
      screen.getByRole('button', { name: 'Summarize in the chat' })
    ).toBeDisabled();
  });
});
