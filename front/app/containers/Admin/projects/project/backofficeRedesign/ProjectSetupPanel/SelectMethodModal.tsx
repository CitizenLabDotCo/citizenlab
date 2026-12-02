import React, { useState } from 'react';

import { ParticipationMethod } from 'api/phases/types';

import SettingsModal from 'containers/Admin/projects/project/backofficeRedesign/_shared/components/SettingsModal';
import ParticipationMethodChoices from 'containers/Admin/projects/project/phaseSetup/components/PhaseParticipationConfig/components/ParticipationMethodChoices';
import projectPageMessages from 'containers/Admin/projects/project/projectPage/messages';

import { usePageSave } from 'components/admin/PageSaveContext';
import { PROJECT_SETUP_SAVER_KEY } from 'components/admin/PageSaveContext/constants';

import { MessageDescriptor, useIntl } from 'utils/cl-intl';

import CreatePhaseModal from '../NewPhase/CreatePhaseModal';
import useOpenNewPhase from '../NewPhase/useOpenNewPhase';

import messages from './messages';
import styles from './SelectMethodModal.module.css';

const METHOD_GROUPS: {
  name: string;
  label: MessageDescriptor;
  methods: ParticipationMethod[];
}[] = [
  {
    name: 'gather',
    label: messages.methodGroupGatherInput,
    methods: ['ideation', 'proposals', 'native_survey', 'document_annotation'],
  },
  {
    name: 'decide',
    label: messages.methodGroupShapeDecisions,
    methods: ['proposals', 'common_ground', 'voting', 'document_annotation'],
  },
  {
    name: 'inform',
    label: messages.methodGroupInformAndRecruit,
    methods: ['information', 'volunteering'],
  },
];

interface Props {
  projectId: string;
  opened: boolean;
  // 'created' once the new phase is saved and opening.
  onClose: (reason?: 'created') => void;
}

// Picking a method asks for the new phase's title and dates, saves it, then
// opens it on a saved phase.
const SelectMethodModal = ({ projectId, opened, onClose }: Props) => {
  const { formatMessage } = useIntl();
  const [chosenMethod, setChosenMethod] = useState<ParticipationMethod>();
  const openPhase = useOpenNewPhase();
  const pageSave = usePageSave();

  return (
    <>
      <SettingsModal
        opened={opened && !chosenMethod}
        close={() => onClose()}
        size={920}
        tabStyle="rail"
        header={formatMessage(projectPageMessages.addPhase)}
        sections={METHOD_GROUPS.map(({ name, label, methods }) => ({
          name,
          label,
          content: (
            <div className={styles.methods}>
              <ParticipationMethodChoices
                variant="panel"
                methods={methods}
                onSelect={async (_event, method) => {
                  if (pageSave?.saving) return;

                  // Unsaved project setup is saved first; a failed save keeps
                  // its edits and errors on the page.
                  if (pageSave?.dirtyKeys.includes(PROJECT_SETUP_SAVER_KEY)) {
                    onClose();
                    const failed = await pageSave.save(
                      [PROJECT_SETUP_SAVER_KEY],
                      'leave'
                    );
                    if (failed.length > 0) return;
                  }
                  setChosenMethod(method);
                }}
              />
            </div>
          ),
        }))}
      />
      {chosenMethod && (
        <CreatePhaseModal
          projectId={projectId}
          participationMethod={chosenMethod}
          standalone={false}
          onCancel={() => {
            setChosenMethod(undefined);
            onClose();
          }}
          onCreated={(phaseId) => {
            setChosenMethod(undefined);
            onClose('created');
            openPhase(projectId, phaseId);
          }}
        />
      )}
    </>
  );
};

export default SelectMethodModal;
