import React, { useState } from 'react';

import Button from 'design-system/Button';
import Disclosure from 'design-system/Disclosure';
import IconButton from 'design-system/IconButton';
import Modal from 'design-system/Modal';

import { IPhaseData } from 'api/phases/types';

import { useIntl } from 'utils/cl-intl';
import { getMethodConfig } from 'utils/configs/participationMethodConfig';

import { hasOfflineImport, offlineImports } from '../channels';
import messages from '../messages';

import PaperFormImport from './PaperFormImport';
import 'design-system/tokens.css';

interface Props {
  phase: IPhaseData;
  label?: string;
  // A button, a card in the side column, a list toolbar's icon button, or
  // the button of an empty list.
  trigger?: 'button' | 'card' | 'toolbar' | 'emptyState';
}

// Imports scanned paper forms or a spreadsheet, as far as the phase's paper
// form and spreadsheet channels are on. Hidden when neither can be imported.
const OfflineFormsButton = ({ phase, label, trigger = 'button' }: Props) => {
  const { formatMessage } = useIntl();
  const [opened, setOpened] = useState(false);
  const participationMethod = phase.attributes.participation_method;
  const title = label ?? formatMessage(messages.paperAndExcelForms);
  const survey =
    getMethodConfig(participationMethod).formEditor === 'surveyEditor';
  const imports = offlineImports(phase);

  if (!hasOfflineImport(phase)) return null;

  return (
    <>
      {trigger === 'card' && (
        <Disclosure
          header="button"
          title={title}
          actionIcon="upload-16"
          onPress={() => setOpened(true)}
        />
      )}
      {trigger === 'toolbar' && (
        <IconButton
          variant="bordered"
          size={32}
          icon="upload-16"
          aria-label={title}
          onPress={() => setOpened(true)}
        />
      )}
      {trigger === 'emptyState' && (
        <Button onPress={() => setOpened(true)}>{title}</Button>
      )}
      {trigger === 'button' && (
        <Button size={28} icon="download-16" onPress={() => setOpened(true)}>
          {title}
        </Button>
      )}
      <Modal isOpen={opened} onOpenChange={setOpened} title={title}>
        <PaperFormImport
          projectId={phase.relationships.project.data.id}
          phaseId={phase.id}
          formType={survey ? 'survey' : 'input_form'}
          showScans={imports.scans}
          showSpreadsheet={imports.spreadsheet}
        />
      </Modal>
    </>
  );
};

export default OfflineFormsButton;
