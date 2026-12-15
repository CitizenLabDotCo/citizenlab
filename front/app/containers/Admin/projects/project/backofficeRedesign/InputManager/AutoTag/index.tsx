import React, { useRef, useState } from 'react';

import { useQueryClient } from '@tanstack/react-query';

import ActionStatus from 'design-system/ActionStatus';
import Badge from 'design-system/Badge';
import Disclosure from 'design-system/Disclosure';
import IconButton from 'design-system/IconButton';

import useAnalysisBackgroundTasks from 'api/analysis_background_tasks/useAnalysisBackgroundTasks';
import ideasKeys from 'api/ideas/keys';
import { IIdeaQueryParameters } from 'api/ideas/types';
import ideaFilterCountsKeys from 'api/ideas_filter_counts/keys';
import { IInputTopicData } from 'api/input_topics/types';
import useDeleteInputTopic from 'api/input_topics/useDeleteInputTopic';
import useUpdateInputTopic from 'api/input_topics/useUpdateInputTopic';
import phaseAutoTagsKeys from 'api/phase_auto_tags/keys';
import { IAutoTagData } from 'api/phase_auto_tags/types';
import useDeleteAutoTag from 'api/phase_auto_tags/useDeleteAutoTag';
import useInvalidateAutoTags from 'api/phase_auto_tags/useInvalidateAutoTags';
import usePhaseAutoTags from 'api/phase_auto_tags/usePhaseAutoTags';
import { IPhaseData } from 'api/phases/types';

import useFeatureFlag from 'hooks/useFeatureFlag';
import useOnQueryFetched from 'hooks/useOnQueryFetched';

import inputTermMessages from 'containers/Admin/projects/project/inputTerm/messages';
import InputTopicModal from 'containers/Admin/projects/project/topics/InputTopicModal';

import { useIntl } from 'utils/cl-intl';

import { ManagerFilters, SetFilters } from '../useManagerParams';

import styles from './AutoTag.module.css';
import AutoTagCard from './AutoTagCard';
import { isActive, latestAutoTagging } from './autoTaggingTask';
import AutoTagList from './AutoTagList';
import AutoTagModal from './AutoTagModal';
import DeleteTagDialog, { TagToDelete } from './DeleteTagDialog';
import messages from './messages';
import RenameTagModal from './RenameTagModal';
import TagList from './TagList';
import useAddInputsToTag from './useAddInputsToTag';

type Filters = IIdeaQueryParameters<string | string[]>;

// The project's tags, on the inputs of methods that have them.
interface ProjectTags {
  tags: IInputTopicData[];
  // Inputs of the phase per tag.
  counts: Record<string, number> | undefined;
}

interface Props {
  phase: IPhaseData;
  projectId: string;
  // The phase's input term; surveys count responses.
  inputTerm: string;
  projectTags?: ProjectTags;
  // Inputs of the phase per auto tag.
  autoTagCounts: Record<string, number> | undefined;
  listFilters: Filters;
  listedCount: number | undefined;
  allCount: number | undefined;
  filters: ManagerFilters;
  setFilters: SetFilters;
  selectedIds: string[];
  // Why Auto-tag can't start, and how to make it possible.
  disabledReason?: string;
  isLocked?: boolean;
}

/**
 * The side column's tag cards. Auto-tag, the AI analysis's auto-tagging,
 * opens its modal. Manage tags lists the project's tags, as in the phase's
 * tag settings, and the auto tags of the phase's main analysis, to rename,
 * delete, add and filter by.
 */
const AutoTag = ({
  phase,
  projectId,
  inputTerm,
  projectTags,
  autoTagCounts,
  listFilters,
  listedCount,
  allCount,
  filters,
  setFilters,
  selectedIds,
  disabledReason,
  isLocked,
}: Props) => {
  const { formatMessage } = useIntl();
  const queryClient = useQueryClient();
  const plan = {
    analysis: useFeatureFlag({ name: 'analysis', onlyCheckAllowed: true }),
    advancedAutotagging: useFeatureFlag({
      name: 'advanced_autotagging',
      onlyCheckAllowed: true,
    }),
  };
  const [opened, setOpened] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const [editing, setEditing] = useState<IInputTopicData | null>(null);
  const [renaming, setRenaming] = useState<IAutoTagData | null>(null);
  // A project tag or an auto tag whose delete waits for confirmation.
  const [tagToDelete, setTagToDelete] = useState<
    (TagToDelete & { isAutoTag: boolean }) | null
  >(null);
  const [isWatchingRun, setIsWatchingRun] = useState(false);

  const { data: phaseAutoTags } = usePhaseAutoTags({ phaseId: phase.id });
  const analysisId = phaseAutoTags?.meta.analysis_id ?? null;
  const autoTags = phaseAutoTags?.data ?? [];
  const backgroundTasks = useAnalysisBackgroundTasks(analysisId ?? undefined);
  const task = latestAutoTagging(backgroundTasks.data);
  const isRunning = !!task && isActive(task);

  const { mutate: deleteTopic, isPending: isDeletingTopic } =
    useDeleteInputTopic();
  const { mutateAsync: updateTopic } = useUpdateInputTopic();
  const { mutate: deleteAutoTag, isPending: isDeletingAutoTag } =
    useDeleteAutoTag();
  const invalidateAutoTags = useInvalidateAutoTags();
  // Focus goes back here when the status of an "Add inputs" goes.
  const tagListRef = useRef<HTMLDivElement>(null);
  const addInputs = useAddInputsToTag({
    listFilters,
    selectedIds,
    inputTerm,
    container: tagListRef,
  });

  // The dialog stays open until the tag is gone, as on the project's tag
  // settings. Then the list can't stay filtered by it.
  const deleteTag = ({
    id,
    isAutoTag,
  }: TagToDelete & { isAutoTag: boolean }) => {
    if (isAutoTag) {
      if (!analysisId) return;

      deleteAutoTag(
        { analysisId, id },
        {
          onSuccess: () => {
            if (filters.autoTags.includes(id)) {
              setFilters({
                autoTags: filters.autoTags.filter((tagId) => tagId !== id),
              });
            }
            setTagToDelete(null);
          },
        }
      );
      return;
    }

    deleteTopic(
      { projectId, id },
      {
        onSuccess: () => {
          // The tag goes off its inputs too.
          queryClient.invalidateQueries({ queryKey: ideasKeys.lists() });
          queryClient.invalidateQueries({ queryKey: ideasKeys.items() });
          queryClient.invalidateQueries({
            queryKey: ideaFilterCountsKeys.items(),
          });

          if (filters.topics.includes(id)) {
            setFilters({
              topics: filters.topics.filter((tagId) => tagId !== id),
            });
          }
          setTagToDelete(null);
        },
      }
    );
  };

  // A run fills the auto tags as it goes, polled by the background tasks.
  // Once it ends, the counts and the lists filtered by auto tag refresh too.
  // Watched from its launch, so a run done before the first poll counts, and
  // from a poll that finds one running, such as after a reload.
  if (isRunning && !isWatchingRun) setIsWatchingRun(true);
  useOnQueryFetched(backgroundTasks, () => {
    if (!isWatchingRun) return;

    if (isRunning) {
      queryClient.invalidateQueries({ queryKey: phaseAutoTagsKeys.all() });
    } else {
      setIsWatchingRun(false);
      invalidateAutoTags();
    }
  });

  const tagsCount = (projectTags?.tags.length ?? 0) + autoTags.length;

  return (
    <>
      <AutoTagCard
        task={task}
        autoTagsCount={autoTags.length}
        onOpen={() => setOpened(true)}
        tooltip={formatMessage(messages.autoTagCardTip, {
          nouns: formatMessage(inputTermMessages.plural, { term: inputTerm }),
        })}
        disabledReason={disabledReason}
        isLocked={isLocked}
      />
      {/* Manage tags shows while there are tags, except during an Auto-tag run,
          as the tag list always did. */}
      {!isRunning && tagsCount > 0 && (
        <Disclosure
          title={formatMessage(messages.manageTags)}
          summary={
            <Badge>
              {formatMessage(messages.tagsCount, { count: tagsCount })}
            </Badge>
          }
          keepSummary
          isExpanded={isExpanded}
          onExpandedChange={setIsExpanded}
        >
          <div className={styles.tagListCard} ref={tagListRef}>
            {addInputs.feedback && (
              <ActionStatus
                state={addInputs.feedback.state}
                message={addInputs.feedback.message}
                onDismiss={addInputs.dismiss}
              />
            )}
            {projectTags && (
              <TagList
                projectId={projectId}
                topics={projectTags.tags}
                counts={projectTags.counts}
                total={allCount}
                inputTerm={inputTerm}
                filters={filters}
                setFilters={setFilters}
                addCount={
                  selectedIds.length > 0 ? selectedIds.length : listedCount ?? 0
                }
                onAddInputs={addInputs.add}
                onEdit={setEditing}
                onDelete={(tag) => setTagToDelete({ ...tag, isAutoTag: false })}
              />
            )}
            {autoTags.length > 0 && (
              <AutoTagList
                tags={autoTags}
                counts={autoTagCounts}
                inputTerm={inputTerm}
                filters={filters}
                setFilters={setFilters}
                onRename={setRenaming}
                onDelete={(tag) => setTagToDelete({ ...tag, isAutoTag: true })}
              />
            )}
            <div className={styles.tagListFooter}>
              <IconButton
                icon="info-16"
                aria-label={formatMessage(messages.howToWorkWithAi)}
                href={formatMessage(messages.aiSupportArticleLink)}
                target="_blank"
              />
            </div>
          </div>
        </Disclosure>
      )}
      {opened && (
        <AutoTagModal
          phaseId={phase.id}
          participationMethod={phase.attributes.participation_method}
          inputTerm={inputTerm}
          analysisId={analysisId}
          autoTags={autoTags}
          plan={plan}
          onLaunched={() => setIsWatchingRun(true)}
          onClose={() => setOpened(false)}
        />
      )}
      <InputTopicModal
        topic={editing}
        opened={!!editing}
        close={() => setEditing(null)}
        onSubmit={async (values) => {
          if (!editing) return;
          await updateTopic({ projectId, id: editing.id, ...values });
        }}
        variant="panel"
      />
      <DeleteTagDialog
        tag={tagToDelete}
        isPending={isDeletingTopic || isDeletingAutoTag}
        onClose={() => setTagToDelete(null)}
        onConfirm={() => {
          if (tagToDelete) deleteTag(tagToDelete);
        }}
      />
      {renaming && analysisId && (
        <RenameTagModal
          analysisId={analysisId}
          tag={{ id: renaming.id, name: renaming.attributes.name }}
          onClose={() => setRenaming(null)}
        />
      )}
    </>
  );
};

export default AutoTag;
