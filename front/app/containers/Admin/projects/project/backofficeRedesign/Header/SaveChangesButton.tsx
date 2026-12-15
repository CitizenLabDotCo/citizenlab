import React, { useEffect, useState } from 'react';

import Button from 'design-system/Button';

import { usePageSave } from 'components/admin/PageSaveContext';

import { useIntl } from 'utils/cl-intl';

import useReturnToPhaseAfterSave from '../_shared/useReturnToPhaseAfterSave';

import messages from './messages';
import 'design-system/tokens.css';

// How long the check shows alone after a save, before the button offers the
// way back. Prototype: about a second.
const SAVED_CHECK_MS = 1000;

interface Props {
  label: string;
  // Where the button leads once everything is saved.
  backHref: string;
}

type SavedStep = 'check' | 'back';

const SaveChangesButton = ({ label, backHref }: Props) => {
  const { formatMessage } = useIntl();
  const pageSave = usePageSave();
  const returnToPhaseAfterSave = useReturnToPhaseAfterSave();
  const [savedStep, setSavedStep] = useState<SavedStep | null>(null);

  useEffect(() => {
    if (savedStep !== 'check') return;
    const timer = setTimeout(() => setSavedStep('back'), SAVED_CHECK_MS);
    return () => clearTimeout(timer);
  }, [savedStep]);

  if (!pageSave) return null;

  const handleClick = async () => {
    setSavedStep(null);
    const failed = await pageSave.saveAll('button');
    setSavedStep(failed.length === 0 ? 'check' : null);
    returnToPhaseAfterSave(failed);
  };

  // A new edit makes the page dirty again, which brings Save back.
  const step = !pageSave.dirty && !pageSave.saving ? savedStep : null;

  if (step === 'check') {
    return (
      <Button
        variant="primary"
        size={32}
        icon="check-14"
        aria-label={formatMessage(messages.savedLabel)}
      />
    );
  }

  if (step === 'back') {
    return (
      <Button variant="primary" size={32} href={backHref}>
        {formatMessage(messages.backToProject)}
      </Button>
    );
  }

  return (
    <Button
      variant="primary"
      size={32}
      isDisabled={!pageSave.dirty}
      isPending={pageSave.saving}
      onPress={handleClick}
    >
      {label}
    </Button>
  );
};

export default SaveChangesButton;
