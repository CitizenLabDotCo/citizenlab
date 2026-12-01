import React, { ReactNode, useState } from 'react';

import { CLErrors } from 'typings';

import Button from 'design-system/Button';
import Disclosure from 'design-system/Disclosure';

import { IUpdatedPhaseProperties, ParticipationMethod } from 'api/phases/types';

import ExpandAllContext from 'containers/Admin/projects/_shared/components/SettingsPanel/ExpandAllContext';
import PanelGroup from 'containers/Admin/projects/_shared/components/SettingsPanel/PanelGroup';
import useExpandAll from 'containers/Admin/projects/_shared/components/SettingsPanel/useExpandAll';
import PhaseParticipationConfig from 'containers/Admin/projects/project/phaseSetup/components/PhaseParticipationConfig';
import ModerationAssignee from 'containers/Admin/projects/project/phaseSetup/components/PhaseParticipationConfig/components/inputs/_shared/ModerationAssignee';
import { ValidationErrors } from 'containers/Admin/projects/project/phaseSetup/typings';

import postManagerMessages from 'components/admin/PostManager/messages';

import { useIntl } from 'utils/cl-intl';

import styles from './DraftMethodSettings.module.css';
import messages from './messages';
import 'design-system/tokens.css';

// Information has nothing to set here, and document annotation's Konveio link
// sits in the build panel.
const METHODS_WITHOUT_SETTINGS: ParticipationMethod[] = [
  'information',
  'document_annotation',
];

export type SetupSettingsAction = 'access' | 'notifications';

interface Props {
  surveyPlacement?: ReactNode;
  // Saves the phase, then opens the setting on the saved phase.
  onOpenSetting: (action: SetupSettingsAction) => Promise<void>;
  saving: boolean;
  uploading: boolean;
  formData: IUpdatedPhaseProperties;
  validationErrors: ValidationErrors;
  apiErrors: CLErrors | null;
  onChange: (formData: IUpdatedPhaseProperties) => void;
  setValidationErrors: React.Dispatch<React.SetStateAction<ValidationErrors>>;
}

const DraftMethodSettings = ({
  surveyPlacement,
  onOpenSetting,
  saving,
  uploading,
  formData,
  validationErrors,
  apiErrors,
  onChange,
  setValidationErrors,
}: Props) => {
  const { formatMessage } = useIntl();
  const expandAll = useExpandAll();
  const [opening, setOpening] = useState<SetupSettingsAction>();

  const open = async (action: SetupSettingsAction) => {
    if (saving || uploading || opening) return;

    setOpening(action);
    try {
      await onOpenSetting(action);
    } finally {
      setOpening(undefined);
    }
  };

  return (
    <ExpandAllContext.Provider value={expandAll}>
      <div className={styles.panel}>
        {!METHODS_WITHOUT_SETTINGS.some(
          (method) => method === formData.participation_method
        ) && (
          <PhaseParticipationConfig
            formData={formData}
            validationErrors={validationErrors}
            apiErrors={apiErrors}
            onChange={onChange}
            setValidationErrors={setValidationErrors}
            hideMethodPicker
            layout="panel"
            surveyPlacement={surveyPlacement}
          />
        )}

        <div className={styles.actions}>
          <Disclosure
            header="static"
            title={formatMessage(messages.draftAccessTitle)}
            actions={
              <Button
                variant="secondary"
                size={28}
                data-cy="draft-access-settings"
                isDisabled={saving || uploading}
                isPending={opening === 'access'}
                onPress={() => open('access')}
              >
                {formatMessage(messages.editAccess)}
              </Button>
            }
          />
          <Disclosure
            header="static"
            title={formatMessage(messages.participantCommunications)}
            actions={
              <Button
                variant="secondary"
                size={28}
                data-cy="draft-notification-settings"
                isDisabled={saving || uploading}
                isPending={opening === 'notifications'}
                onPress={() => open('notifications')}
              >
                {formatMessage(messages.editCommunications)}
              </Button>
            }
          />
          {formData.participation_method === 'voting' && (
            <PanelGroup label={formatMessage(postManagerMessages.assignee)}>
              <ModerationAssignee />
            </PanelGroup>
          )}
        </div>
      </div>
    </ExpandAllContext.Provider>
  );
};

export default DraftMethodSettings;
