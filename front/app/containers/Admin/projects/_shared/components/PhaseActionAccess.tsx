import React, { useState } from 'react';

import { Multiloc } from 'typings';

import Banner from 'design-system/Banner';
import Button from 'design-system/Button';
import Modal from 'design-system/Modal';

import { IPhasePermissionAction } from 'api/permissions/types';
import usePhasePermissions from 'api/phase_permissions/usePhasePermissions';
import useUpdatePhasePermission from 'api/phase_permissions/useUpdatePhasePermission';
import { ParticipationMethod } from 'api/phases/types';
import usePhase from 'api/phases/usePhase';

import { getPermissionActionSectionSubtitle } from 'containers/Admin/projects/project/permissions/Phase/ActionForms/utils';

import ErrorMessageFields from 'components/admin/ActionForm/AccessSection/GroupsSection/ErrorMessageFields';
import ErrorMessageStepContext from 'components/admin/ActionForm/AccessSection/GroupsSection/ErrorMessageStepContext';
import errorMessageMessages from 'components/admin/ActionForm/AccessSection/GroupsSection/messages';
import { requiresAccount } from 'components/admin/ActionForm/logic';
import actionFormMessages from 'components/admin/ActionForm/messages';
import { Changes } from 'components/admin/ActionForm/types';

import { useIntl } from 'utils/cl-intl';
import { getMethodConfig } from 'utils/configs/participationMethodConfig';

import messages from './messages';
import styles from './PhaseActionAccess.module.css';
import PhaseActionForm from './PhaseActionForm';
import phaseActionMessages from './phaseActions/messages';
import usePhaseInputTerm from './usePhaseInputTerm';
import 'design-system/tokens.css';

interface Props {
  phaseId: string;
  action: IPhasePermissionAction;
}

// The error message is edited in this modal's place rather than in a second
// modal on top of it.
interface ErrorMessageStep {
  valueMultiloc: Multiloc;
  onDone: (valueMultiloc: Multiloc) => void;
}

// The title names what participants post, as the row that opened it does.
const inputsTitleMessage = (
  action: IPhasePermissionAction,
  participationMethod: ParticipationMethod
) => {
  switch (action) {
    case 'posting_idea':
      return ['native_survey', 'community_monitor_survey'].includes(
        participationMethod
      )
        ? undefined
        : phaseActionMessages.whoCanSubmitInputs;
    case 'commenting_idea':
      return phaseActionMessages.whoCanCommentOnInputs;
    case 'reacting_idea':
      return participationMethod === 'common_ground'
        ? phaseActionMessages.whoCanVoteOnInputs
        : phaseActionMessages.whoCanReactToInputs;
    default:
      return undefined;
  }
};

const PhaseActionAccess = ({ phaseId, action }: Props) => {
  const { formatMessage } = useIntl();
  const [opened, setOpened] = useState(false);
  const [staged, setStaged] = useState<Changes>({});
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState(false);
  const [errorMessageStep, setErrorMessageStep] =
    useState<ErrorMessageStep | null>(null);
  const { data: phase } = usePhase(phaseId);
  const { data: permissions } = usePhasePermissions({ phaseId });
  const { mutateAsync: updatePhasePermission } = useUpdatePhasePermission();
  const phaseInputTerm = usePhaseInputTerm({ phaseId });

  const permission = permissions?.data.find(
    (permission) => permission.attributes.action === action
  );

  if (!permission || !phase) return null;

  const participationMethod = phase.data.attributes.participation_method;
  const inputsTitle = inputsTitleMessage(action, participationMethod);
  const title = inputsTitle
    ? formatMessage(inputsTitle, { inputTerm: phaseInputTerm })
    : formatMessage(
        getPermissionActionSectionSubtitle({
          permissionAction: action,
          participationMethod,
        })
      );
  // A phase with an input form has its own Collect demographic data card.
  const formEditor = getMethodConfig(participationMethod).formEditor;
  const hasDemographicsCard =
    formEditor !== null && formEditor !== 'surveyEditor';

  const summary = () => {
    if (permission.attributes.permitted_by === 'admins_moderators') {
      return actionFormMessages.adminsManagersOnly;
    }

    return requiresAccount(permission)
      ? actionFormMessages.signInRequired
      : actionFormMessages.anyoneCanParticipate;
  };

  const finishErrorMessageStep = () => {
    if (!errorMessageStep) return;
    errorMessageStep.onDone(errorMessageStep.valueMultiloc);
    setErrorMessageStep(null);
  };

  const close = () => {
    setErrorMessageStep(null);
    setStaged({});
    setFailed(false);
    setOpened(false);
  };

  const save = async () => {
    setSaving(true);
    setFailed(false);
    try {
      if (Object.keys(staged).length > 0) {
        await updatePhasePermission({
          permissionId: permission.id,
          phaseId,
          action,
          permission: staged,
        });
      }
      close();
    } catch {
      setFailed(true);
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <Button
        variant="quietSubtle"
        size={28}
        trailingIcon="chevron-right-16"
        onPress={() => setOpened(true)}
      >
        {formatMessage(summary())}
      </Button>

      <Modal
        isOpen={opened}
        onOpenChange={(isOpen) => {
          if (isOpen) return;
          // Closing the error message step goes back to the form.
          if (errorMessageStep) {
            finishErrorMessageStep();
          } else {
            close();
          }
        }}
        title={
          errorMessageStep
            ? formatMessage(errorMessageMessages.modalTitle)
            : title
        }
        size={errorMessageStep ? 560 : 866}
        height="hug"
        primaryAction={
          errorMessageStep
            ? {
                label: formatMessage(errorMessageMessages.done),
                onPress: finishErrorMessageStep,
              }
            : {
                label: formatMessage(messages.saveChanges),
                isPending: saving,
                isDisabled: Object.keys(staged).length === 0,
                onPress: save,
              }
        }
      >
        {/* Hidden, not unmounted, during the error message step, so the
            form comes back as it was left. */}
        <div className={styles.form} hidden={!!errorMessageStep}>
          {failed && (
            <Banner tone="error">{formatMessage(messages.saveFailed)}</Banner>
          )}
          <ErrorMessageStepContext.Provider
            value={(valueMultiloc, onDone) =>
              setErrorMessageStep({ valueMultiloc, onDone })
            }
          >
            <PhaseActionForm
              phaseId={phaseId}
              action={action}
              variant="plain"
              showData={!hasDemographicsCard}
              staged={staged}
              onStage={(changes) =>
                setStaged((current) => ({ ...current, ...changes }))
              }
            />
          </ErrorMessageStepContext.Provider>
        </div>
        {errorMessageStep && (
          <ErrorMessageFields
            valueMultiloc={errorMessageStep.valueMultiloc}
            onChange={(valueMultiloc) =>
              setErrorMessageStep({ ...errorMessageStep, valueMultiloc })
            }
          />
        )}
      </Modal>
    </>
  );
};

export default PhaseActionAccess;
