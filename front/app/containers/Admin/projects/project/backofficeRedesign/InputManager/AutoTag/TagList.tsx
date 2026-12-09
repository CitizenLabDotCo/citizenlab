import React, { useState } from 'react';

import Button from 'design-system/Button';
import IconButton from 'design-system/IconButton';
import InlineStatus from 'design-system/InlineStatus';
import NewTagField from 'design-system/NewTagField';
import TagFilterRow from 'design-system/TagFilterRow';

import { IInputTopicData } from 'api/input_topics/types';
import useAddInputTopic from 'api/input_topics/useAddInputTopic';

import useAppConfigurationLocales, {
  createMultiloc,
} from 'hooks/useAppConfigurationLocales';
import useLocalize from 'hooks/useLocalize';

import { useIntl } from 'utils/cl-intl';

import { ManagerFilters, SetFilters } from '../useManagerParams';
import { isInternal } from '../useTagOptions';
import { toggled } from '../utils';

import styles from './AutoTag.module.css';
import messages from './messages';
import { isTagNameTaken } from './tagNames';
import TagRowMenu from './TagRowMenu';
import { PendingDelete } from './usePendingTagDelete';

export interface TagSourceCounts {
  people: Record<string, number>;
  ai: Record<string, number>;
}

interface Props {
  projectId: string;
  // The project's tags, listed here, whose names a new tag can't take.
  topics: IInputTopicData[];
  // Inputs of the phase per tag, and per tag those a person or AI tagged.
  counts: Record<string, number> | undefined;
  sourceCounts: TagSourceCounts | undefined;
  total: number | undefined;
  untaggedCount: number | undefined;
  inputTerm: string;
  filters: ManagerFilters;
  setFilters: SetFilters;
  // What "Add the N ideas to this tag" adds: the ticked rows, else the list.
  addCount: number;
  onAddInputs: (tag: IInputTopicData) => void;
  onRename: (tag: IInputTopicData) => void;
  onToggleVisibility: (tag: IInputTopicData) => void;
  onMerge: (tag: IInputTopicData, intoId: string) => void;
  onDelete: (tag: PendingDelete) => void;
  pendingDelete: PendingDelete | null;
  onUndoDelete: () => void;
  onAutoTag: () => void;
  // Why Auto-tag can't start, such as a plan without it.
  autoTagDisabledReason?: string;
}

/**
 * The open Auto-tag card: the phase's inputs by tag, most used first. Each tag
 * says whether residents see it and how many inputs people and AI tagged. A
 * row filters the list by it, in step with the Tags filter.
 */
const TagList = ({
  projectId,
  topics,
  counts,
  sourceCounts,
  total,
  untaggedCount,
  inputTerm,
  filters,
  setFilters,
  addCount,
  onAddInputs,
  onRename,
  onToggleVisibility,
  onMerge,
  onDelete,
  pendingDelete,
  onUndoDelete,
  onAutoTag,
  autoTagDisabledReason,
}: Props) => {
  const { formatMessage } = useIntl();
  const localize = useLocalize();
  const locales = useAppConfigurationLocales();
  const [newName, setNewName] = useState('');
  const [newNameError, setNewNameError] = useState<string>();
  const { mutate: addTag, isPending: isAdding } = useAddInputTopic();

  const selected = filters.topics;
  const countOf = (tag: IInputTopicData) => counts?.[tag.id] ?? 0;
  const sorted = [...topics].sort((a, b) => countOf(b) - countOf(a));
  const largest = Math.max(1, ...sorted.map(countOf));
  const nameOf = (tag: IInputTopicData) =>
    localize(tag.attributes.full_title_multiloc);

  const showTag = (id: string, isCurrent: boolean) =>
    setFilters({ untagged: false, topics: isCurrent ? [] : [id] });

  // A tag with subtags can't be merged: they would lose their place.
  const mergeTargets = (tag: IInputTopicData) =>
    tag.attributes.children_count > 0
      ? undefined
      : sorted
          .filter((other) => other.id !== tag.id)
          .map((other) => ({ id: other.id, name: nameOf(other) }));

  const add = () => {
    const name = newName.trim();
    if (isTagNameTaken(name, topics)) {
      setNewNameError(formatMessage(messages.tagNameTaken));
      return;
    }

    // A tag added here has a name, not a translation, as Auto-tag makes
    // them, and starts internal: a manager shows it to residents.
    addTag(
      {
        projectId,
        title_multiloc: createMultiloc((locales ?? []).slice(0, 1), () => name),
        description_multiloc: {},
        internal: true,
      },
      {
        onSuccess: () => setNewName(''),
        onError: () => setNewNameError(formatMessage(messages.tagChangeFailed)),
      }
    );
  };

  return (
    <div className={styles.tagListCard}>
      <div
        className={styles.tagRows}
        role="group"
        aria-label={formatMessage(messages.tagsList)}
      >
        <TagFilterRow
          label={formatMessage(messages.allInputsRow, { inputTerm })}
          count={total ?? 0}
          isCurrent={!filters.untagged && selected.length === 0}
          onPress={() => setFilters({ untagged: false, topics: [] })}
        />
        <TagFilterRow
          label={formatMessage(messages.untaggedRow, { inputTerm })}
          count={untaggedCount ?? 0}
          isCurrent={!!filters.untagged}
          onPress={() =>
            setFilters({ untagged: !filters.untagged, topics: [] })
          }
        />
        {sorted.map((tag) => {
          const name = nameOf(tag);
          const internal = isInternal(tag, topics);

          if (pendingDelete?.id === tag.id) {
            return (
              <div key={tag.id} className={styles.deletedRow}>
                <InlineStatus
                  message={formatMessage(messages.tagDeleted, { tag: name })}
                  action={{
                    label: formatMessage(messages.undo),
                    onPress: onUndoDelete,
                  }}
                />
              </div>
            );
          }

          const isSelected = selected.includes(tag.id);
          const isCurrent = isSelected && selected.length === 1;
          return (
            <TagFilterRow
              key={tag.id}
              label={name}
              count={countOf(tag)}
              share={countOf(tag) / largest}
              isCurrent={isCurrent}
              icon={
                internal
                  ? {
                      name: 'lock-16',
                      label: formatMessage(messages.internalTag),
                    }
                  : {
                      name: 'eye-16',
                      label: formatMessage(messages.shownToResidents),
                    }
              }
              detail={
                sourceCounts &&
                formatMessage(messages.tagSourceCounts, {
                  people: sourceCounts.people[tag.id] ?? 0,
                  ai: sourceCounts.ai[tag.id] ?? 0,
                })
              }
              onPress={() => showTag(tag.id, isCurrent)}
              filterCheck={{
                isSelected,
                label: formatMessage(messages.addTagToFilter, { tag: name }),
                onChange: () =>
                  setFilters({
                    untagged: false,
                    topics: toggled(selected, tag.id),
                  }),
              }}
              actions={
                <TagRowMenu
                  addCount={addCount}
                  inputTerm={inputTerm}
                  isInternal={internal}
                  mergeTargets={mergeTargets(tag)}
                  onAddInputs={() => onAddInputs(tag)}
                  onRename={() => onRename(tag)}
                  onToggleVisibility={() => onToggleVisibility(tag)}
                  onMerge={(intoId) => onMerge(tag, intoId)}
                  onDelete={() => onDelete({ id: tag.id, name })}
                />
              }
            />
          );
        })}
      </div>
      <NewTagField
        label={formatMessage(messages.addTag)}
        value={newName}
        onChange={(value) => {
          setNewName(value);
          setNewNameError(undefined);
        }}
        onAdd={add}
        errorMessage={newNameError}
        isPending={isAdding}
      />
      <div className={styles.tagListFooter}>
        <Button
          variant="secondary"
          size={32}
          icon="sparkle-16"
          onPress={onAutoTag}
          disabledReason={autoTagDisabledReason}
        >
          {formatMessage(messages.autoTag)}
        </Button>
        <IconButton
          icon="info-16"
          aria-label={formatMessage(messages.howToWorkWithAi)}
          href={formatMessage(messages.aiSupportArticleLink)}
          target="_blank"
        />
      </div>
    </div>
  );
};

export default TagList;
