import React from 'react';

import { useEditor, SerializedNodes } from '@craftjs/core';

import UnsavedChangesModal from 'components/admin/UnsavedChangesModal';

import { useBlocker } from 'utils/router';

import useSaveProjectPage from './useSaveProjectPage';

type Props = {
  onSave: (nodes: SerializedNodes) => Promise<boolean>;
  isSaving: boolean;
};

// Any edit since the last save is in the undo history; loading the layout
// and the resets after a save are not.
const UnsavedChangesGuard = ({ onSave, isSaving }: Props) => {
  const { hasUnsavedChanges } = useEditor((_state, query) => ({
    hasUnsavedChanges: query.history.canUndo(),
  }));
  const save = useSaveProjectPage(onSave);

  const blocker = useBlocker({
    shouldBlockFn: ({ current, next }) =>
      hasUnsavedChanges && current.pathname !== next.pathname,
    enableBeforeUnload: hasUnsavedChanges,
    withResolver: true,
  });

  if (blocker.status !== 'blocked') return null;

  const handleSave = async () => {
    const saved = await save();
    if (saved) {
      blocker.proceed();
    } else {
      blocker.reset();
    }
  };

  return (
    <UnsavedChangesModal
      isSaving={isSaving}
      onDiscard={blocker.proceed}
      onCancel={blocker.reset}
      onSave={handleSave}
    />
  );
};

export default UnsavedChangesGuard;
