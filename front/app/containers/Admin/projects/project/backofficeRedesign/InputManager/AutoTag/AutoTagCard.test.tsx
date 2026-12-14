import React from 'react';

import { AutoTagRunStatus, IAutoTagRunData } from 'api/auto_tag_runs/types';

import { render, screen } from 'utils/testUtils/rtl';

import AutoTagCard from './AutoTagCard';

const runWith = (status: AutoTagRunStatus): IAutoTagRunData => ({
  id: 'run',
  type: 'auto_tag_run',
  attributes: {
    status,
    auto_tagging_method: 'nlp_topic',
    inputs_count: 124,
    tags_count: null,
    done_count: status === 'failed' ? 40 : null,
    progress: status === 'in_progress' ? 0.4 : null,
    created_at: '2026-12-09T10:00:00Z',
  },
});

const renderCard = (run: IAutoTagRunData, tagsCount = 7) =>
  render(
    <AutoTagCard
      run={run}
      countLabel={(count) => `${count} ideas`}
      inputTerm="idea"
      tagsCount={tagsCount}
      untaggedCount={0}
      isExpanded={false}
      onExpandedChange={jest.fn()}
      onOpen={jest.fn()}
    >
      <div />
    </AutoTagCard>
  );

describe('AutoTagCard', () => {
  it('names a running method without what it makes', () => {
    renderCard(runWith('in_progress'));

    expect(
      screen.getByText('Fully automated · Tagging 124 ideas…')
    ).toBeInTheDocument();
  });

  it('says where a failed run stopped, with Try again', () => {
    renderCard(runWith('failed'));

    expect(
      screen.getByText(
        'Auto-tag stopped after 40 of 124 ideas. The tags made so far are kept.'
      )
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Try again' })
    ).toBeInTheDocument();
  });
});
