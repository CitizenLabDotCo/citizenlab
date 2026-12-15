import React from 'react';

import { usePageSave } from 'components/admin/PageSaveContext';
import UnsavedChangesModal from 'components/admin/UnsavedChangesModal';

import { useBlocker } from 'utils/router';

import useReturnToPhaseAfterSave from './_shared/useReturnToPhaseAfterSave';

const UnsavedChangesGuard = () => {
  const pageSave = usePageSave();
  const returnToPhaseAfterSave = useReturnToPhaseAfterSave();
  const dirty = !!pageSave?.dirty;

  const blocker = useBlocker({
    shouldBlockFn: ({ current, next }) =>
      !pageSave?.isLeaving() &&
      !!pageSave?.isDirty() &&
      current.pathname !== next.pathname,
    enableBeforeUnload: dirty,
    withResolver: true,
  });

  if (!pageSave || blocker.status !== 'blocked') return null;

  const proceed = () => {
    pageSave.leave();
    blocker.proceed();
  };

  const handleSave = async () => {
    const failed = await pageSave.saveAll('leave');
    if (failed.length === 0) {
      proceed();
    } else {
      blocker.reset();
      returnToPhaseAfterSave(failed);
    }
  };

  return (
    <UnsavedChangesModal
      isSaving={pageSave.saving}
      onDiscard={() => {
        pageSave.discardAll();
        proceed();
      }}
      onCancel={blocker.reset}
      onSave={handleSave}
    />
  );
};

export default UnsavedChangesGuard;
