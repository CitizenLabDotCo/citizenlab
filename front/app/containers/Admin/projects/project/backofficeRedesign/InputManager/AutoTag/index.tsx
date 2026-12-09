import React, { useState } from 'react';

import useAutoTagRun from 'api/auto_tag_runs/useAutoTagRun';
import useUpdateIdeaTags from 'api/idea_tags/useUpdateIdeaTags';
import fetchAllIdeas from 'api/ideas/fetchAllIdeas';
import { IIdeaQueryParameters } from 'api/ideas/types';
import { IInputTopicData } from 'api/input_topics/types';
import useDeleteInputTopic from 'api/input_topics/useDeleteInputTopic';
import useInputTopics from 'api/input_topics/useInputTopics';
import useUpdateInputTopic from 'api/input_topics/useUpdateInputTopic';
import { IPhaseData } from 'api/phases/types';

import { Option } from '../OptionList';
import { ManagerFilters, SetFilters } from '../useManagerParams';

import AutoTagCard from './AutoTagCard';
import AutoTagModal from './AutoTagModal';
import MergeTagDialog from './MergeTagDialog';
import RenameTagModal from './RenameTagModal';
import TagList, { TagSourceCounts } from './TagList';
import usePendingTagDelete from './usePendingTagDelete';

type Filters = IIdeaQueryParameters<string | string[]>;

interface Props {
  phase: IPhaseData;
  projectId: string;
  // The phase's input term; surveys count responses.
  inputTerm: string;
  listFilters: Filters;
  allFilters: Filters;
  listedCount: number | undefined;
  allCount: number | undefined;
  isFiltered: boolean;
  countLabel: (count: number) => string;
  tagOptions: Option[];
  // The project's tags.
  tags: IInputTopicData[];
  // Inputs of the phase per tag, per tag those a person or AI tagged, and
  // those without a tag.
  tagCounts: Record<string, number> | undefined;
  tagSourceCounts: TagSourceCounts | undefined;
  untaggedCount: number | undefined;
  filters: ManagerFilters;
  setFilters: SetFilters;
  selectedIds: string[];
  // Why Auto-tag can't start, and how to make it possible.
  disabledReason?: string;
  isLocked?: boolean;
}

/** The side column's Auto-tag card, its tag list and its modals. */
const AutoTag = ({
  phase,
  projectId,
  inputTerm,
  tags,
  tagCounts,
  tagSourceCounts,
  untaggedCount,
  filters,
  setFilters,
  selectedIds,
  disabledReason,
  isLocked,
  ...modalProps
}: Props) => {
  const [opened, setOpened] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const [renaming, setRenaming] = useState<IInputTopicData | null>(null);
  const [merging, setMerging] = useState<{
    tag: IInputTopicData;
    into: IInputTopicData;
  } | null>(null);
  const { data: run } = useAutoTagRun(phase.id, { enabled: !isLocked });
  const { data: topics } = useInputTopics(projectId);
  const { mutate: deleteTopic } = useDeleteInputTopic();
  const { mutate: updateTags } = useUpdateIdeaTags();
  const { mutate: updateTopic } = useUpdateInputTopic();
  const pendingDelete = usePendingTagDelete((id, keepalive) =>
    deleteTopic({ projectId, id, keepalive })
  );
  // The card's pill counts the tags AI put on inputs of the phase.
  const aiTagsCount = tags.filter(
    (tag) =>
      tag.id !== pendingDelete.pending?.id &&
      (tagSourceCounts?.ai[tag.id] ?? 0) > 0
  ).length;

  // The list can't stay filtered by a tag that is gone.
  const dropFromFilter = (id: string) => {
    if (filters.topics.includes(id)) {
      setFilters({ topics: filters.topics.filter((topic) => topic !== id) });
    }
  };

  const addInputs = async (tag: IInputTopicData) => {
    const ideaIds =
      selectedIds.length > 0
        ? selectedIds
        : (await fetchAllIdeas(modalProps.listFilters)).map((idea) => idea.id);
    updateTags({ ideaIds, addTagIds: [tag.id] });
  };

  return (
    <>
      <AutoTagCard
        run={run?.data}
        countLabel={modalProps.countLabel}
        inputTerm={inputTerm}
        tagsCount={aiTagsCount}
        untaggedCount={untaggedCount}
        isExpanded={isExpanded}
        onExpandedChange={setIsExpanded}
        onOpen={() => setOpened(true)}
        disabledReason={disabledReason}
        isLocked={isLocked}
      >
        <TagList
          projectId={projectId}
          topics={tags}
          counts={tagCounts}
          sourceCounts={tagSourceCounts}
          total={modalProps.allCount}
          untaggedCount={untaggedCount}
          inputTerm={inputTerm}
          filters={filters}
          setFilters={setFilters}
          addCount={
            selectedIds.length > 0
              ? selectedIds.length
              : modalProps.listedCount ?? 0
          }
          onAddInputs={addInputs}
          onRename={setRenaming}
          onToggleVisibility={(tag) =>
            updateTopic({
              projectId,
              id: tag.id,
              internal: !tag.attributes.internal,
            })
          }
          onMerge={(tag, intoId) => {
            const into = tags.find((topic) => topic.id === intoId);
            if (into) setMerging({ tag, into });
          }}
          onDelete={(tag) => {
            dropFromFilter(tag.id);
            pendingDelete.remove(tag);
          }}
          pendingDelete={pendingDelete.pending}
          onUndoDelete={pendingDelete.undo}
          onAutoTag={() => setOpened(true)}
        />
      </AutoTagCard>
      {opened && (
        <AutoTagModal
          phaseId={phase.id}
          participationMethod={phase.attributes.participation_method}
          listFilters={modalProps.listFilters}
          allFilters={modalProps.allFilters}
          listedCount={modalProps.listedCount}
          allCount={modalProps.allCount}
          isFiltered={modalProps.isFiltered}
          countLabel={modalProps.countLabel}
          tagOptions={modalProps.tagOptions}
          onClose={() => setOpened(false)}
        />
      )}
      {merging && (
        <MergeTagDialog
          projectId={projectId}
          tag={merging.tag}
          into={merging.into}
          onClose={() => setMerging(null)}
          onMerged={() => {
            dropFromFilter(merging.tag.id);
            setMerging(null);
          }}
          onError={() => setMerging(null)}
        />
      )}
      {renaming && (
        <RenameTagModal
          projectId={projectId}
          tag={renaming}
          topics={topics?.data ?? []}
          onClose={() => setRenaming(null)}
        />
      )}
    </>
  );
};

export default AutoTag;
