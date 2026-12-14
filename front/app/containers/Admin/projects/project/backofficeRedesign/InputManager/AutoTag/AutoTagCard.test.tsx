import React from 'react';

import { render, screen, userEvent } from 'utils/testUtils/rtl';

import AutoTagCard from './AutoTagCard';
import { AutoTaggingTask } from './autoTaggingTask';

const taskWith = (state: AutoTaggingTask['attributes']['state']) =>
  ({
    id: 'task',
    type: 'background_task',
    attributes: {
      type: 'auto_tagging_task',
      auto_tagging_method: 'nlp_topic',
      state,
      progress: state === 'in_progress' ? 0.4 : null,
      created_at: '2026-12-09T10:00:00Z',
      updated_at: '2026-12-09T10:00:00Z',
      started_at: null,
      ended_at: null,
      failure_reason: null,
    },
  } satisfies AutoTaggingTask);

const renderCard = (
  task: AutoTaggingTask | undefined,
  autoTagsCount = 7,
  onOpen = jest.fn()
) =>
  render(
    <AutoTagCard task={task} autoTagsCount={autoTagsCount} onOpen={onOpen} />
  );

describe('AutoTagCard', () => {
  it('shows the running method without what it makes', () => {
    renderCard(taskWith('in_progress'));

    expect(screen.getByText('Fully automated · Tagging…')).toBeInTheDocument();
  });

  it('counts a queued run as running', () => {
    renderCard(taskWith('queued'));

    expect(screen.getByText('Fully automated · Tagging…')).toBeInTheDocument();
  });

  it('says a failed run stopped, with Try again', () => {
    renderCard(taskWith('failed'));

    expect(
      screen.getByText('Auto-tag stopped. The tags made so far are kept.')
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Try again' })
    ).toBeInTheDocument();
  });

  it('counts the auto tags once a run is done, with a check', () => {
    renderCard(taskWith('succeeded'), 3);

    const count = screen.getByText('3 auto tags');
    expect(count.parentElement?.querySelector('svg')).toBeInTheDocument();
    expect(screen.queryByText(/Tagging/)).not.toBeInTheDocument();
  });

  it('opens Auto-tag from the card', async () => {
    const user = userEvent.setup();
    const onOpen = jest.fn();
    renderCard(taskWith('succeeded'), 3, onOpen);

    await user.click(screen.getByRole('button', { name: /Auto-tag/ }));

    expect(onOpen).toHaveBeenCalledTimes(1);
  });

  it('shows no count before any auto tag', () => {
    renderCard(undefined, 0);

    expect(
      screen.getByRole('button', { name: 'Auto-tag' })
    ).toBeInTheDocument();
    expect(screen.queryByText(/auto tag/)).not.toBeInTheDocument();
  });

  it('draws its star in the grey of the cards beside it, not in purple', () => {
    const { container } = renderCard(undefined, 0);

    expect(container.querySelector('.aiIcon')).not.toBeInTheDocument();
  });

  it('counts auto tags without a check when no run succeeded', () => {
    renderCard(undefined, 3);

    const count = screen.getByText('3 auto tags');
    expect(count.parentElement?.querySelector('svg')).not.toBeInTheDocument();
  });
});
