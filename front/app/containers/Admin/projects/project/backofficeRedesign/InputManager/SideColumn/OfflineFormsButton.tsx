import React, { useState } from 'react';

import Button from 'design-system/Button';
import Disclosure from 'design-system/Disclosure';
import { IconName } from 'design-system/Icon';
import Modal from 'design-system/Modal';

import { ParticipationMethod } from 'api/phases/types';

import { isPDFUploadSupported } from 'containers/Admin/projects/project/inputImporter/ReviewSection/utils';

import { useIntl } from 'utils/cl-intl';
import { getMethodConfig } from 'utils/configs/participationMethodConfig';

import messages from '../messages';

import PaperFormImport from './PaperFormImport';
import 'design-system/tokens.css';

interface Props {
  participationMethod: ParticipationMethod;
  label?: string;
  cardIcon?: IconName;
  // Off when the phase's paper form or spreadsheet channel is off.
  showScans?: boolean;
  showSpreadsheet?: boolean;
}

const OfflineFormsButton = ({
  participationMethod,
  label,
  cardIcon,
  showScans,
  showSpreadsheet,
}: Props) => {
  const { formatMessage } = useIntl();
  const [opened, setOpened] = useState(false);
  const title = label ?? formatMessage(messages.paperAndExcelForms);
  const survey =
    getMethodConfig(participationMethod).formEditor === 'surveyEditor';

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
          pdfImportSupported={isPDFUploadSupported(participationMethod)}
          showScans={showScans}
          showSpreadsheet={showSpreadsheet}
        />
      </Modal>
    </>
  );
};

export default OfflineFormsButton;
