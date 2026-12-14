import React, { useRef, useState } from 'react';

import { ListBoxOption } from 'design-system/ListBox';
import { DialogTrigger } from 'design-system/Popover';
import { InlineTagGroup, Tag, TagAdd } from 'design-system/TagGroup';
import TagPicker from 'design-system/TagPicker';
import { Key } from 'design-system/types';

import { IIdeaData } from 'api/ideas/types';
import useUpdateIdea from 'api/ideas/useUpdateIdea';

import { ManagerType } from 'components/admin/PostManager';

import { useIntl } from 'utils/cl-intl';

import messages from '../messages';
import usePickerOptions from '../usePickerOptions';
import { topicIds } from '../utils';

import PropertyRow from './PropertyRow';
import styles from './SidePanel.module.css';

interface Props {
  idea: IIdeaData;
  type: ManagerType;
}

const TagsProperty = ({ idea, type }: Props) => {
  const { formatMessage } = useIntl();
  const { tagOptions } = usePickerOptions(
    type,
    idea.relationships.project.data.id
  );
  const { mutate: updateIdea } = useUpdateIdea();
  // The picked tags show straight away. They give way to the saved ones once
  // the last save is done, or roll back if it fails.
  const [pendingTagIds, setPendingTagIds] = useState<string[] | null>(null);
  const lastSave = useRef(0);
  const selected = pendingTagIds ?? topicIds(idea);
  const label = formatMessage(messages.filterTags);
  const chips = tagOptions.filter((option) => selected.includes(option.value));

  const saveTags = (tagIds: string[]) => {
    const save = ++lastSave.current;
    setPendingTagIds(tagIds);
    updateIdea(
      { id: idea.id, requestBody: { topic_ids: tagIds } },
      {
        onSettled: () => {
          if (save === lastSave.current) setPendingTagIds(null);
        },
      }
    );
  };

  const handleRemove = (keys: Set<Key>) =>
    saveTags(selected.filter((id) => !keys.has(id)));

  const handleSelectionChange = (keys: Set<Key>) => {
    const added = tagOptions
      .map((option) => option.value)
      .filter((tagId) => keys.has(tagId) && !selected.includes(tagId));
    saveTags([...selected.filter((id) => keys.has(id)), ...added]);
  };

  return (
    <PropertyRow label={label}>
      <InlineTagGroup
        aria-label={label}
        onRemove={handleRemove}
        className={styles.tagList}
      >
        {chips.map((option) => (
          <Tag key={option.value} id={option.value} variant="outlined">
            {option.label}
          </Tag>
        ))}
      </InlineTagGroup>
      <span
        className={styles.addTag}
        data-after-tags={chips.length > 0 || undefined}
      >
        <DialogTrigger>
          <TagAdd variant="link">{formatMessage(messages.addTag)}</TagAdd>
          <TagPicker
            aria-label={label}
            items={tagOptions.map((option) => ({
              id: option.value,
              label: option.label,
            }))}
            selectedKeys={new Set(selected)}
            onSelectionChange={handleSelectionChange}
          >
            {(tag) => <ListBoxOption id={tag.id}>{tag.label}</ListBoxOption>}
          </TagPicker>
        </DialogTrigger>
      </span>
    </PropertyRow>
  );
};

export default TagsProperty;
