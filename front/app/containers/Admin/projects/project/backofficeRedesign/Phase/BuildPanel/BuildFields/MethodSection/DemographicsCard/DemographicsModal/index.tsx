import React, { useState } from 'react';

import Banner from 'design-system/Banner';
import Divider from 'design-system/Divider';
import Modal from 'design-system/Modal';
import SegmentedTabs, {
  SegmentedTab,
  SegmentedTabList,
} from 'design-system/SegmentedTabs';
import Text from 'design-system/Text';

import { IPhasePermissionAction } from 'api/permissions/types';
import { fetchPermissionsPhaseCustomFields } from 'api/permissions_phase_custom_fields/usePermissionsPhaseCustomFields';
import { DemographicQuestion } from 'api/phase_permissions/types';
import usePhasePermissions from 'api/phase_permissions/usePhasePermissions';
import useUpdatePhasePermission from 'api/phase_permissions/useUpdatePhasePermission';

import { Changes } from 'components/admin/ActionForm/types';

import { useIntl } from 'utils/cl-intl';

import demographicsCardMessages from '../messages';

import DemographicsForm from './DemographicsForm';
import styles from './DemographicsModal.module.css';
import messages from './messages';
import shortActionLabel from './shortActionLabel';

interface Props {
  phaseId: string;
  actions: IPhasePermissionAction[];
  opened: boolean;
  onClose: () => void;
}

type Staged = Partial<Record<IPhasePermissionAction, Changes>>;
// Keep each action's questions in the order the manager chose.
type StagedQuestions = Partial<
  Record<IPhasePermissionAction, DemographicQuestion[]>
>;

const DemographicsModal = ({ phaseId, actions, opened, onClose }: Props) => {
  const { formatMessage } = useIntl();
  const [picked, setPicked] = useState<IPhasePermissionAction>();
  const [staged, setStaged] = useState<Staged>({});
  const [stagedQuestions, setStagedQuestions] = useState<StagedQuestions>({});
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState(false);
  const { data: permissions } = usePhasePermissions({ phaseId });
  const { mutateAsync: updatePermission } = useUpdatePhasePermission();

  const selected = picked && actions.includes(picked) ? picked : actions[0];
  const title = formatMessage(demographicsCardMessages.collectDemographicData);
  const permissionOf = (action: IPhasePermissionAction) =>
    permissions?.data.find(({ attributes }) => attributes.action === action);
  const permission = permissionOf(selected);
  const hasChanges =
    Object.values(staged).some((changes) => Object.keys(changes).length > 0) ||
    Object.keys(stagedQuestions).length > 0;

  const close = () => {
    setStaged({});
    setStagedQuestions({});
    setFailed(false);
    onClose();
  };

  const save = async () => {
    setSaving(true);
    setFailed(false);
    try {
      for (const action of actions) {
        const changes = staged[action] ?? {};
        if (!Object.keys(changes).length && !stagedQuestions[action]) continue;

        const current = permissionOf(action);
        if (!current) {
          setFailed(true);
          return;
        }

        const savedBehavior = current.attributes.custom_fields_behavior;
        const customAfterSave =
          (changes.custom_fields_behavior ?? savedBehavior) === 'custom';
        // Switching to custom questions starts from the questions shown,
        // which until then are the platform-wide ones, required or not.
        const switchingToCustom = customAfterSave && savedBehavior !== 'custom';
        let questions = customAfterSave ? stagedQuestions[action] : undefined;
        if (switchingToCustom && !questions) {
          const { data } = await fetchPermissionsPhaseCustomFields({
            phaseId,
            action,
          });
          questions = data.map(({ relationships, attributes }) => ({
            id: relationships.custom_field.data.id,
            required: attributes.required,
          }));
        }

        await updatePermission({
          permissionId: current.id,
          overrideInherited: current.attributes.inherited,
          phaseId,
          action,
          permission: questions
            ? { ...changes, custom_fields_behavior: 'custom' }
            : changes,
          demographicQuestions: questions,
        });
      }
      close();
    } catch {
      setFailed(true);
    } finally {
      setSaving(false);
    }
  };

  const form = permission && (
    <DemographicsForm
      // A new action starts from its own saved permission.
      key={selected}
      phaseId={phaseId}
      permission={permission}
      staged={staged[selected] ?? {}}
      onStage={(changes) =>
        setStaged((current) => ({
          ...current,
          [selected]: { ...current[selected], ...changes },
        }))
      }
      questions={stagedQuestions[selected]}
      onStageQuestions={(questions) =>
        setStagedQuestions((current) => ({
          ...current,
          [selected]: questions,
        }))
      }
    />
  );

  return (
    <Modal
      isOpen={opened}
      onOpenChange={(isOpen) => {
        if (!isOpen) close();
      }}
      isCloseDisabled={saving}
      size={560}
      title={title}
      primaryAction={{
        label: formatMessage(messages.save),
        isPending: saving,
        onPress: save,
      }}
      // Cancel shows once there is something to throw away.
      secondaryAction={
        hasChanges
          ? { label: formatMessage(messages.cancel), isDisabled: saving }
          : undefined
      }
    >
      <div className={styles.body}>
        <Text variant="ui" tone="secondary">
          {formatMessage(messages.collectDemographicDataDescription)}
        </Text>
        {actions.length > 1 && (
          <SegmentedTabs
            selectedKey={selected}
            onSelectionChange={(key) => {
              const action = actions.find((action) => action === key);
              if (action) setPicked(action);
            }}
          >
            <SegmentedTabList aria-label={title}>
              {actions.map((action) => (
                <SegmentedTab key={action} id={action}>
                  {formatMessage(shortActionLabel(action))}
                </SegmentedTab>
              ))}
            </SegmentedTabList>
          </SegmentedTabs>
        )}
        <Divider />
        {failed && (
          <Banner tone="error">{formatMessage(messages.saveFailed)}</Banner>
        )}
        {form}
      </div>
    </Modal>
  );
};

export default DemographicsModal;
