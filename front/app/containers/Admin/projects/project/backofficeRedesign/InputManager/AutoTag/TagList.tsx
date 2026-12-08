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
import { toggled } from '../utils';

import styles from './AutoTag.module.css';
import messages from './messages';
import { isTagNameTaken } from './tagNames';
import TagRowMenu from './TagRowMenu';
import { PendingDelete } from './usePendingTagDelete';

interface Props {
  projectId: string;
  autoTags: IInputTopicData[];
  // All the project's tags, whose names a new tag can't take.
  topics: IInputTopicData[];
  // Inputs of the phase per tag.
  counts: Record<string, number> | undefined;
  total: number | undefined;
  untaggedCount: number | undefined;
  inputTerm: string;
  filters: ManagerFilters;
  setFilters: SetFilters;
  // What "Add the N ideas to this tag" adds: the ticked rows, else the list.
  addCount: number;
  onAddInputs: (tag: IInputTopicData) => void;
  onRename: (tag: IInputTopicData) => void;
  onDelete: (tag: PendingDelete) => void;
  pendingDelete: PendingDelete | null;
  onUndoDelete: () => void;
  onAutoTag: () => void;
}

/**
 * The open Auto-tag card: the phase's inputs by auto tag, most used first. A
 * row filters the list by it, in step with the Auto tags filter.
 */
const TagList = ({
  projectId,
  autoTags,
  topics,
  counts,
  total,
  untaggedCount,
  inputTerm,
  filters,
  setFilters,
  addCount,
  onAddInputs,
  onRename,
  onDelete,
  pendingDelete,
  onUndoDelete,
  onAutoTag,
}: Props) => {
  const { formatMessage } = useIntl();
  const localize = useLocalize();
  const locales = useAppConfigurationLocales();
  const [newName, setNewName] = useState('');
  const [newNameError, setNewNameError] = useState<string>();
  const { mutate: addTag, isPending: isAdding } = useAddInputTopic();

  const autoTagIds = autoTags.map((tag) => tag.id);
  const selected = filters.topics.filter((id) => autoTagIds.includes(id));
  const otherTopics = filters.topics.filter((id) => !autoTagIds.includes(id));
  const countOf = (tag: IInputTopicData) => counts?.[tag.id] ?? 0;
  const sorted = [...autoTags].sort((a, b) => countOf(b) - countOf(a));
  const largest = Math.max(1, ...sorted.map(countOf));

  const showTag = (id: string, isCurrent: boolean) =>
    setFilters({
      untagged: false,
      topics: isCurrent ? otherTopics : [...otherTopics, id],
    });

  const add = () => {
    const name = newName.trim();
    if (isTagNameTaken(name, topics)) {
      setNewNameError(formatMessage(messages.tagNameTaken));
      return;
    }

    // An auto tag has a name, not a translation, as Auto-tag makes them.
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
        aria-label={formatMessage(messages.tagList)}
      >
        <TagFilterRow
          label={formatMessage(messages.allInputsRow, { inputTerm })}
          count={total ?? 0}
          isCurrent={!filters.untagged && selected.length === 0}
          onPress={() => setFilters({ untagged: false, topics: otherTopics })}
        />
        <TagFilterRow
          label={formatMessage(messages.untaggedRow, { inputTerm })}
          count={untaggedCount ?? 0}
          isCurrent={!!filters.untagged}
          onPress={() =>
            setFilters({ untagged: !filters.untagged, topics: otherTopics })
          }
        />
        {sorted.map((tag) => {
          const name = localize(tag.attributes.full_title_multiloc);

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
              labelTooltip={formatMessage(messages.madeByAutoTag)}
              onPress={() => showTag(tag.id, isCurrent)}
              filterCheck={{
                isSelected,
                label: formatMessage(messages.addTagToFilter, { tag: name }),
                onChange: () =>
                  setFilters({
                    untagged: false,
                    topics: [...otherTopics, ...toggled(selected, tag.id)],
                  }),
              }}
              actions={
                <TagRowMenu
                  addCount={addCount}
                  inputTerm={inputTerm}
                  onAddInputs={() => onAddInputs(tag)}
                  onRename={() => onRename(tag)}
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
          icon="sparkles-16"
          onPress={onAutoTag}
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
