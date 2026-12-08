import React, { useState } from 'react';

import Button from 'design-system/Button';
import Disclosure from 'design-system/Disclosure';
import { IconName } from 'design-system/Icon';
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
  cardIcon?: IconName;
}

// Imports scanned paper forms or a spreadsheet, as far as the phase's paper
// form and spreadsheet channels are on. Hidden when neither can be imported.
const OfflineFormsButton = ({ phase, label, cardIcon }: Props) => {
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
      {cardIcon ? (
        <Disclosure
          header="button"
          title={title}
          actionIcon={cardIcon}
          onPress={() => setOpened(true)}
        />
      ) : (
        <Button size={28} icon="download-16" onPress={() => setOpened(true)}>
          {title}
        </Button>
      )}
      <Modal isOpen={opened} onOpenChange={setOpened} title={title}>
        <PaperFormImport
          formType={survey ? 'survey' : 'input_form'}
          showScans={imports.scans}
          showSpreadsheet={imports.spreadsheet}
        />
      </Modal>
    </>
  );
};

export default OfflineFormsButton;
