import React from 'react';

import { fireEvent, render, screen } from 'utils/testUtils/rtl';

import ReviewStat from './ReviewStat';
import { ReviewQueue } from './useReviewQueue';

const queue = (pending: number): ReviewQueue => ({
  available: true,
  items: { data: [], meta: { counts: { pending, approved: 0, rejected: 0 } } },
  isOpen: false,
  open: jest.fn(),
  close: jest.fn(),
});

describe('ReviewStat', () => {
  it('opens the queue when nothing is waiting, so a first message can be added', () => {
    const empty = queue(0);
    render(<ReviewStat queue={empty} />);

    fireEvent.click(screen.getByRole('button', { name: /To review/ }));

    expect(empty.open).toHaveBeenCalled();
  });

  it('opens the queue when messages are waiting', () => {
    const waiting = queue(3);
    render(<ReviewStat queue={waiting} />);

    fireEvent.click(screen.getByRole('button', { name: /To review/ }));

    expect(waiting.open).toHaveBeenCalled();
  });

  it('shows nothing where the queue is not available', () => {
    render(<ReviewStat queue={{ ...queue(0), available: false }} />);

    expect(screen.queryByRole('button', { name: /To review/ })).toBeNull();
  });
});
