import React from 'react';

import { render, screen } from 'utils/testUtils/rtl';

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

const renderCard = (task: AutoTaggingTask | undefined, tagsCount = 7) =>
  render(
    <AutoTagCard
      task={task}
      tagsCount={tagsCount}
      isExpanded={false}
      onExpandedChange={jest.fn()}
      onOpen={jest.fn()}
    >
      <div />
    </AutoTagCard>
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

  it('counts the tags once a run is done', () => {
    renderCard(taskWith('succeeded'), 3);

    expect(screen.getByText('3 tags')).toBeInTheDocument();
    expect(screen.queryByText(/Tagging/)).not.toBeInTheDocument();
  });
});
