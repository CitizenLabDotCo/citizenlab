import React from 'react';

import ideasKeys from 'api/ideas/keys';
import { mockInputTopic } from 'api/input_topics/__mocks__/data';
import { phasesData } from 'api/phases/__mocks__/_mockServer';

import { queryClient } from 'utils/cl-react-query/queryClient';
import { render, screen, userEvent } from 'utils/testUtils/rtl';

import { ManagerFilters } from '../useManagerParams';

import { TagToDelete } from './DeleteTagDialog';

import AutoTag from '.';

const mockDeleteTopic = jest.fn();
jest.mock('api/input_topics/useDeleteInputTopic', () => () => ({
  mutate: mockDeleteTopic,
  isPending: false,
}));
jest.mock('api/input_topics/useUpdateInputTopic', () => () => ({
  mutateAsync: jest.fn(),
}));
jest.mock('api/phase_auto_tags/useDeleteAutoTag', () => () => ({
  mutate: jest.fn(),
  isPending: false,
}));
jest.mock('api/phase_auto_tags/useInvalidateAutoTags', () => () => jest.fn());
jest.mock('api/phase_auto_tags/usePhaseAutoTags', () => () => ({
  data: { data: [], meta: { analysis_id: null } },
}));
jest.mock(
  'api/analysis_background_tasks/useAnalysisBackgroundTasks',
  () => () => ({ data: undefined })
);
jest.mock('hooks/useFeatureFlag', () => () => true);
jest.mock('hooks/useOnQueryFetched', () => () => undefined);
jest.mock(
  'containers/Admin/projects/project/topics/InputTopicModal',
  () => () => null
);
jest.mock('./AutoTagCard', () => () => null);
jest.mock('./useAddInputsToTag', () => () => ({
  feedback: null,
  add: jest.fn(),
  dismiss: jest.fn(),
}));
jest.mock(
  './TagList',
  () =>
    ({ onDelete }: { onDelete: (tag: TagToDelete) => void }) =>
      (
        <button onClick={() => onDelete({ id: 'topic1', name: 'Mobility' })}>
          Delete Mobility
        </button>
      )
);

const filters: ManagerFilters = {
  statuses: [],
  assignees: [],
  topics: ['topic1'],
  autoTags: [],
  channels: [],
  gender: [],
  domicile: [],
  ids: [],
};

const renderAutoTag = (setFilters = jest.fn()) =>
  render(
    <AutoTag
      phase={phasesData[0]}
      projectId="project"
      inputTerm="idea"
      projectTags={{ tags: [mockInputTopic], counts: { topic1: 3 } }}
      autoTagCounts={undefined}
      listFilters={{}}
      listedCount={5}
      allCount={5}
      filters={filters}
      setFilters={setFilters}
      selectedIds={[]}
    />
  );

const confirmDelete = async (user: ReturnType<typeof userEvent.setup>) => {
  await user.click(screen.getByRole('button', { name: /Manage tags/ }));
  await user.click(screen.getByRole('button', { name: 'Delete Mobility' }));
  await user.click(screen.getByRole('button', { name: 'Delete tag' }));
};

describe('AutoTag tag delete', () => {
  beforeEach(() => {
    mockDeleteTopic.mockReset();
  });

  it('keeps the dialog and the filter until the tag is deleted', async () => {
    const user = userEvent.setup();
    const setFilters = jest.fn();
    renderAutoTag(setFilters);

    await confirmDelete(user);

    expect(mockDeleteTopic).toHaveBeenCalledWith(
      { projectId: 'project', id: 'topic1' },
      expect.anything()
    );
    expect(setFilters).not.toHaveBeenCalled();
    expect(screen.getByRole('alertdialog')).toBeInTheDocument();
  });

  it('closes the dialog, clears the filter and refreshes the inputs once the tag is deleted', async () => {
    const user = userEvent.setup();
    const setFilters = jest.fn();
    const invalidate = jest.spyOn(queryClient, 'invalidateQueries');
    mockDeleteTopic.mockImplementation((_variables, { onSuccess }) =>
      onSuccess()
    );
    renderAutoTag(setFilters);

    await confirmDelete(user);

    expect(setFilters).toHaveBeenCalledWith({ topics: [] });
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ideasKeys.lists() });
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();

    invalidate.mockRestore();
  });
});
