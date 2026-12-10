import React, { useState } from 'react';

import { useQueryClient } from '@tanstack/react-query';

import Banner from 'design-system/Banner';
import Divider from 'design-system/Divider';
import Modal from 'design-system/Modal';
import SegmentedTabs, {
  SegmentedTab,
  SegmentedTabList,
} from 'design-system/SegmentedTabs';
import Text from 'design-system/Text';

import { IPermissionData, IPhasePermissionAction } from 'api/permissions/types';
import permissionsPhaseCustomFieldsKeys from 'api/permissions_phase_custom_fields/keys';
import useAddPermissionsPhaseCustomField from 'api/permissions_phase_custom_fields/useAddPermissionsPhaseCustomField';
import useDeletePermissionsPhaseCustomField from 'api/permissions_phase_custom_fields/useDeletePermissionsPhaseCustomField';
import { fetchPermissionsPhaseCustomFields } from 'api/permissions_phase_custom_fields/usePermissionsPhaseCustomFields';
import useOverridePhasePermission from 'api/phase_permissions/useOverridePhasePermission';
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
// The custom field ids of the questions the admin wants, in order.
type StagedQuestions = Partial<Record<IPhasePermissionAction, string[]>>;

const DemographicsModal = ({ phaseId, actions, opened, onClose }: Props) => {
  const { formatMessage } = useIntl();
  const [picked, setPicked] = useState<IPhasePermissionAction>();
  const [staged, setStaged] = useState<Staged>({});
  const [stagedQuestions, setStagedQuestions] = useState<StagedQuestions>({});
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState(false);
  const { data: permissions } = usePhasePermissions({ phaseId });
  const { mutateAsync: overridePermission } = useOverridePhasePermission();
  const { mutateAsync: updatePermission } = useUpdatePhasePermission();
  const queryClient = useQueryClient();

  const selected = picked && actions.includes(picked) ? picked : actions[0];
  // Both write by the action given to each call; the list cache of every
  // action is refreshed after saving.
  const { mutateAsync: addQuestion } = useAddPermissionsPhaseCustomField({
    phaseId,
    action: selected,
  });
  const { mutateAsync: deleteQuestion } = useDeletePermissionsPhaseCustomField({
    phaseId,
    action: selected,
  });
  const title = formatMessage(demographicsCardMessages.collectDemographicData);
  const permissionOf = (action: IPhasePermissionAction) =>
    permissions?.data.find(({ attributes }) => attributes.action === action);
  const permission = permissionOf(selected);
  const hasChanges =
    Object.values(staged).some((changes) => Object.keys(changes).length > 0) ||
    Object.keys(stagedQuestions).length > 0;

  // A permission that follows the platform defaults is saved as its own copy
  // first; only that copy can change.
  const ensureOverridden = async (
    action: IPhasePermissionAction
  ): Promise<IPermissionData> => {
    const current = permissionOf(action);
    if (current && !current.attributes.inherited) return current;
    const { data } = await overridePermission({ phaseId, action });
    return data;
  };

  const close = () => {
    setStaged({});
    setStagedQuestions({});
    setFailed(false);
    onClose();
  };

  const listQuestions = async (action: IPhasePermissionAction) =>
    (await fetchPermissionsPhaseCustomFields({ phaseId, action })).data;

  // Makes the saved custom questions match the wanted ones. A question
  // copied from the platform-wide ones keeps whether it is required.
  const syncQuestions = async (
    action: IPhasePermissionAction,
    permissionId: string,
    wanted: string[],
    requiredById: Map<string, boolean>
  ) => {
    const current = await listQuestions(action);
    const currentIds = current.map(
      ({ relationships }) => relationships.custom_field.data.id
    );
    for (const question of current) {
      const customFieldId = question.relationships.custom_field.data.id;
      if (wanted.includes(customFieldId)) continue;
      await deleteQuestion({
        id: question.id,
        permission_id: permissionId,
        custom_field_id: customFieldId,
      });
    }
    for (const customFieldId of wanted) {
      if (currentIds.includes(customFieldId)) continue;
      await addQuestion({
        custom_field_id: customFieldId,
        required: requiredById.get(customFieldId) ?? false,
        phaseId,
        action,
      });
    }
  };

  const save = async () => {
    setSaving(true);
    setFailed(false);
    try {
      for (const action of actions) {
        const changes = staged[action] ?? {};
        const savedBehavior =
          permissionOf(action)?.attributes.custom_fields_behavior;
        const customAfterSave =
          (changes.custom_fields_behavior ?? savedBehavior) === 'custom';
        // Switching to custom questions starts from the questions shown,
        // which until then are the platform-wide ones, required or not.
        const switchingToCustom = customAfterSave && savedBehavior !== 'custom';
        const platformWide = switchingToCustom
          ? await listQuestions(action)
          : [];
        const requiredById = new Map(
          platformWide.map(({ relationships, attributes }) => [
            relationships.custom_field.data.id,
            attributes.required,
          ])
        );
        const wanted =
          stagedQuestions[action] ??
          (switchingToCustom ? [...requiredById.keys()] : undefined);
        const changesSettings = Object.keys(changes).length > 0;
        if (!changesSettings && !wanted) continue;

        const saved = await ensureOverridden(action);
        if (changesSettings) {
          await updatePermission({
            permissionId: saved.id,
            phaseId,
            action,
            permission: changes,
          });
        }
        if (customAfterSave && wanted) {
          await syncQuestions(action, saved.id, wanted, requiredById);
        }
      }
      await queryClient.invalidateQueries({
        queryKey: permissionsPhaseCustomFieldsKeys.all(),
      });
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
      questionIds={stagedQuestions[selected]}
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
