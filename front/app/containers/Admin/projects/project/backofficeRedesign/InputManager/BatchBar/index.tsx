import React, { useState } from 'react';

import AlertDialog from 'design-system/AlertDialog';
import Button from 'design-system/Button';
import IconButton from 'design-system/IconButton';
import { ListBoxOption } from 'design-system/ListBox';
import Menu, {
  MenuItem,
  MenuTrigger,
  SubmenuTrigger,
} from 'design-system/Menu';
import { DialogTrigger } from 'design-system/Popover';
import SelectionBar from 'design-system/SelectionBar';
import TagPicker from 'design-system/TagPicker';
import Text from 'design-system/Text';
import { Key } from 'design-system/types';

import { IIdeaData } from 'api/ideas/types';
import useAuthUser from 'api/me/useAuthUser';

import { ManagerType } from 'components/admin/PostManager';
import useAssigneeOptions, {
  UNASSIGNED,
} from 'components/admin/PostManager/useAssigneeOptions';
import warningModalMessages from 'components/WarningModal/messages';

import { useIntl } from 'utils/cl-intl';
import { getFullName } from 'utils/textUtils';

import messages from '../messages';
import NotSpamButton from '../NotSpamButton';
import OptionList, { Option } from '../OptionList';
import useBin from '../useBin';
import useInputTermLabels from '../useInputTermLabels';
import usePickerOptions from '../usePickerOptions';
import { phaseIds, topicIds } from '../utils';

import OfficialUpdateModal, {
  OfficialUpdateDraft,
} from './OfficialUpdateModal';
import StatusPicker from './StatusPicker';
import useBatchActions, { BatchAttribute } from './useBatchActions';
import { BatchFeedback } from './useBatchFeedback';

interface Props {
  type: ManagerType;
  projectId: string;
  ideas: IIdeaData[];
  onUpdated: (ideas: IIdeaData[], attribute: BatchAttribute) => void;
  onFeedback: (feedback: BatchFeedback) => void;
  onClear: () => void;
  onDeleted: (ideaIds: string[]) => void;
  onUpdatePosted: (postedIds: string[], allPosted: boolean) => void;
  updateDraft: OfficialUpdateDraft;
  onUpdateDraftChange: (draft: OfficialUpdateDraft) => void;
  isSelectingAll: boolean;
  selectAllFailed: boolean;
}

const shared = (ideas: IIdeaData[], values: (idea: IIdeaData) => string[]) =>
  ideas.length === 0
    ? []
    : values(ideas[0]).filter((value) =>
        ideas.every((idea) => values(idea).includes(value))
      );

// The pickers report a value; the status line names what was picked.
const withLabel =
  (options: Option[], action: (value: string, label: string) => void) =>
  (value: string) => {
    const option = options.find((candidate) => candidate.value === value);
    if (option) action(value, option.label);
  };

const BatchBar = ({
  type,
  projectId,
  ideas,
  onUpdated,
  onFeedback,
  onClear,
  onDeleted,
  onUpdatePosted,
  updateDraft,
  onUpdateDraftChange,
  isSelectingAll,
  selectAllFailed,
}: Props) => {
  const { formatMessage } = useIntl();
  const { inputTerm } = useInputTermLabels();
  const { canBin, binExplanation } = useBin();
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [officialUpdateOpen, setOfficialUpdateOpen] = useState(false);
  const { statusOptions, tagOptions, phaseOptions } = usePickerOptions(
    type,
    projectId
  );
  const assigneeOptions = useAssigneeOptions(projectId, getFullName);
  const { data: authUser } = useAuthUser();
  const {
    setStatus,
    assign,
    toggleTag,
    copyToPhase,
    postOfficialUpdate,
    deleteAll,
    isDeleting,
  } = useBatchActions({
    ideas,
    inputTerm,
    onFeedback,
    onUpdated,
    onDeleted: (ideaIds) => {
      setDeleteModalOpen(false);
      onDeleted(ideaIds);
    },
    onUpdatePosted,
  });

  const statusIds = (idea: IIdeaData) => {
    const id = idea.relationships.idea_status.data?.id;
    return id ? [id] : [];
  };
  const assigneeIds = (idea: IIdeaData) => [
    idea.relationships.assignee?.data?.id ?? UNASSIGNED,
  ];
  const sharedPhases = shared(ideas, phaseIds);
  const sharedTags = shared(ideas, topicIds);
  const isSingle = ideas.length === 1;

  // The picker reports the whole new selection; each tag that changed is toggled.
  const handleTagsChange = (keys: Set<Key>) => {
    tagOptions
      .map((option) => option.value)
      .filter((tagId) => keys.has(tagId) !== sharedTags.includes(tagId))
      .forEach(withLabel(tagOptions, toggleTag));
  };

  return (
    <>
      <SelectionBar count={ideas.length} onClearSelection={onClear}>
        {selectAllFailed && (
          <Text as="span" variant="small" tone="danger" role="alert">
            {formatMessage(messages.selectAllFailed)}
          </Text>
        )}

        {/* The actions wait for every page, so they reach all of them. */}
        {isSelectingAll ? (
          <Text as="span" variant="small" tone="secondary" role="status">
            {formatMessage(messages.selectingAll)}
          </Text>
        ) : (
          <>
            <StatusPicker
              options={statusOptions}
              selected={shared(ideas, statusIds)}
              onSelect={withLabel(statusOptions, setStatus)}
            />

            <MenuTrigger>
              <Button size={28} isCompact icon="user-16">
                {formatMessage(messages.batchAssign)}
              </Button>
              <OptionList
                aria-label={formatMessage(messages.batchAssign)}
                options={assigneeOptions}
                selected={shared(ideas, assigneeIds)}
                onToggle={withLabel(assigneeOptions, (assigneeId, name) =>
                  assign(assigneeId, {
                    name,
                    isCurrentUser: assigneeId === authUser?.data.id,
                  })
                )}
                selectionMode="single"
              />
            </MenuTrigger>

            <DialogTrigger>
              <Button size={28} isCompact icon="tag-16">
                {formatMessage(messages.batchTags)}
              </Button>
              <TagPicker
                aria-label={formatMessage(messages.batchTags)}
                items={tagOptions.map((option) => ({
                  id: option.value,
                  label: option.label,
                }))}
                selectedKeys={new Set(sharedTags)}
                onSelectionChange={handleTagsChange}
              >
                {(tag) => (
                  <ListBoxOption id={tag.id}>{tag.label}</ListBoxOption>
                )}
              </TagPicker>
            </DialogTrigger>

            {ideas.some((idea) => idea.attributes.likely_spam) && (
              <NotSpamButton
                ideaIds={ideas.map((idea) => idea.id)}
                onFeedback={onFeedback}
                onDone={onClear}
                isCompact
              />
            )}

            <MenuTrigger>
              <IconButton
                variant="bordered"
                icon="more-horizontal-16"
                aria-label={formatMessage(messages.moreActions)}
              />
              <Menu aria-label={formatMessage(messages.moreActions)}>
                {type === 'ProjectIdeas' &&
                  (phaseOptions.length > 0 ? (
                    <SubmenuTrigger>
                      <MenuItem id="copyToPhase" icon="arrow-right-16">
                        {formatMessage(messages.copyToPhase)}
                      </MenuItem>
                      <OptionList
                        aria-label={formatMessage(messages.copyToPhase)}
                        options={phaseOptions.map((option) => ({
                          ...option,
                          disabled: sharedPhases.includes(option.value),
                        }))}
                        selected={sharedPhases}
                        onToggle={withLabel(phaseOptions, copyToPhase)}
                      />
                    </SubmenuTrigger>
                  ) : (
                    // Outside a submenu trigger: a reason alone doesn't stop
                    // the submenu opening.
                    <MenuItem
                      id="copyToPhase"
                      icon="arrow-right-16"
                      disabledReason={formatMessage(
                        messages.noOtherPhasesForTerms,
                        { inputTerm }
                      )}
                    >
                      {formatMessage(messages.copyToPhase)}
                    </MenuItem>
                  ))}
                <MenuItem
                  id="officialUpdate"
                  icon="message-square-16"
                  onAction={() => setOfficialUpdateOpen(true)}
                >
                  {formatMessage(messages.officialUpdate)}
                </MenuItem>
                <MenuItem
                  id="delete"
                  icon="trash-2-16"
                  variant="danger"
                  onAction={() => setDeleteModalOpen(true)}
                >
                  {formatMessage(messages.delete)}
                </MenuItem>
              </Menu>
            </MenuTrigger>
          </>
        )}
      </SelectionBar>

      <OfficialUpdateModal
        inputTerm={inputTerm}
        count={ideas.length}
        isOpen={officialUpdateOpen}
        onOpenChange={setOfficialUpdateOpen}
        draft={updateDraft}
        onDraftChange={onUpdateDraftChange}
        onSend={postOfficialUpdate}
      />

      <AlertDialog
        isOpen={deleteModalOpen}
        onOpenChange={setDeleteModalOpen}
        isPending={isDeleting}
        title={
          isSingle
            ? formatMessage(messages.deleteTermTitle, { inputTerm })
            : formatMessage(messages.deleteTermsTitle3, {
                inputTerm,
                count: ideas.length,
              })
        }
        confirmLabel={formatMessage(warningModalMessages.confirm)}
        onConfirm={deleteAll}
      >
        {canBin
          ? binExplanation(ideas.length)
          : isSingle
          ? formatMessage(messages.deleteTermExplanation, { inputTerm })
          : formatMessage(messages.deleteTermsExplanation, { inputTerm })}
      </AlertDialog>
    </>
  );
};

export default BatchBar;
