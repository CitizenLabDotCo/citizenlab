import React from 'react';

import { ideaData } from 'api/ideas/__mocks__/_mockServer';

import { render, screen } from 'utils/testUtils/rtl';

import ListToolbar from './ListToolbar';

jest.mock('./useInputTermLabels', () => () => ({
  inputTerm: 'idea',
  termCount: (count: number) => `${count} ideas`,
}));
jest.mock('./BatchBar', () => () => <div>Batch actions</div>);
jest.mock('./FilterMenu', () => () => <button>Filter</button>);

const renderToolbar = (selectedIdeas: typeof ideaData) =>
  render(
    <ListToolbar
      type="ProjectIdeas"
      projectId="project-id"
      count={2}
      actions={<button>Add an idea</button>}
      selectionActions={<button>Export</button>}
      selectedIdeas={selectedIdeas}
      onUpdated={jest.fn()}
      onClearSelection={jest.fn()}
      onDeleted={jest.fn()}
      onDeselect={jest.fn()}
      deselectUpdated={false}
      isSelectingAll={false}
      selectAllFailed={false}
      searchTerm={undefined}
      onSearch={jest.fn()}
      categories={[]}
    />
  );

describe('ListToolbar', () => {
  it('keeps the selection actions, such as Export, beside the batch actions while rows are ticked', () => {
    renderToolbar([ideaData[0]]);

    expect(screen.getByText('Batch actions')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Export' })).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Add an idea' })
    ).not.toBeInTheDocument();
  });

  it('shows the list actions, not the selection actions, when nothing is ticked', () => {
    renderToolbar([]);

    expect(
      screen.getByRole('button', { name: 'Add an idea' })
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Export' })
    ).not.toBeInTheDocument();
  });
});
