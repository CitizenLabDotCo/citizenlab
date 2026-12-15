import React from 'react';

import { useEditor, SerializedNodes } from '@craftjs/core';

import UnsavedChangesModal from 'components/admin/UnsavedChangesModal';

import { useIntl } from 'utils/cl-intl';
import { useBlocker } from 'utils/router';

import messages from './messages';
import useSaveProjectPage from './useSaveProjectPage';

type Props = {
  onSave: (nodes: SerializedNodes) => Promise<boolean>;
  isSaving: boolean;
  hasError: boolean;
  hasPendingState: boolean;
};

// Any edit since the last save is in the undo history; loading the layout
// and the resets after a save are not.
const UnsavedChangesGuard = ({
  onSave,
  isSaving,
  hasError,
  hasPendingState,
}: Props) => {
  const { formatMessage } = useIntl();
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

  // The same cases that disable the top bar's Save.
  const cannotSaveMessage = hasError
    ? formatMessage(messages.cannotSaveWithErrors)
    : hasPendingState
    ? formatMessage(messages.cannotSaveWhileUploading)
    : undefined;

  return (
    <UnsavedChangesModal
      isSaving={isSaving}
      cannotSaveMessage={cannotSaveMessage}
      onDiscard={blocker.proceed}
      onCancel={blocker.reset}
      onSave={handleSave}
    />
  );
};

export default UnsavedChangesGuard;
