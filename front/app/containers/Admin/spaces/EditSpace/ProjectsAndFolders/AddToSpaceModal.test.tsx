import React from 'react';

import { FolderNode, ProjectNode } from 'api/admin_publications/types';

import { render, screen, userEvent } from 'utils/testUtils/rtl';

import AddToSpaceModal from './AddToSpaceModal';

type Callbacks = {
  onSuccess: () => void;
  onError: (error: unknown) => void;
};

let mockOutcome: 'success' | { error: unknown } = 'success';

const mockMutate = jest.fn((_variables: unknown, callbacks: Callbacks) => {
  if (mockOutcome === 'success') {
    callbacks.onSuccess();
  } else {
    callbacks.onError(mockOutcome.error);
  }
});

jest.mock('api/projects/useUpdateProject', () => () => ({
  mutate: mockMutate,
  isPending: false,
}));

jest.mock('api/project_folders/useUpdateProjectFolder', () => () => ({
  mutate: mockMutate,
  isPending: false,
}));

// The real Modal renders through #modal-portal, which is not in the document yet
// when it looks the element up, so it never mounts under test.
jest.mock(
  'components/UI/Modal',
  () =>
    ({ opened, children }: { opened: boolean; children: React.ReactNode }) =>
      opened ? <div>{children}</div> : null
);

const addableNodes = [
  {
    id: 'root-project',
    type: 'project',
    title_multiloc: { en: 'Root project' },
  },
  {
    id: 'other-project',
    type: 'project',
    title_multiloc: { en: 'Other project' },
  },
  {
    id: 'root-folder',
    type: 'folder',
    title_multiloc: { en: 'Root folder' },
  },
] as (ProjectNode | FolderNode)[];

const folderRuleError = {
  errors: {
    space_id: [
      { error: 'project space must match the space of its folder' },
    ],
  },
};

const FOLDER_RULE_TEXT =
  'A project inside a folder can only join the space of that folder. Add the folder instead.';
const GENERIC_TEXT = 'Could not add this to the space. Please try again.';

const addRootProject = async (onClose = jest.fn()) => {
  render(
    <AddToSpaceModal
      spaceId="space-id"
      addableNodes={addableNodes}
      opened
      onClose={onClose}
    />
  );
  await userEvent.selectOptions(
    screen.getAllByTestId('select')[1],
    'Root project'
  );
  await userEvent.click(screen.getByRole('button', { name: 'Add to space' }));
  return onClose;
};

describe('AddToSpaceModal', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockOutcome = 'success';
  });

  it('explains that projects in a folder join with their folder', () => {
    render(
      <AddToSpaceModal
        spaceId="space-id"
        addableNodes={addableNodes}
        opened
        onClose={jest.fn()}
      />
    );

    expect(
      screen.getByText(
        'Projects inside a folder join a space together with their folder. Add the folder instead, or remove the project from the folder first.'
      )
    ).toBeInTheDocument();
  });

  it('closes and shows no error when adding succeeds', async () => {
    const onClose = await addRootProject();

    expect(mockMutate).toHaveBeenCalledWith(
      { projectId: 'root-project', space_id: 'space-id' },
      expect.anything()
    );
    expect(onClose).toHaveBeenCalled();
    expect(screen.queryByText(FOLDER_RULE_TEXT)).not.toBeInTheDocument();
    expect(screen.queryByText(GENERIC_TEXT)).not.toBeInTheDocument();
  });

  it('explains the folder rule when the back end rejects the project because of its folder', async () => {
    mockOutcome = { error: folderRuleError };
    const onClose = await addRootProject();

    expect(screen.getByText(FOLDER_RULE_TEXT)).toBeInTheDocument();
    expect(onClose).not.toHaveBeenCalled();
  });

  it('clears the error when another item is selected', async () => {
    mockOutcome = { error: folderRuleError };
    await addRootProject();
    expect(screen.getByText(FOLDER_RULE_TEXT)).toBeInTheDocument();

    await userEvent.selectOptions(
      screen.getAllByTestId('select')[1],
      'Other project'
    );

    expect(screen.queryByText(FOLDER_RULE_TEXT)).not.toBeInTheDocument();
  });

  it('clears the error when the type is changed', async () => {
    mockOutcome = { error: folderRuleError };
    await addRootProject();
    expect(screen.getByText(FOLDER_RULE_TEXT)).toBeInTheDocument();

    await userEvent.selectOptions(
      screen.getAllByTestId('select')[0],
      'Folder'
    );

    expect(screen.queryByText(FOLDER_RULE_TEXT)).not.toBeInTheDocument();
  });

  it('shows a generic message for any other error', async () => {
    mockOutcome = {
      error: { errors: { base: [{ error: 'something else' }] } },
    };
    const onClose = await addRootProject();

    expect(screen.getByText(GENERIC_TEXT)).toBeInTheDocument();
    expect(screen.queryByText(FOLDER_RULE_TEXT)).not.toBeInTheDocument();
    expect(onClose).not.toHaveBeenCalled();
  });

  it('shows a generic message when the error has no JSON body', async () => {
    mockOutcome = { error: new Error('Network error') };
    await addRootProject();

    expect(screen.getByText(GENERIC_TEXT)).toBeInTheDocument();
  });
});
