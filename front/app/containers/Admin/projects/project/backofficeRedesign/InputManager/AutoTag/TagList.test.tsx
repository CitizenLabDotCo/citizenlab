import React from 'react';

import { IInputTopicData } from 'api/input_topics/types';

import { render, screen, userEvent } from 'utils/testUtils/rtl';

import { ManagerFilters } from '../useManagerParams';

import TagList from './TagList';

jest.mock('./useAddTag', () => () => ({
  name: '',
  setName: jest.fn(),
  add: jest.fn(),
  isPending: false,
}));

const tag = {
  id: 'parks',
  type: 'input_topic',
  attributes: {
    title_multiloc: { en: 'Parks' },
    full_title_multiloc: { en: 'Parks' },
  },
} as unknown as IInputTopicData; // A fixture: only the fields the list reads.

const filters: ManagerFilters = {
  statuses: [],
  assignees: [],
  topics: [],
  autoTags: [],
  channels: [],
  ids: [],
};

const renderList = (setFilters = jest.fn()) =>
  render(
    <TagList
      projectId="project"
      topics={[tag]}
      counts={{ parks: 3 }}
      total={5}
      inputTerm="idea"
      filters={filters}
      setFilters={setFilters}
      addCount={5}
      onAddInputs={jest.fn()}
      onEdit={jest.fn()}
      onDelete={jest.fn()}
      pendingDelete={null}
      onUndoDelete={jest.fn()}
    />
  );

describe('TagList', () => {
  it('lists all inputs and each tag, without a "no tags" row', () => {
    renderList();

    const rows = screen
      .getByRole('group', { name: 'Tags' })
      .querySelectorAll('button[aria-pressed]');
    expect(rows).toHaveLength(2);
    expect(screen.queryByText(/without tags/i)).not.toBeInTheDocument();
  });

  it('filters the list by the tag a row names', async () => {
    const setFilters = jest.fn();
    renderList(setFilters);

    await userEvent.click(screen.getByRole('button', { name: /Parks/ }));

    expect(setFilters).toHaveBeenCalledWith({ topics: ['parks'] });
  });
});
