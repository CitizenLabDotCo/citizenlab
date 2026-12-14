import React, { useMemo, useState } from 'react';

import Badge from 'design-system/Badge';
import Button from 'design-system/Button';
import { TagListRow } from 'design-system/TagList';

import { IInputTopicData } from 'api/input_topics/types';

import useLocalize from 'hooks/useLocalize';

import topicsMessages from 'containers/Admin/projects/project/topics/messages';

import T from 'components/T';

import { useIntl } from 'utils/cl-intl';

import tagsSectionMessages from '../messages';
import TagActions from '../TagActions';
import { getSiblings } from '../utils';

import messages from './messages';
import styles from './TagGroup.module.css';
import 'design-system/tokens.css';

interface Props {
  topic: IInputTopicData;
  allTopics: IInputTopicData[];
  isSelected: boolean;
  onSelectionChange: (isSelected: boolean) => void;
  showsSelection: boolean;
  canAddSubtopics: boolean;
  deleteDisabledReason?: string;
  onAddSubtopic: () => void;
  onToggleInternal: (topic: IInputTopicData) => void;
  onEdit: (topic: IInputTopicData) => void;
  onDelete: (topic: IInputTopicData) => void;
}

const TagGroup = ({
  topic,
  allTopics,
  isSelected,
  onSelectionChange,
  showsSelection,
  canAddSubtopics,
  deleteDisabledReason,
  onAddSubtopic,
  onToggleInternal,
  onEdit,
  onDelete,
}: Props) => {
  const { formatMessage } = useIntl();
  const localize = useLocalize();
  const [opened, setOpened] = useState(false);

  const subtopics = useMemo(
    () => getSiblings(allTopics, topic.id),
    [allTopics, topic.id]
  );

  const tagName = localize(topic.attributes.title_multiloc);
  const collapsible = canAddSubtopics || subtopics.length > 0;
  const subtopicsId = `tag-subtopics-${topic.id}`;
  const internal = topic.attributes.internal;
  const internalBadge = (
    <Badge use="note">{formatMessage(tagsSectionMessages.internalTag)}</Badge>
  );

  return (
    <div>
      <TagListRow
        title={<T value={topic.attributes.title_multiloc} />}
        meta={
          (internal || subtopics.length > 0) && (
            <span className={styles.meta}>
              {internal && internalBadge}
              {subtopics.length > 0 &&
                formatMessage(messages.subtagCount, {
                  count: subtopics.length,
                })}
            </span>
          )
        }
        isSelected={isSelected}
        onSelectionChange={onSelectionChange}
        selectLabel={formatMessage(tagsSectionMessages.selectTag, { tagName })}
        showsSelection={showsSelection}
        expand={
          collapsible
            ? {
                isExpanded: opened,
                onToggle: () => setOpened(!opened),
                label: formatMessage(messages.toggleSubtags, { tagName }),
                controls: subtopicsId,
              }
            : undefined
        }
        actions={
          <TagActions
            internal={internal}
            deleteDisabledReason={deleteDisabledReason}
            onToggleInternal={() => onToggleInternal(topic)}
            onEdit={() => onEdit(topic)}
            onDelete={() => onDelete(topic)}
          />
        }
      />
      {collapsible && opened && (
        <div id={subtopicsId}>
          {subtopics.map((subtopic) => (
            <TagListRow
              key={subtopic.id}
              isNested
              title={<T value={subtopic.attributes.title_multiloc} />}
              meta={(internal || subtopic.attributes.internal) && internalBadge}
              actions={
                <TagActions
                  internal={internal || subtopic.attributes.internal}
                  internalDisabledReason={
                    internal
                      ? formatMessage(tagsSectionMessages.parentTagInternal)
                      : undefined
                  }
                  onToggleInternal={() => onToggleInternal(subtopic)}
                  onEdit={() => onEdit(subtopic)}
                  onDelete={() => onDelete(subtopic)}
                />
              }
            />
          ))}
          {canAddSubtopics && (
            <div className={styles.addSubtopic}>
              <Button
                variant="quiet"
                size={28}
                icon="plus-14"
                onPress={onAddSubtopic}
              >
                {formatMessage(topicsMessages.addSubtopic)}
              </Button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default TagGroup;
