import React, { useState } from 'react';

import Disclosure from 'design-system/Disclosure';

import useAddIdea from 'api/ideas/useAddIdea';
import { IPhaseData } from 'api/phases/types';

import AddInputModal from 'containers/Admin/projects/project/backofficeRedesign/Phase/BuildPanel/BuildFields/MethodSection/AddInputModal';
import InputImporterModal from 'containers/Admin/projects/project/backofficeRedesign/Phase/BuildPanel/BuildFields/MethodSection/VotingOptionsSection/InputImporterModal';

import { useIntl } from 'utils/cl-intl';

import messages from '../messages';

import Card from './Card';
import styles from './SideColumn.module.css';
import 'design-system/tokens.css';

// A voting phase without options: admins add or import what residents vote on.
const VotingOptionActions = ({ phase }: { phase: IPhaseData }) => {
  const { formatMessage } = useIntl();
  const [addOpened, setAddOpened] = useState(false);
  const [importOpened, setImportOpened] = useState(false);
  const { mutateAsync: addIdea } = useAddIdea();
  const addLabel = formatMessage(messages.addInput, { inputTerm: 'option' });

  return (
    <Card fillHeight>
      <div className={`${styles.actions} intercom-product-tour-manage-actions`}>
        <Disclosure
          header="button"
          title={addLabel}
          actionIcon="plus-16"
          onPress={() => setAddOpened(true)}
        />
        <Disclosure
          header="button"
          title={formatMessage(messages.importOptions)}
          actionIcon="upload-16"
          onPress={() => setImportOpened(true)}
        />
      </div>
      {addOpened && (
        <AddInputModal
          phaseId={phase.id}
          kind="option"
          onSubmit={(values) =>
            addIdea({
              phaseId: phase.id,
              requestBody: { ...values, publication_status: 'published' },
            })
          }
          onClose={() => setAddOpened(false)}
        />
      )}
      <InputImporterModal
        projectId={phase.relationships.project.data.id}
        phaseId={phase.id}
        opened={importOpened}
        onClose={() => setImportOpened(false)}
      />
    </Card>
  );
};

export default VotingOptionActions;
