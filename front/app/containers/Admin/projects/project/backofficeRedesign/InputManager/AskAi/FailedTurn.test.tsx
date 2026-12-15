import React from 'react';

import { fireEvent, render, screen } from 'utils/testUtils/rtl';

import { isRefusal } from './errorCode';
import FailedTurn from './FailedTurn';

describe('FailedTurn', () => {
  it('keeps the question that failed in the thread, with Try again', () => {
    const onRetry = jest.fn();
    render(
      <FailedTurn
        question="What do people ask the city to do?"
        contextNote="All 124 ideas added to context"
        nouns="ideas"
        isConnectionLost={false}
        onRetry={onRetry}
      />
    );

    expect(
      screen.getByText('What do people ask the city to do?')
    ).toBeInTheDocument();
    expect(
      screen.getByText('All 124 ideas added to context')
    ).toBeInTheDocument();
    expect(
      screen.getByText('The answer could not be made. Nothing was changed.')
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(onRetry).toHaveBeenCalled();
  });

  it('says only why, when an answer failed to be made again', () => {
    render(
      <FailedTurn
        question={undefined}
        contextNote={undefined}
        nouns="ideas"
        isConnectionLost
        onRetry={jest.fn()}
      />
    );

    expect(screen.queryByText(/added to context/)).not.toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Try again' })
    ).toBeInTheDocument();
  });
});

describe('isRefusal', () => {
  it('is a question refused for what it would read, not a failure', () => {
    expect(isRefusal('too_many_inputs')).toBe(true);
    expect(isRefusal('no_inputs')).toBe(true);
    expect(isRefusal('files_too_large')).toBe(true);
    expect(isRefusal(undefined)).toBe(false);
  });
});
