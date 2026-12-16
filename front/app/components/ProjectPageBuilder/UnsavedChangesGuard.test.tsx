import React from 'react';

import { Editor, SerializedNodes, useEditor } from '@craftjs/core';
import {
  createMemoryHistory,
  createRootRoute,
  createRouter,
  RouterProvider,
  useRouter,
} from '@tanstack/react-router';

import ContentBuilderFrame from 'components/admin/ContentBuilder/Frame';

import { render, screen, fireEvent, waitFor } from 'utils/testUtils/rtl';

import UnsavedChangesGuard from './UnsavedChangesGuard';

const Note = ({ text }: { text: string }) => <p>{text}</p>;

const LAYOUT = {
  ROOT: {
    type: 'div',
    isCanvas: true,
    props: {},
    displayName: 'div',
    custom: {},
    hidden: false,
    nodes: ['note'],
    linkedNodes: {},
    parent: null,
  },
  note: {
    type: { resolvedName: 'Note' },
    nodes: [],
    props: { text: 'Saved text' },
    custom: {},
    hidden: false,
    parent: 'ROOT',
    isCanvas: false,
    displayName: 'Note',
    linkedNodes: {},
  },
} satisfies SerializedNodes;

const EditButton = () => {
  const { actions } = useEditor();
  return (
    <button
      onClick={() =>
        actions.setProp('note', (props) => {
          props.text = 'Edited text';
        })
      }
    >
      edit
    </button>
  );
};

const LeaveButton = () => {
  const router = useRouter();
  return (
    <button onClick={() => router.history.push('/elsewhere')}>leave</button>
  );
};

const renderBuilder = async (
  onSave = jest.fn(() => Promise.resolve(true)),
  { hasError = false, hasPendingState = false } = {}
) => {
  const root = createRootRoute({
    component: () => (
      <Editor resolver={{ Note }}>
        <ContentBuilderFrame editorData={LAYOUT} />
        <EditButton />
        <LeaveButton />
        <UnsavedChangesGuard
          onSave={onSave}
          isSaving={false}
          hasError={hasError}
          hasPendingState={hasPendingState}
        />
      </Editor>
    ),
  });
  const router = createRouter({
    routeTree: root,
    history: createMemoryHistory({ initialEntries: ['/builder'] }),
  });
  await router.load();
  render(<RouterProvider router={router} />);
  await screen.findByText('Saved text');

  return { onSave, pathname: () => router.history.location.pathname };
};

describe('ProjectPageBuilder UnsavedChangesGuard', () => {
  it('lets you leave when nothing changed since the layout loaded', async () => {
    const { pathname } = await renderBuilder();

    fireEvent.click(screen.getByText('leave'));

    await waitFor(() => expect(pathname()).toBe('/elsewhere'));
    expect(screen.queryByText('Unsaved changes')).not.toBeInTheDocument();
  });

  it('asks before leaving with an edit, and stays on Cancel', async () => {
    const { pathname } = await renderBuilder();

    fireEvent.click(screen.getByText('edit'));
    fireEvent.click(screen.getByText('leave'));

    expect(await screen.findByText('Unsaved changes')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));

    await waitFor(() =>
      expect(screen.queryByText('Unsaved changes')).not.toBeInTheDocument()
    );
    expect(pathname()).toBe('/builder');
    expect(screen.getByText('Edited text')).toBeInTheDocument();
  });

  it('leaves without saving on Discard changes', async () => {
    const { onSave, pathname } = await renderBuilder();

    fireEvent.click(screen.getByText('edit'));
    fireEvent.click(screen.getByText('leave'));
    fireEvent.click(
      await screen.findByRole('button', { name: 'Discard changes' })
    );

    await waitFor(() => expect(pathname()).toBe('/elsewhere'));
    expect(onSave).not.toHaveBeenCalled();
  });

  it('saves the edit, then leaves, on Save changes', async () => {
    const { onSave, pathname } = await renderBuilder();

    fireEvent.click(screen.getByText('edit'));
    fireEvent.click(screen.getByText('leave'));
    fireEvent.click(
      await screen.findByRole('button', { name: 'Save changes' })
    );

    await waitFor(() => expect(pathname()).toBe('/elsewhere'));
    expect(onSave).toHaveBeenCalledWith(
      expect.objectContaining({
        note: expect.objectContaining({ props: { text: 'Edited text' } }),
      })
    );
  });

  it('stays when the save fails', async () => {
    const { pathname } = await renderBuilder(
      jest.fn(() => Promise.resolve(false))
    );

    fireEvent.click(screen.getByText('edit'));
    fireEvent.click(screen.getByText('leave'));
    fireEvent.click(
      await screen.findByRole('button', { name: 'Save changes' })
    );

    await waitFor(() =>
      expect(screen.queryByText('Unsaved changes')).not.toBeInTheDocument()
    );
    expect(pathname()).toBe('/builder');
  });

  it('says the changes cannot be saved while the page has errors', async () => {
    const { pathname } = await renderBuilder(undefined, { hasError: true });

    fireEvent.click(screen.getByText('edit'));
    fireEvent.click(screen.getByText('leave'));

    expect(
      await screen.findByText(
        "This page has errors, so your changes can't be saved. Fix the errors first, or discard your changes."
      )
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Save changes' })).toBeDisabled();

    fireEvent.click(screen.getByRole('button', { name: 'Discard changes' }));
    await waitFor(() => expect(pathname()).toBe('/elsewhere'));
  });

  it('says the changes cannot be saved yet while an image uploads', async () => {
    await renderBuilder(undefined, { hasPendingState: true });

    fireEvent.click(screen.getByText('edit'));
    fireEvent.click(screen.getByText('leave'));

    expect(
      await screen.findByText(
        "An image is still uploading, so your changes can't be saved yet. Wait for the upload to finish, or discard your changes."
      )
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Save changes' })).toBeDisabled();
  });
});
