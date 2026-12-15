import React from 'react';

import { IInputReviewItemData } from 'api/input_review_items/types';

import { render, screen } from 'utils/testUtils/rtl';

import MessagePane from './MessagePane';

const item = (
  attributes: Partial<IInputReviewItemData['attributes']>
): IInputReviewItemData => ({
  id: 'item-1',
  type: 'input_review_item',
  attributes: {
    channel: 'email',
    kind: 'structured',
    raw_text: 'Hello. Fix the crossing. Open the library late.',
    from_label: 'j••••@mail.com',
    received_at: '2026-12-01T10:00:00Z',
    status: 'pending',
    reject_reason: null,
    reject_note: null,
    ai_status: 'succeeded',
    ai_result: {
      contributions: [
        {
          title: 'Crossing',
          text: 'Fix it',
          author_label: '',
          spans: [[7, 24]],
        },
        {
          title: 'Library',
          text: 'Open late',
          author_label: '',
          spans: [[25, 47]],
        },
      ],
    },
    decisions: {},
    input_ids: [],
    reviewed_at: null,
    created_at: '2026-12-01T10:00:00Z',
    matches_answers: false,
    ...attributes,
  },
});

const marks = (container: HTMLElement) =>
  Array.from(container.querySelectorAll('mark')).map((mark) => ({
    text: mark.textContent,
    emphasised: mark.hasAttribute('data-emphasised'),
  }));

describe('MessagePane', () => {
  it('highlights where each proposal comes from, with the masked sender', () => {
    const { container } = render(<MessagePane item={item({})} />);

    expect(screen.getByText(/^j••••@mail.com · /)).toBeInTheDocument();
    expect(marks(container)).toEqual([
      { text: 'Fix the crossing.', emphasised: false },
      { text: 'Open the library late.', emphasised: false },
    ]);
  });

  it('makes the passages of the proposal pointed at stand out', () => {
    const { container } = render(
      <MessagePane item={item({})} emphasised={1} />
    );

    expect(marks(container)).toEqual([
      { text: 'Fix the crossing.', emphasised: false },
      { text: 'Open the library late.', emphasised: true },
    ]);
  });

  it('says the message is gone once it is wiped', () => {
    const { container } = render(
      <MessagePane
        item={item({ raw_text: null, status: 'approved', ai_result: {} })}
      />
    );

    expect(container.querySelector('mark')).toBeNull();
    expect(
      screen.getByText(
        'The message was deleted once everything in it was added or discarded.'
      )
    ).toBeInTheDocument();
  });
});
